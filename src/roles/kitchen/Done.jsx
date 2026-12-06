import { Button, useToast } from '../../components/ui';
import { listOrders, markReady } from '../../services/orders';
import { useAction, useData } from '../../shared/hooks';
import { EmptyState, Loading, PageHeader } from '../../shared/components';
import KitchenTicket from '../../shared/KitchenTicket';

// KITCHEN – 4. Hoàn thành món: đánh dấu đơn đã chuẩn bị xong + đơn đang chờ shipper lấy
export default function KitchenDone() {
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const { data: orders, loading, reload } = useData(() => listOrders({ statuses: ['preparing', 'ready'] }), [], { initial: [] });
  const cooking = orders.filter((o) => o.status === 'preparing').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const ready = orders.filter((o) => o.status !== 'preparing');

  return (
    <div className="page">
      {toast}
      <PageHeader title="Hoàn thành món" subtitle="Bấm hoàn thành → hệ thống tạo vận đơn GHN, shipper GHN tới lấy hàng." />
      {loading ? <Loading /> : (
        <>
          {cooking.length === 0 ? <EmptyState icon="flame" title="Không có đơn đang chế biến" /> : (
            <div className="ticket-grid">
              {cooking.map((o) => (
                <KitchenTicket key={o.id} order={o} to={`/kitchen/orders/${o.id}`}>
                  <Button className="btn-sm" loading={busy === o.id} onClick={() => run(() => markReady(o.id), `#${o.code} xong – đã tạo vận đơn GHN.`, o.id).then(() => reload(true))}>Đánh dấu hoàn thành</Button>
                </KitchenTicket>
              ))}
            </div>
          )}
          <h2 className="section-title">Đã giao cho GHN ({ready.length})</h2>
          <div className="ticket-grid">
            {ready.map((o) => (
              <KitchenTicket key={o.id} order={o}>
                <small className="muted">Theo dõi ở màn Điều phối giao hàng</small>
              </KitchenTicket>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
