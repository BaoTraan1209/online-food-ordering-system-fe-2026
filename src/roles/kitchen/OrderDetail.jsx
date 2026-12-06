import { Link, useParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import { Alert, Button, useToast } from '../../components/ui';
import { getStaffOrder, markReady, startCooking } from '../../services/orders';
import { useAction, useData } from '../../shared/hooks';
import { Loading, OrderStatus, OrderTimeline, PageHeader } from '../../shared/components';
import { formatDateTime } from '../../utils/format';

// KITCHEN – 2. Chi tiết chế biến: món, số lượng, ghi chú khách hàng
export default function KitchenOrderDetail() {
  const { id } = useParams();
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const { data: o, loading, error, reload } = useData(() => getStaffOrder(id), [id]);

  if (loading) return <Loading />;
  if (error) return <Alert>{error}</Alert>;

  return (
    <div className="page">
      {toast}
      <PageHeader
        title={<>Phiếu #{o.code} <OrderStatus status={o.status} /></>}
        subtitle={`Đặt lúc ${formatDateTime(o.createdAt)}`}
        actions={
          <>
            <Link to="/kitchen" className="btn btn-ghost">Danh sách chờ</Link>
            {o.status === 'confirmed' && <Button loading={!!busy} onClick={() => run(() => startCooking(o.id), 'Đã bắt đầu chế biến.').then(() => reload(true))}>Bắt đầu chế biến</Button>}
            {o.status === 'preparing' && <Button loading={!!busy} onClick={() => run(() => markReady(o.id), 'Đã hoàn thành – đã tạo vận đơn GHN.').then(() => reload(true))}>Hoàn thành món</Button>}
          </>
        }
      />
      <div className="detail-layout">
        <div className="card">
          <div className="card-header"><h2>Món cần chế biến</h2></div>
          <ul className="prep-list">
            {o.items.map((i) => (
              <li key={i.dishId}>
                <img src={i.image} alt="" />
                <span className="prep-qty">{i.qty}</span>
                <strong>{i.name}</strong>
              </li>
            ))}
          </ul>
          {o.note ? (
            <div className="kitchen-note"><Icon name="alert" size={18} /><div><strong>Ghi chú của khách</strong><p>{o.note}</p></div></div>
          ) : <p className="muted">Không có ghi chú.</p>}
        </div>
        <div className="card">
          <div className="card-header"><h2>Tiến trình</h2></div>
          <OrderTimeline order={o} />
        </div>
      </div>
    </div>
  );
}
