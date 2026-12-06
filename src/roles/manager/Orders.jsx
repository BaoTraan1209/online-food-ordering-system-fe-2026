import { useState } from 'react';
import Icon from '../../components/Icon';
import { Button, useToast } from '../../components/ui';
import { cancelByManager, listOrders, retryInventory } from '../../services/orders';
import { useAction, useData } from '../../shared/hooks';
import { Loading, OrderTable, PageHeader, ReasonDialog, Tabs } from '../../shared/components';
import { CANCEL_REASONS } from '../../shared/StaffOrderDetail';

export const ORDER_GROUPS = [
  { id: 'kitchen', label: 'Chờ bếp / đang nấu', statuses: ['confirmed', 'preparing'] },
  { id: 'unpaid', label: 'Chờ thanh toán', statuses: ['pending_payment'] },
  { id: 'delivery', label: 'GHN đang giao', statuses: ['ready'] },
  { id: 'done', label: 'Hoàn tất', statuses: ['delivered'] },
  { id: 'failed', label: 'Đã hủy', statuses: ['cancelled'] },
  { id: 'all', label: 'Tất cả', statuses: null },
];

// MANAGER – 6. Quản lý đơn hàng: đơn đã thanh toán VNPAY tự chuyển xuống bếp; quản lý theo dõi, hủy (hoàn tiền), trừ kho lại
export default function ManagerOrders() {
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const [tab, setTab] = useState('kitchen');
  const [q, setQ] = useState('');
  const [cancelFor, setCancelFor] = useState(null);
  const { data: all, loading, reload } = useData(() => listOrders({ q }), [q], { initial: [] });
  const act = (fn, msg, key) => run(fn, msg, key).then(() => reload(true));

  const group = ORDER_GROUPS.find((g) => g.id === tab);
  const orders = group.statuses ? all.filter((o) => group.statuses.includes(o.status)) : all;

  return (
    <div className="page">
      {toast}
      <PageHeader title="Quản lý đơn hàng" subtitle="Đơn đã thanh toán VNPay tự chuyển xuống bếp. Hủy đơn đã thanh toán sẽ hoàn tiền và trả suất." />
      <div className="toolbar">
        <div className="search"><Icon name="search" size={17} /><input placeholder="Tìm mã đơn, tên hoặc SĐT khách…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={ORDER_GROUPS.map((g) => ({ id: g.id, label: g.label, count: g.statuses ? all.filter((o) => g.statuses.includes(o.status)).length : all.length }))} />
      {loading ? <Loading /> : (
        <OrderTable
          orders={orders}
          linkTo={(o) => `/manager/orders/${o.id}`}
          actions={(o) => (
            <>
              {o.status === 'confirmed' && o.inventoryStatus === 'FAILED' && (
                <Button className="btn-sm" loading={busy === o.id} onClick={() => act(() => retryInventory(o.id), `Đã trừ kho #${o.code}.`, o.id)}>Trừ kho lại</Button>
              )}{' '}
              {['pending_payment', 'confirmed', 'preparing'].includes(o.status) && (
                <Button variant="danger-ghost" className="btn-sm" onClick={() => setCancelFor(o)}>Hủy</Button>
              )}
            </>
          )}
        />
      )}
      <ReasonDialog open={!!cancelFor} title={`Hủy đơn #${cancelFor?.code}`} label="Lý do hủy (khách hàng sẽ thấy)" confirmText="Hủy đơn"
        suggestions={CANCEL_REASONS} onClose={() => setCancelFor(null)}
        onConfirm={(reason) => act(() => cancelByManager(cancelFor.id, reason), `Đã hủy #${cancelFor.code}.`)} />
    </div>
  );
}
