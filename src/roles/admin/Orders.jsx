import { useState } from 'react';
import Icon from '../../components/Icon';
import { listOrders } from '../../services/orders';
import { useData } from '../../shared/hooks';
import { Loading, OrderTable, PageHeader, Tabs } from '../../shared/components';
import { ORDER_GROUPS } from '../manager/Orders';

// ADMIN – 5. Giám sát đơn hàng: xem danh sách và trạng thái tất cả đơn (chỉ xem)
export default function AdminOrders() {
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const { data: all, loading } = useData(() => listOrders({ q }), [q], { initial: [] });
  const group = ORDER_GROUPS.find((g) => g.id === tab);
  const orders = group.statuses ? all.filter((o) => group.statuses.includes(o.status)) : all;

  return (
    <div className="page">
      <PageHeader title="Giám sát đơn hàng" subtitle="Theo dõi toàn bộ đơn hàng (chỉ xem). Xử lý đơn do quản lý nhà hàng thực hiện." />
      <div className="toolbar">
        <div className="search"><Icon name="search" size={17} /><input placeholder="Tìm mã đơn, khách hàng…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={ORDER_GROUPS.map((g) => ({ id: g.id, label: g.label, count: g.statuses ? all.filter((o) => g.statuses.includes(o.status)).length : all.length }))} />
      {loading ? <Loading /> : <OrderTable orders={orders} linkTo={(o) => `/admin/orders/${o.id}`} />}
    </div>
  );
}
