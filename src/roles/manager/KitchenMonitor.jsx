import { listOrders } from '../../services/orders';
import { useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';
import KitchenTicket from '../../shared/KitchenTicket';

const COLUMNS = [
  { status: 'confirmed', title: 'Chờ chế biến' },
  { status: 'preparing', title: 'Đang chế biến' },
  { status: 'ready', title: 'Sẵn sàng – chờ giao' },
];

// MANAGER – 7. Theo dõi bếp: tiến độ chế biến và đơn sẵn sàng (chỉ xem, tự cập nhật)
export default function KitchenMonitor() {
  const { data: orders, loading } = useData(() => listOrders({ statuses: COLUMNS.map((c) => c.status) }), [], { initial: [] });

  return (
    <div className="page">
      <PageHeader title="Theo dõi bếp" subtitle="Tự cập nhật khi bếp thao tác. Phiếu viền đỏ: quá 20 phút ở trạng thái hiện tại." />
      {loading ? <Loading /> : (
        <div className="board">
          {COLUMNS.map((c) => {
            const list = orders.filter((o) => o.status === c.status).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            return (
              <section key={c.status} className="board-col">
                <header><h2>{c.title}</h2><span className="tab-count">{list.length}</span></header>
                {list.length === 0 && <p className="muted">Trống</p>}
                {list.map((o) => <KitchenTicket key={o.id} order={o} to={`/manager/orders/${o.id}`} />)}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
