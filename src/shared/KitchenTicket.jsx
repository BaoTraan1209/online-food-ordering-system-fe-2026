import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { useNow } from './hooks';
import { minutesSince } from '../utils/format';

const LATE_MINUTES = 20; // quá 20 phút kể từ khi vào trạng thái hiện tại → cảnh báo

// Phiếu chế biến: món + số lượng + ghi chú của khách (không hiện giá)
export default function KitchenTicket({ order, to, children }) {
  const now = useNow();
  const since = [...order.timeline].reverse().find((t) => t.status === order.status)?.at || order.updatedAt;
  const mins = minutesSince(since, now);
  const late = ['confirmed', 'preparing'].includes(order.status) && mins >= LATE_MINUTES;

  return (
    <article className={`ticket ${late ? 'late' : ''}`}>
      <header className="ticket-head">
        {to ? <Link to={to} className="code-link">#{order.code}</Link> : <strong>#{order.code}</strong>}
        <span className={`ticket-time ${late ? 'danger-text' : ''}`}>
          <Icon name="clock" size={14} /> {mins} phút
        </span>
      </header>
      <ul className="ticket-items">
        {order.items.map((i) => (
          <li key={i.dishId}>
            <span className="ticket-qty">{i.qty}</span> {i.name}
          </li>
        ))}
      </ul>
      {order.note && (
        <p className="ticket-note"><Icon name="alert" size={14} /> {order.note}</p>
      )}
      {children && <footer className="ticket-actions">{children}</footer>}
    </article>
  );
}
