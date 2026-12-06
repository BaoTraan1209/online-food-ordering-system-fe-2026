import { Link } from 'react-router-dom';
import { Button, useToast } from '../../components/ui';
import { listOrders, startCooking } from '../../services/orders';
import { useAction, useData } from '../../shared/hooks';
import { EmptyState, Loading, PageHeader } from '../../shared/components';
import KitchenTicket from '../../shared/KitchenTicket';

// KITCHEN – 1. Đơn chờ chế biến: danh sách đơn đã được quản lý xác nhận (đơn cũ nhất lên trước)
export default function KitchenQueue() {
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const { data: orders, loading, reload } = useData(() => listOrders({ status: 'confirmed' }), [], { initial: [] });
  const list = [...orders].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  return (
    <div className="page">
      {toast}
      <PageHeader title="Đơn chờ chế biến" subtitle="Đơn khách đã thanh toán VNPay. Tự cập nhật khi có đơn mới." />
      {loading ? <Loading /> : list.length === 0 ? (
        <EmptyState icon="check" title="Không có đơn chờ" text="Đơn mới sẽ tự xuất hiện ở đây." />
      ) : (
        <div className="ticket-grid">
          {list.map((o) => (
            <KitchenTicket key={o.id} order={o} to={`/kitchen/orders/${o.id}`}>
              <Link to={`/kitchen/orders/${o.id}`} className="btn btn-ghost btn-sm">Chi tiết</Link>
              <Button className="btn-sm" loading={busy === o.id} onClick={() => run(() => startCooking(o.id), `Bắt đầu chế biến #${o.code}.`, o.id).then(() => reload(true))}>Bắt đầu chế biến</Button>
            </KitchenTicket>
          ))}
        </div>
      )}
    </div>
  );
}
