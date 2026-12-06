import client from '../api/client';
import { listDishes } from './catalog';

// ============================================================
// INVENTORY SERVICE – API THẬT qua api-gateway (prefix /api/ingredients)
//   Mặt hàng   GET/POST/PUT  /ingredients/items
//   Lô nhập    GET/POST      /ingredients/lots · POST lots/{id}/waste (xuất hủy) · POST lots/{id}/return (trả NCC)
//   Sổ kho     GET           /ingredients/movements?type=&item_id=&from=&to=
//   Định mức   GET           /ingredients/recipes · PUT /ingredients/recipes/{dishId}
//   Cảnh báo   GET           /ingredients/alerts (sắp hết, bán vượt tồn, sắp hết hạn)
//   Hao hụt    GET           /ingredients/reports/shrinkage?from=&to=
// Trừ kho theo đơn do order-service gọi (POST /api/v1/internal/inventory/deduct) ngay sau khi VNPAY báo thanh toán xong.
// ============================================================

// Đơn vị BE chấp nhận (đơn vị CƠ SỞ – định mức món cũng dùng đơn vị này)
export const UNITS = { g: 'gram (g)', ml: 'mililít (ml)', cai: 'cái / con / quả' };

// Loại dòng sổ kho (BE: RECEIPT, SALE, WASTE, ADJUST, RETURN)
export const TX_TYPE = {
  import: { label: 'Nhập kho', tone: 'success', be: 'RECEIPT' },
  auto: { label: 'Tự trừ theo đơn', tone: 'brand', be: 'SALE' },
  export: { label: 'Xuất hủy', tone: 'danger', be: 'WASTE' },
  return: { label: 'Trả nhà cung cấp', tone: 'warning', be: 'RETURN' },
  adjust: { label: 'Điều chỉnh kiểm kê', tone: 'muted', be: 'ADJUST' },
};
const TX_FROM_BE = Object.fromEntries(Object.entries(TX_TYPE).map(([k, v]) => [v.be, k]));

const data = (r) => r.data.data;
const num = (v) => Number(v || 0);

// Mã mặt hàng tự sinh từ tên: "Cá hồi Na Uy" → "CA-HOI-NA-UY"
const codeFromName = (name) =>
  name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd')
    .toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) + '-' + Date.now().toString(36).slice(-4).toUpperCase();

const toIngredient = (i, usedIn = 0) => ({
  id: i.id,
  code: i.code,
  name: i.name,
  unit: i.unit,
  quantity: num(i.stock),
  minQuantity: num(i.min_stock),
  low: !!i.is_low,
  isActive: i.is_active,
  usedIn,
});

const toTx = (m) => ({
  id: m.id,
  type: TX_FROM_BE[m.type] || m.type,
  ingredientId: m.item_id,
  ingredientName: m.item_name,
  unit: m.unit,
  quantity: Math.abs(num(m.quantity)),
  plus: num(m.quantity) > 0,
  lotCode: m.lot_code,
  orderCode: m.order_id ? String(m.order_id).slice(0, 8) : null,
  note: m.reason || '',
  by: m.created_by ? `NV #${m.created_by}` : 'Hệ thống',
  at: m.created_at,
});

// =================== NGUYÊN LIỆU ===================

// GET /api/ingredients/items?active=1 – kèm tồn kho (tính từ sổ) + số món dùng nguyên liệu này
export async function listIngredients() {
  const [items, recipes] = await Promise.all([
    client.get('/ingredients/items', { params: { active: 1 } }).then(data),
    client.get('/ingredients/recipes').then(data).catch(() => []),
  ]);
  const used = {};
  recipes.forEach((r) => r.items.forEach((l) => { used[l.item_id] = (used[l.item_id] || 0) + 1; }));
  return items.map((i) => toIngredient(i, used[i.id] || 0));
}

// POST /api/ingredients/items
export const createIngredient = (f) =>
  client.post('/ingredients/items', { code: codeFromName(f.name), name: f.name, unit: f.unit, min_stock: Number(f.minQuantity) || 0 }).then(data);

// PUT /api/ingredients/items/{id} (BE chặn đổi đơn vị khi đã có lô nhập)
export const updateIngredient = (id, f) =>
  client.put(`/ingredients/items/${id}`, { name: f.name, unit: f.unit, min_stock: Number(f.minQuantity) || 0 }).then(data);

// "Xóa" = ngừng sử dụng (giữ lịch sử kho)
export const deleteIngredient = (id) => client.put(`/ingredients/items/${id}`, { is_active: false }).then(data);

// =================== NHẬP / XUẤT ===================

// Tồn mới của 1 nguyên liệu sau khi nhập / xuất (để hiện thông báo)
const ingredientAfter = async (id) => (await listIngredients()).find((i) => i.id === Number(id));

// POST /api/ingredients/lots – mỗi lần nhập là 1 LÔ (ngày nhập, hạn dùng, giá vốn riêng)
export async function importStock(f) {
  await client.post('/ingredients/lots', {
    item_id: Number(f.ingredientId),
    quantity: Number(f.quantity),
    unit_cost: Number(f.unitPrice) || 0,
    expiry_at: f.expiryAt,
    supplier_lot_code: f.supplierLotCode || undefined,
    note: f.note || undefined,
  });
  return ingredientAfter(f.ingredientId);
}

// GET /api/ingredients/lots?item_id= – các lô còn hàng, hết hạn sớm trước
export const listLots = (itemId) =>
  client.get('/ingredients/lots', { params: { item_id: itemId || undefined } }).then((r) => data(r).map((l) => ({
    id: l.id, code: l.lot_code, itemId: l.item_id, itemName: l.item?.name, unit: l.item?.unit,
    remaining: num(l.remaining), qtyIn: num(l.qty_in), unitCost: num(l.unit_cost),
    receivedAt: l.received_at, expiryAt: l.expiry_at, status: l.status,
  })));

/**
 * Xuất hủy theo NGUYÊN LIỆU: BE hủy theo LÔ → lấy lần lượt từ lô hết hạn sớm nhất (FEFO)
 * POST /api/ingredients/lots/{id}/waste { quantity, reason } cho từng lô
 */
export async function exportStock(f) {
  let need = Number(f.quantity);
  const lots = await listLots(f.ingredientId);
  const total = lots.reduce((s, l) => s + l.remaining, 0);
  if (need > total) throw Object.assign(new Error(`Chỉ còn ${total} trong kho, không xuất được ${need}.`), { isClient: true });
  for (const lot of lots) {
    if (need <= 0) break;
    const part = Math.min(lot.remaining, need);
    await client.post(`/ingredients/lots/${lot.id}/waste`, { quantity: part, reason: f.note });
    need = Math.round((need - part) * 1000) / 1000;
  }
  return ingredientAfter(f.ingredientId);
}

// GET /api/ingredients/movements?type=&item_id=&from=&to=
export const listTransactions = ({ type = '', ingredientId = '', from = '', to = '' } = {}) =>
  client
    .get('/ingredients/movements', {
      params: { type: TX_TYPE[type]?.be, item_id: ingredientId || undefined, from: from || undefined, to: to || undefined, per_page: 100 },
    })
    .then((r) => (r.data.data || []).map(toTx));

// =================== ĐỊNH MỨC ===================

// Món lấy từ restaurant-service, định mức lấy từ inventory-service (GET /api/ingredients/recipes)
export async function listRecipes() {
  const [dishes, recipes] = await Promise.all([
    listDishes({ includeHidden: true }),
    client.get('/ingredients/recipes').then(data),
  ]);
  return dishes.map((d) => {
    const r = recipes.find((x) => String(x.dish_id) === String(d.id));
    return {
      dishId: d.id,
      dishName: d.name,
      lines: (r?.items || []).map((l) => ({ ingredientId: l.item_id, ingredientName: l.item_name, unit: l.unit, amount: num(l.quantity) })),
    };
  });
}

// PUT /api/ingredients/recipes/{dishId} { items: [{ item_id, quantity }] } – lượng cho 1 suất (trước sơ chế)
export const saveRecipe = (dishId, lines) =>
  client.put(`/ingredients/recipes/${dishId}`, {
    items: lines.filter((l) => l.ingredientId && Number(l.amount) > 0).map((l) => ({ item_id: Number(l.ingredientId), quantity: Number(l.amount) })),
  }).then(data);

// =================== CẢNH BÁO & BÁO CÁO ===================

// GET /api/ingredients/alerts → { low_stock, oversold, expiring }
export const inventoryAlerts = () =>
  client.get('/ingredients/alerts').then((r) => {
    const d = data(r);
    return {
      low: d.low_stock.map((i) => ({ id: i.item_id, name: i.name, unit: i.unit, quantity: num(i.stock), minQuantity: num(i.min_stock), portionsLeft: i.portions_left, level: i.level })),
      oversold: d.oversold.map((i) => ({ id: i.item_id, name: i.item_name, quantity: Math.abs(num(i.quantity)) })),
      expiring: d.expiring.map((l) => ({ lotId: l.lot_id, lotCode: l.lot_code, name: l.item_name, remaining: num(l.remaining), expiryAt: l.expiry_at, expired: l.expired })),
    };
  });

// GET /api/ingredients/reports/shrinkage?from=&to= – hao hụt theo nguyên liệu (quản lý / thủ kho)
export const shrinkageReport = ({ from, to }) =>
  client.get('/ingredients/reports/shrinkage', { params: { from, to } }).then(data);

// Dashboard kho: tổng nguyên liệu, cảnh báo, số lần nhập / xuất hôm nay
export async function inventoryStats() {
  const today = new Date().toISOString().slice(0, 10);
  const [items, alerts, imports, exports] = await Promise.all([
    client.get('/ingredients/items', { params: { active: 1 } }).then(data),
    inventoryAlerts(),
    listTransactions({ type: 'import', from: today, to: today }),
    Promise.all([listTransactions({ type: 'auto', from: today, to: today }), listTransactions({ type: 'export', from: today, to: today })]),
  ]);
  return {
    total: items.length,
    low: alerts.low,
    negative: alerts.oversold.length, // nguyên liệu bị bán vượt tồn (chờ kiểm kê)
    oversold: alerts.oversold,
    expiring: alerts.expiring,
    todayImports: imports.length,
    todayExports: exports[0].length + exports[1].length,
  };
}
