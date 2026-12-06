import { Link } from 'react-router-dom';
import { listOrders } from '../../services/orders';
import { useData } from '../../shared/hooks';
import { Loading, OrderStatus, PageHeader } from '../../shared/components';
import { formatDateTime } from '../../utils/format';

const PROCESSED = ['ready', 'delivered'];

// KITCHEN – 5. Lịch sử chế biến: các đơn bếp đã xử lý
export default function KitchenHistory() {
  const { data: orders, loading } = useData(() => listOrders({ statuses: PROCESSED }), [], { initial: [] });

  // Thời gian từ lúc đặt tới lần cập nhật cuối (BE chưa lưu mốc từng trạng thái)
  const duration = (o) => `${Math.max(1, Math.round((new Date(o.updatedAt) - new Date(o.createdAt)) / 60000))} phút`;
  const doneAt = (o) => ({ at: o.updatedAt, by: '' });

  return (
    <div className="page">
      <PageHeader title="Lịch sử chế biến" subtitle="Các đơn bếp đã hoàn thành." />
      {loading ? <Loading /> : (
        <div className="card table-card">
          <table className="table">
            <thead><tr><th>Mã đơn</th><th>Món</th><th>Cập nhật lúc</th><th>Từ lúc đặt</th><th>Người làm</th><th>Trạng thái hiện tại</th></tr></thead>
            <tbody>
              {orders.length === 0 && <tr><td colSpan={6} className="table-empty">Chưa có.</td></tr>}
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/kitchen/orders/${o.id}`} className="code-link">#{o.code}</Link></td>
                  <td className="items-cell">{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</td>
                  <td><small>{formatDateTime(doneAt(o)?.at)}</small></td>
                  <td>{duration(o)}</td>
                  <td>{doneAt(o)?.by || '—'}</td>
                  <td><OrderStatus status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
