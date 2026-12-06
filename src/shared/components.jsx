import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { Badge, Button, Modal } from '../components/ui';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from '../services/orders';
import { formatDateTime, formatVND } from '../utils/format';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon, label, value, hint, tone = 'brand', to }) {
  const body = (
    <>
      <span className={`stat-icon tone-${tone}`}>
        <Icon name={icon} size={20} />
      </span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        {hint && <span className="stat-hint">{hint}</span>}
      </div>
    </>
  );
  return to ? (
    <Link to={to} className="stat-card stat-link">{body}</Link>
  ) : (
    <div className="stat-card">{body}</div>
  );
}

export const OrderStatus = ({ status }) => (
  <Badge tone={ORDER_STATUS[status]?.tone}>{ORDER_STATUS[status]?.label || status}</Badge>
);

export const PaymentStatus = ({ status }) => (
  <Badge tone={PAYMENT_STATUS[status]?.tone}>{PAYMENT_STATUS[status]?.label || status}</Badge>
);

export function EmptyState({ icon = 'search', title, text, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name={icon} size={28} /></span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export const Loading = () => (
  <div className="center-pad"><span className="spinner spinner-lg" /></div>
);

// Danh sách món trong đơn – hiển thị BẢN SAO tên/giá/ảnh lúc đặt
export function OrderItems({ order, showPrice = true }) {
  return (
    <div className="order-items">
      {order.items.map((i) => (
        <div key={i.dishId} className="order-item">
          <img src={i.image} alt="" />
          <div className="order-item-info">
            <strong>{i.name}</strong>
            {showPrice && <small className="muted">{formatVND(i.price)} × {i.qty}</small>}
          </div>
          <span className="order-item-qty">×{i.qty}</span>
          {showPrice && <strong className="order-item-total">{formatVND(i.price * i.qty)}</strong>}
        </div>
      ))}
    </div>
  );
}

export function OrderTotals({ order }) {
  return (
    <dl className="summary-lines">
      <div><dt>Tạm tính</dt><dd>{formatVND(order.subtotal)}</dd></div>
      <div><dt>Phí giao hàng</dt><dd>{formatVND(order.shippingFee)}</dd></div>
      <div className="summary-total"><dt>Tổng cộng</dt><dd>{formatVND(order.total)}</dd></div>
    </dl>
  );
}

export function OrderTimeline({ order }) {
  return (
    <ol className="timeline">
      {[...order.timeline].reverse().map((t, i) => (
        <li key={i} className={i === 0 ? 'current' : ''}>
          <span className="timeline-dot" />
          <div>
            <strong>{ORDER_STATUS[t.status]?.label}</strong>
            <small className="muted">{formatDateTime(t.at)} · {t.by}</small>
            {t.note && <p>{t.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function OrderInfo({ order }) {
  return (
    <ul className="info-list">
      <li><Icon name="user" size={16} /> <span>{order.customer.name} · {order.customer.phone || '—'}</span></li>
      <li><Icon name="mapPin" size={16} /> <span>{order.address}</span></li>
      {order.note && <li><Icon name="clipboard" size={16} /> <span>Ghi chú: <strong>{order.note}</strong></span></li>}
      <li><Icon name="card" size={16} /> <span>{PAYMENT_METHOD[order.paymentMethod]} · <PaymentStatus status={order.paymentStatus} /></span></li>
      {order.shipper && <li><Icon name="truck" size={16} /> <span>Shipper: {order.shipper.name}</span></li>}
      {order.cancelReason && <li className="danger-text"><Icon name="alert" size={16} /> <span>Lý do hủy: {order.cancelReason}</span></li>}
      {order.deliveryNote && <li><Icon name="alert" size={16} /> <span>Ghi chú giao hàng: {order.deliveryNote}</span></li>}
    </ul>
  );
}

// Bảng đơn hàng dùng chung (quản lý, admin)
export function OrderTable({ orders, linkTo, actions, showCustomer = true }) {
  return (
    <div className="card table-card">
      <table className="table">
        <thead>
          <tr>
            <th>Mã đơn</th>
            {showCustomer && <th>Khách hàng</th>}
            <th>Món</th>
            <th>Tổng tiền</th>
            <th>Thanh toán</th>
            <th>Trạng thái</th>
            <th>Thời gian</th>
            {actions && <th className="right">Thao tác</th>}
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 && (
            <tr><td colSpan={8} className="table-empty">Không có đơn hàng.</td></tr>
          )}
          {orders.map((o) => (
            <tr key={o.id}>
              <td><Link to={linkTo(o)} className="code-link">#{o.code}</Link></td>
              {showCustomer && <td>{o.customer.name}<br /><small className="muted">{o.customer.phone}</small></td>}
              <td className="items-cell">{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</td>
              <td><strong>{formatVND(o.total)}</strong></td>
              <td><small>{PAYMENT_METHOD[o.paymentMethod]}</small><br /><PaymentStatus status={o.paymentStatus} /></td>
              <td><OrderStatus status={o.status} /></td>
              <td><small className="muted">{formatDateTime(o.createdAt)}</small></td>
              {actions && <td className="right nowrap">{actions(o)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Hộp nhập lý do (hủy đơn, giao thất bại…)
export function ReasonDialog({ open, title, label = 'Lý do', confirmText = 'Xác nhận', suggestions = [], onClose, onConfirm, danger = true }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
    }
  }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) return setError('Vui lòng nhập lý do.');
    setLoading(true);
    const ok = await onConfirm(reason.trim());
    setLoading(false);
    if (ok !== false) onClose();
  };

  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" type="button" onClick={onClose}>Quay lại</Button>
          <Button type="submit" form="reason-form" loading={loading} className={danger ? 'btn-danger' : ''}>{confirmText}</Button>
        </>
      }
    >
      <form id="reason-form" className="stack" onSubmit={submit}>
        {suggestions.length > 0 && (
          <div className="chip-row">
            {suggestions.map((s) => (
              <button type="button" key={s} className={`chip chip-sm ${reason === s ? 'active' : ''}`} onClick={() => setReason(s)}>{s}</button>
            ))}
          </div>
        )}
        <label className="field">
          <span className="field-label">{label}</span>
          <textarea className="textarea" rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setError(''); }} autoFocus />
          {error && <span className="field-error">{error}</span>}
        </label>
      </form>
    </Modal>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={`tab ${value === t.id ? 'active' : ''}`} onClick={() => onChange(t.id)}>
          {t.label}
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
