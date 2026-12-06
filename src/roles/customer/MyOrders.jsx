import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { myOrders } from '../../services/orders';
import { useData } from '../../shared/hooks';
import { EmptyState, Loading, OrderStatus, PageHeader, Tabs } from '../../shared/components';
import { formatDateTime, formatVND } from '../../utils/format';

const GROUPS = {
  active: ['pending_payment', 'confirmed', 'preparing', 'ready'],
  done: ['delivered'],
  cancelled: ['cancelled'],
};

// KHÁCH HÀNG – Đơn hàng của tôi
export default function MyOrders() {
  const { user } = useAuth();
  const [tab, setTab] = useState('active');
  const { data: orders, loading } = useData(myOrders, [user.id], { initial: [] });
  const list = orders.filter((o) => GROUPS[tab].includes(o.status));
  const count = (g) => orders.filter((o) => GROUPS[g].includes(o.status)).length;

  return (
    <div className="page">
      <PageHeader title="Đơn hàng của tôi" />
      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'active', label: 'Đang xử lý', count: count('active') },
        { id: 'done', label: 'Đã giao', count: count('done') },
        { id: 'cancelled', label: 'Đã hủy', count: count('cancelled') },
      ]} />
      {loading ? <Loading /> : list.length === 0 ? (
        <EmptyState icon="receipt" title="Chưa có đơn hàng" action={<Link to="/menu" className="btn btn-primary">Đặt món ngay</Link>} />
      ) : (
        <div className="order-cards">
          {list.map((o) => (
            <Link key={o.id} to={`/orders/${o.id}`} className="card order-card">
              <div className="order-card-head">
                <strong>#{o.code}</strong>
                <OrderStatus status={o.status} />
              </div>
              <div className="order-card-thumbs">
                {o.items.slice(0, 4).map((i) => <img key={i.dishId} src={i.image} alt="" />)}
              </div>
              <p className="muted">{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</p>
              <div className="order-card-foot">
                <small className="muted">{formatDateTime(o.createdAt)}</small>
                <strong>{formatVND(o.total)}</strong>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
