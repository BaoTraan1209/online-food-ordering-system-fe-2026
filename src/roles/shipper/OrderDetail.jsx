import { Link, useParams } from 'react-router-dom';
import { Alert } from '../../components/ui';
import { getStaffOrder } from '../../services/orders';
import { useData } from '../../shared/hooks';
import { Loading, OrderInfo, OrderItems, OrderStatus, PageHeader } from '../../shared/components';
import { DeliveryPanel } from '../../shared/StaffOrderDetail';

// Chi tiết 1 vận đơn GHN: món trong đơn, người nhận, lịch sử trạng thái GHN gửi về
export default function ShipperOrderDetail() {
  const { id } = useParams();
  const { data: o, loading, error } = useData(() => getStaffOrder(id), [id]);

  if (loading) return <Loading />;
  if (error) return <Alert>{error}</Alert>;

  return (
    <div className="page">
      <PageHeader title={<>Đơn #{o.code} <OrderStatus status={o.status} /></>} actions={<Link to="/shipper" className="btn btn-ghost">Danh sách vận đơn</Link>} />
      <div className="detail-layout">
        <div className="stack">
          <div className="card">
            <div className="card-header"><h2>Món trong đơn</h2></div>
            <OrderItems order={o} showPrice={false} />
          </div>
          <div className="card">
            <div className="card-header"><h2>Người nhận</h2></div>
            <OrderInfo order={o} />
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h2>Vận đơn GHN</h2></div>
          <DeliveryPanel orderId={o.id} />
        </div>
      </div>
    </div>
  );
}
