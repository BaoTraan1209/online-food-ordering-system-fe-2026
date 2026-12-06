import { Button, useToast } from '../../components/ui';
import { listOrders, markReady, startCooking } from '../../services/orders';
import { useAction, useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';
import KitchenTicket from '../../shared/KitchenTicket';

// KITCHEN – 3. Đang chuẩn bị: cập nhật trạng thái chế biến (chờ → đang chế biến → xong)
export default function Preparing() {
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const { data: orders, loading, reload } = useData(() => listOrders({ statuses: ['confirmed', 'preparing'] }), [], { initial: [] });
  const waiting = orders.filter((o) => o.status === 'confirmed').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const cooking = orders.filter((o) => o.status === 'preparing').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  return (
    <div className="page">
      {toast}
      <PageHeader title="Đang chuẩn bị" subtitle="Bấm “Bắt đầu” khi nhận phiếu, “Xong” khi món đã sẵn sàng giao." />
      {loading ? <Loading /> : (
        <div className="board board-2">
          <section className="board-col">
            <header><h2>Chờ chế biến</h2><span className="tab-count">{waiting.length}</span></header>
            {waiting.length === 0 && <p className="muted">Trống</p>}
            {waiting.map((o) => (
              <KitchenTicket key={o.id} order={o} to={`/kitchen/orders/${o.id}`}>
                <Button className="btn-sm" loading={busy === o.id} onClick={() => run(() => startCooking(o.id), `Bắt đầu #${o.code}.`, o.id).then(() => reload(true))}>Bắt đầu</Button>
              </KitchenTicket>
            ))}
          </section>
          <section className="board-col">
            <header><h2>Đang chế biến</h2><span className="tab-count">{cooking.length}</span></header>
            {cooking.length === 0 && <p className="muted">Trống</p>}
            {cooking.map((o) => (
              <KitchenTicket key={o.id} order={o} to={`/kitchen/orders/${o.id}`}>
                <Button className="btn-sm" loading={busy === o.id} onClick={() => run(() => markReady(o.id), `#${o.code} đã xong.`, o.id).then(() => reload(true))}>Xong</Button>
              </KitchenTicket>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
