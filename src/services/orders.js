import client from '../api/client';
import { checkDishes, listDishes } from './catalog';

// ============================================================
// ORDER SERVICE + PAYMENT SERVICE (VNPAY) + DELIVERY SERVICE (GHN) – API THẬT qua api-gateway
//
//   Khách:      POST /api/orders · GET /api/orders · GET /api/orders/{id} · POST /api/orders/{id}/cancel
//   VNPAY:      GET  /api/payments/order/{orderId} (link thanh toán) · GET /api/payments/vnpay/return?vnp_...
//   Nhân viên:  GET  /api/orders/manage · PATCH /api/orders/manage/{id}/status · GET /api/orders/manage/stats
//               GET  /api/payments/manage · /api/payments/manage/stats
//               GET  /api/deliveries · /api/deliveries/{orderId}
//   GHN:        GET  /api/deliveries/provinces | districts | wards · POST /api/deliveries/fee
//
// BE trả snake_case + trạng thái IN HOA → đổi về dạng giao diện đang dùng (toOrder, toPayment, toDelivery).
// ============================================================

export const ORDER_STATUS = {
  pending_payment: { label: 'Chờ thanh toán', tone: 'muted' },
  confirmed: { label: 'Đã thanh toán – chờ bếp', tone: 'info' },
  preparing: { label: 'Đang chế biến', tone: 'brand' },
  ready: { label: 'GHN đang giao', tone: 'info' },
  delivered: { label: 'Đã giao', tone: 'success' },
  cancelled: { label: 'Đã hủy', tone: 'danger' },
};

// Trạng thái BE (order-service) ⇄ giao diện
const FROM_BE = {
  PENDING_PAYMENT: 'pending_payment',
  CONFIRMED: 'confirmed',
  PREPARING: 'preparing',
  READY: 'ready',
  COMPLETED: 'delivered',
  CANCELLED: 'cancelled',
};
const TO_BE = Object.fromEntries(Object.entries(FROM_BE).map(([be, fe]) => [fe, be]));

export const PAYMENT_METHOD = { vnpay: 'VNPay' };
export const PAYMENT_STATUS = {
  unpaid: { label: 'Chưa thanh toán', tone: 'muted' },
  paid: { label: 'Đã thanh toán', tone: 'success' },
  refunding: { label: 'Đang hoàn tiền', tone: 'warning' },
  refunded: { label: 'Đã hoàn tiền', tone: 'warning' },
};

// Lý do không đặt được – FE hiển thị cho từng món trong giỏ
export const PROBLEM = {
  removed: 'Món không còn phục vụ',
  unavailable: 'Món đang ngừng bán',
  sold_out: 'Món đã hết hàng',
  out_of_stock: 'Không đủ suất',
  price_changed: 'Giá đã thay đổi',
};

// ---------- Ảnh món: đơn hàng chỉ lưu id món → lấy ảnh từ thực đơn (tải 1 lần) ----------
let imageMap = null;
async function ensureImages() {
  if (imageMap) return;
  try {
    const dishes = await listDishes();
    imageMap = Object.fromEntries(dishes.map((d) => [String(d.id), d.image]));
  } catch {
    imageMap = {};
  }
}
const imageOf = (id) => imageMap?.[String(id)] || '/images/logo-mark.png';

// ---------- BE → giao diện ----------
const num = (v) => Number(v || 0);

function paymentStatusOf(o) {
  if (o.status === 'PENDING_PAYMENT') return 'unpaid';
  if (o.status === 'CANCELLED') {
    if (!o.refund_status_snapshot) return 'unpaid'; // hủy trước khi trả tiền
    return o.refund_status_snapshot === 'SUCCEEDED' ? 'refunded' : 'refunding';
  }
  return 'paid';
}

export function toOrder(o) {
  const status = FROM_BE[o.status] || o.status?.toLowerCase();
  const timeline = [{ status: 'pending_payment', at: o.created_at, by: 'Khách đặt hàng' }];
  if (status !== 'pending_payment') {
    timeline.push({ status, at: o.cancellation_requested_at || o.updated_at, by: status === 'cancelled' ? 'Hệ thống' : '', note: o.cancel_reason || '' });
  }
  return {
    id: o.id,
    code: o.order_code,
    status,
    items: (o.items || []).map((i) => ({
      dishId: Number(i.menu_item_id),
      name: i.item_name_snapshot || i.item_name,
      price: num(i.unit_price),
      qty: i.quantity,
      image: imageOf(i.menu_item_id),
    })),
    subtotal: num(o.subtotal),
    shippingFee: num(o.delivery_fee),
    discount: num(o.discount_amount),
    total: num(o.total_amount),
    customer: { id: o.customer_id, name: o.recipient_name, phone: o.recipient_phone },
    address: [o.delivery_address, o.to_ward_name, o.to_district_name, o.to_province_name].filter(Boolean).join(', '),
    note: o.note,
    paymentMethod: 'vnpay',
    paymentStatus: paymentStatusOf(o),
    paymentExpiresAt: o.payment_expires_at,
    inventoryStatus: o.inventory_status, // PENDING / DEDUCTED / FAILED
    refundStatus: o.refund_status_snapshot,
    cancelReason: o.cancel_reason,
    couponCode: o.coupon_code,
    createdAt: o.created_at,
    updatedAt: o.updated_at,
    timeline,
  };
}

const data = (r) => r.data.data;
const rows = (r) => {
  const d = r.data.data;
  return Array.isArray(d) ? d : d?.data || []; // paginator của Laravel: { data: [...], total, ... }
};

// =================== KHÁCH HÀNG ===================

/**
 * POST /api/orders – order-service: giữ suất (restaurant) → lưu đơn → tạo link VNPAY (payment)
 * form: { items: [{ dishId, qty }], street, ward, district, province, recipientName, recipientPhone, note, couponCode }
 * → { order, paymentUrl }
 */
export async function createOrder(form) {
  const r = await client.post('/orders', {
    items: form.items.map((i) => ({ menu_item_id: i.dishId, quantity: i.qty })),
    delivery_address: form.street,
    to_ward_code: form.ward.code,
    to_ward_name: form.ward.name,
    to_district_id: form.district.id,
    to_district_name: form.district.name,
    to_province_name: form.province.name,
    recipient_name: form.recipientName,
    recipient_phone: form.recipientPhone,
    note: form.note || undefined,
    coupon_code: form.couponCode || undefined,
  });
  await ensureImages();
  const d = data(r);
  return { order: toOrder(d.order), paymentUrl: d.payment?.payment_url };
}

/**
 * Kiểm tra giỏ trước khi đặt – GET /api/menu/dishes/{id} (restaurant-service)
 * items: [{ dishId, qty, expectedPrice }] → danh sách món có vấn đề
 */
export const checkCart = async (items) => {
  if (!items?.length) return [];
  const current = await checkDishes(items.map((i) => i.dishId));
  return items
    .map((line, idx) => {
      const d = current[idx];
      const base = { dishId: line.dishId, name: d?.name || line.name };
      if (!d || d.removed) return { ...base, type: 'removed' };
      if (d.status === 'hidden') return { ...base, type: 'unavailable' };
      if (d.status === 'sold_out' || d.stock === 0) return { ...base, type: 'sold_out' };
      if (d.stock !== null && d.stock !== undefined && d.stock < line.qty) return { ...base, type: 'out_of_stock', available: d.stock };
      if (line.expectedPrice !== undefined && line.expectedPrice !== d.price)
        return { ...base, type: 'price_changed', oldPrice: line.expectedPrice, newPrice: d.price };
      return null;
    })
    .filter(Boolean);
};

// GET /api/orders – đơn của khách đang đăng nhập
export async function myOrders() {
  const r = await client.get('/orders');
  await ensureImages();
  return rows(r).map(toOrder);
}

// GET /api/orders/{id}
export async function getOrder(id) {
  const r = await client.get(`/orders/${id}`);
  await ensureImages();
  return toOrder(data(r));
}

// POST /api/orders/{id}/cancel – khách hủy khi bếp chưa nấu (đã trả tiền → tự hoàn tiền)
export const cancelByCustomer = (id, reason) => client.post(`/orders/${id}/cancel`, { reason }).then((r) => toOrder(data(r).order));

// =================== THANH TOÁN VNPAY ===================

// GET /api/payments/order/{orderId} – các lần thanh toán của đơn (lấy lại link VNPAY khi khách thoát giữa chừng)
export const paymentsOfOrder = (orderId) => client.get(`/payments/order/${orderId}`).then((r) => (data(r) || []).map(toPayment));

/**
 * VNPAY chuyển trình duyệt về /payment/vnpay-return?vnp_... (VNPAY_RETURN_URL trỏ về trang FE này)
 * → gửi nguyên query cho payment-service kiểm tra chữ ký + cập nhật đơn (giống IPN)
 */
export const vnpayReturn = (search) =>
  client.get(`/payments/vnpay/return${search}`).then((r) => ({ success: r.data.success, message: r.data.message, ...r.data.data }));

export const PAY_STATUS = {
  PENDING: { label: 'Đang chờ', tone: 'muted' },
  PAID: { label: 'Thành công', tone: 'success' },
  FAILED: { label: 'Thất bại', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'muted' },
  REFUND_PENDING: { label: 'Đang hoàn tiền', tone: 'warning' },
  REFUNDED: { label: 'Đã hoàn tiền', tone: 'warning' },
  REFUND_FAILED: { label: 'Hoàn tiền lỗi', tone: 'danger' },
};

export const toPayment = (p) => ({
  id: p.id,
  orderId: p.order_id,
  orderCode: p.order_code,
  method: 'vnpay',
  txnRef: p.txn_ref,
  transactionNo: p.vnp_transaction_no,
  amount: num(p.amount),
  status: p.status,
  responseCode: p.response_code,
  paymentUrl: p.payment_url,
  paidAt: p.paid_at,
  createdAt: p.created_at,
});

// GET /api/payments/manage?status=&q=&from=&to= (quản lý / admin)
export const listPayments = ({ status = '', q = '', from = '', to = '' } = {}) =>
  client
    .get('/payments/manage', { params: { status: status || undefined, q: q || undefined, from: from || undefined, to: to || undefined, per_page: 100 } })
    .then((r) => rows(r).map(toPayment));

// GET /api/payments/manage/stats?from=&to=
export const paymentStats = ({ from, to } = {}) => client.get('/payments/manage/stats', { params: { from, to } }).then(data);

// =================== NHÂN VIÊN: ĐƠN HÀNG ===================

// GET /api/orders/manage?status=CONFIRMED,PREPARING&q=
export async function listOrders({ status, statuses, q = '' } = {}) {
  const list = statuses || (status ? [status] : []);
  const r = await client.get('/orders/manage', {
    params: { status: list.map((s) => TO_BE[s] || s).join(',') || undefined, q: q || undefined, per_page: 100 },
  });
  await ensureImages();
  return rows(r).map(toOrder);
}

// GET /api/orders/manage/{id}
export async function getStaffOrder(id) {
  const r = await client.get(`/orders/manage/${id}`);
  await ensureImages();
  return toOrder(data(r));
}

const setStatus = (id, status, reason) => client.patch(`/orders/manage/${id}/status`, { status, reason }).then((r) => r.data);

// Bếp: đã thanh toán → đang nấu → nấu xong (tạo vận đơn GHN)
export const startCooking = (id) => setStatus(id, 'PREPARING');
export const markReady = (id) => setStatus(id, 'READY');
// Quản lý hủy: đã trả tiền → hoàn tiền, trả suất
export const cancelByManager = (id, reason) => setStatus(id, 'CANCELLED', reason);
// Trừ kho / tạo vận đơn bị lỗi → bấm lại
export const retryInventory = (id) => client.post(`/orders/manage/${id}/retry-inventory`).then((r) => r.data);
export const retryDelivery = (id) => client.post(`/orders/manage/${id}/retry-delivery`).then((r) => r.data);

// GET /api/orders/manage/stats?from=&to= – báo cáo doanh thu, món bán chạy, đơn cần xử lý
export const orderStats = ({ from, to } = {}) => client.get('/orders/manage/stats', { params: { from, to } }).then(data);

// =================== GIAO HÀNG (GHN) ===================

export const GHN_STATUS = {
  ready_to_pick: { label: 'Chờ lấy hàng', tone: 'muted' },
  picking: { label: 'Shipper đang tới lấy', tone: 'info' },
  picked: { label: 'Đã lấy hàng', tone: 'info' },
  delivering: { label: 'Đang giao', tone: 'brand' },
  delivered: { label: 'Giao thành công', tone: 'success' },
  delivery_fail: { label: 'Giao thất bại', tone: 'danger' },
  returned: { label: 'Đã hoàn hàng', tone: 'warning' },
  cancel: { label: 'Đã hủy', tone: 'muted' },
};

export const toDelivery = (d) => ({
  orderId: d.order_id,
  ghnCode: d.ghn_order_code,
  status: d.status,
  statusLabel: d.status_label,
  fee: num(d.fee),
  cod: num(d.cod_amount),
  expectedAt: d.expected_delivery_time,
  receiver: d.receiver || {},
  shipper: d.shipper,
  logs: (d.logs || []).map((l) => ({ event: l.event, status: l.status, label: l.status_label, message: l.message, at: l.at })),
});

// GET /api/deliveries?status=delivering,picked&q=
export const listDeliveries = ({ statuses = [], q = '' } = {}) =>
  client
    .get('/deliveries', { params: { status: statuses.join(',') || undefined, q: q || undefined, per_page: 100 } })
    .then((r) => (r.data.data || []).map(toDelivery));

// GET /api/deliveries/{orderId} – null nếu đơn chưa có vận đơn
export const getDelivery = (orderId) =>
  client.get(`/deliveries/${orderId}`).then((r) => toDelivery(data(r))).catch((e) => (e.response?.status === 404 ? null : Promise.reject(e)));

// Địa chỉ hành chính GHN (công khai, có cache Redis ở delivery-service)
export const ghnProvinces = () => client.get('/deliveries/provinces').then(data);
export const ghnDistricts = (provinceId) => client.get('/deliveries/districts', { params: { province_id: provinceId } }).then(data);
export const ghnWards = (districtId) => client.get('/deliveries/wards', { params: { district_id: districtId } }).then(data);
// POST /api/deliveries/fee – phí ship theo địa chỉ + số suất
export const ghnFee = ({ districtId, wardCode, portions }) =>
  client.post('/deliveries/fee', { to_district_id: districtId, to_ward_code: wardCode, portions }).then((r) => data(r).fee);
