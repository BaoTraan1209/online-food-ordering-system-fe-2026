import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Badge, Button, useToast } from '../components/ui';
import {
  cancelByManager, getDelivery, getStaffOrder, GHN_STATUS, listPayments, PAY_STATUS, retryDelivery, retryInventory,
} from '../services/orders';
import { useAction, useData } from './hooks';
import { Loading, OrderInfo, OrderItems, OrderStatus, OrderTimeline, OrderTotals, PageHeader, ReasonDialog } from './components';
import { formatDateTime, formatVND } from '../utils/format';

export const CANCEL_REASONS = ['Hết nguyên liệu', 'Sự cố bếp', 'Ngoài khu vực giao hàng', 'Khách yêu cầu hủy'];

const INVENTORY_TEXT = {
  PENDING: { label: 'Chưa trừ', tone: 'muted' },
  DEDUCTED: { label: 'Đã trừ nguyên liệu', tone: 'success' },
  FAILED: { label: 'Trừ kho lỗi', tone: 'danger' },
};

// Vận đơn GHN của đơn (delivery-service) – trạng thái, shipper, lịch sử webhook
export function DeliveryPanel({ orderId }) {
  const { data: d, loading } = useData(() => getDelivery(orderId), [orderId]);
  if (loading) return <Loading />;
  if (!d) return <p className="muted">Chưa có vận đơn GHN.</p>;
  return (
    <div className="stack">
      <ul className="info-list">
        <li><span>Mã vận đơn GHN: <strong>{d.ghnCode}</strong> · <Badge tone={GHN_STATUS[d.status]?.tone}>{d.statusLabel}</Badge></span></li>
        <li><span>Phí ship: {formatVND(d.fee)} · Dự kiến giao: {formatDateTime(d.expectedAt)}</span></li>
        {d.shipper && <li><span>Shipper GHN: <strong>{d.shipper.name}</strong> · {d.shipper.phone}</span></li>}
      </ul>
      <ol className="timeline">
        {[...d.logs].reverse().map((l, i) => (
          <li key={i} className={i === 0 ? 'current' : ''}>
            <span className="timeline-dot" />
            <div><strong>{l.label || l.event}</strong><small className="muted">{formatDateTime(l.at)}</small>{l.message && <p>{l.message}</p>}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}

// Chi tiết đơn cho nhân viên: Manager (hủy, trừ kho lại, tạo vận đơn lại) và Admin (chỉ xem)
export default function StaffOrderDetail({ base, readOnly = false }) {
  const { id } = useParams();
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const [cancelOpen, setCancelOpen] = useState(false);
  const { data: o, loading, error, reload } = useData(() => getStaffOrder(id), [id]);
  const { data: payments } = useData(() => (o ? listPayments({ q: o.code }) : Promise.resolve([])), [o?.code], { initial: [] });

  if (loading) return <Loading />;
  if (error) return <Alert>{error}</Alert>;

  const act = (fn, msg, key) => run(fn, msg, key).then(() => reload(true));
  const canCancel = !readOnly && ['pending_payment', 'confirmed', 'preparing'].includes(o.status);

  return (
    <div className="page">
      {toast}
      <PageHeader
        title={<>Đơn #{o.code} <OrderStatus status={o.status} /></>}
        subtitle={`Đặt lúc ${formatDateTime(o.createdAt)}`}
        actions={
          <>
            <Link to={base} className="btn btn-ghost">Danh sách đơn</Link>
            {!readOnly && o.status === 'confirmed' && o.inventoryStatus === 'FAILED' && (
              <Button loading={busy === 'inv'} onClick={() => act(() => retryInventory(o.id), 'Đã trừ kho.', 'inv')}>Trừ kho lại</Button>
            )}
            {!readOnly && o.status === 'ready' && (
              <Button variant="ghost" loading={busy === 'ghn'} onClick={() => act(() => retryDelivery(o.id), 'Đã tạo vận đơn GHN.', 'ghn')}>Tạo lại vận đơn GHN</Button>
            )}
            {canCancel && <Button variant="danger-ghost" onClick={() => setCancelOpen(true)}>Hủy đơn</Button>}
          </>
        }
      />
      {o.status === 'confirmed' && o.inventoryStatus === 'FAILED' && (
        <Alert>Khách đã thanh toán nhưng trừ nguyên liệu bị lỗi (inventory-service không phản hồi). Bếp chưa được bắt đầu nấu – bấm “Trừ kho lại”.</Alert>
      )}
      <div className="detail-layout">
        <div className="stack">
          <div className="card">
            <div className="card-header"><h2>Món trong đơn</h2></div>
            <OrderItems order={o} />
            <OrderTotals order={o} />
          </div>
          <div className="card">
            <div className="card-header"><h2>Khách hàng & thanh toán</h2></div>
            <OrderInfo order={o} />
            <p><small className="muted">Kho: </small><Badge tone={INVENTORY_TEXT[o.inventoryStatus]?.tone}>{INVENTORY_TEXT[o.inventoryStatus]?.label || o.inventoryStatus}</Badge>
              {o.refundStatus && <> · <small className="muted">Hoàn tiền:</small> <Badge tone="warning">{o.refundStatus}</Badge></>}</p>
            {payments.length > 0 && (
              <table className="table">
                <thead><tr><th>Mã giao dịch</th><th>Số tiền</th><th>Kết quả</th><th>Thời gian</th></tr></thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td><code>{p.transactionNo || p.txnRef}</code></td>
                      <td>{formatVND(p.amount)}</td>
                      <td><Badge tone={PAY_STATUS[p.status]?.tone}>{PAY_STATUS[p.status]?.label || p.status}</Badge>{p.responseCode && <small className="muted"> ({p.responseCode})</small>}</td>
                      <td><small>{formatDateTime(p.paidAt || p.createdAt)}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {['ready', 'delivered'].includes(o.status) && (
            <div className="card">
              <div className="card-header"><h2>Giao hàng GHN</h2></div>
              <DeliveryPanel orderId={o.id} />
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-header"><h2>Lịch sử xử lý</h2></div>
          <OrderTimeline order={o} />
        </div>
      </div>
      <ReasonDialog
        open={cancelOpen}
        title={`Hủy đơn #${o.code}`}
        label="Lý do hủy (khách hàng sẽ thấy)"
        confirmText="Hủy đơn"
        suggestions={CANCEL_REASONS}
        onClose={() => setCancelOpen(false)}
        onConfirm={(reason) => act(() => cancelByManager(o.id, reason), o.status === 'pending_payment' ? 'Đã hủy đơn và trả suất.' : 'Đã hủy đơn – đã gửi yêu cầu hoàn tiền VNPAY và trả suất.')}
      />
    </div>
  );
}
