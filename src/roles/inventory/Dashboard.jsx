import { Link } from 'react-router-dom';
import { Alert, Badge } from '../../components/ui';
import { inventoryStats, listTransactions, TX_TYPE } from '../../services/inventory';
import { useData } from '../../shared/hooks';
import { Loading, PageHeader, StatCard } from '../../shared/components';
import { formatDateTime, formatQty } from '../../utils/format';

// INVENTORY – 1. Dashboard kho: tổng nguyên liệu, số lượng tồn, cảnh báo thiếu
export default function InventoryDashboard() {
  const { data: s, loading } = useData(inventoryStats, []);
  const { data: tx } = useData(() => listTransactions(), [], { initial: [] });
  if (loading) return <Loading />;

  return (
    <div className="page">
      <PageHeader title="Dashboard kho" subtitle="Tình trạng nguyên liệu và các giao dịch gần nhất." />
      {s.negative > 0 && <Alert>{s.negative} nguyên liệu bị bán vượt tồn ({s.oversold.map((i) => `${i.name} ${formatQty(i.quantity)}`).join(', ')}). Kiểm tra phiếu nhập bị quên, rồi kiểm kê để cân lại sổ.</Alert>}
      {s.expiring.length > 0 && <Alert type="info">{s.expiring.length} lô hết hạn / sắp hết hạn trong 24 giờ: {s.expiring.map((l) => `${l.name} (${l.lotCode})`).join(', ')}.</Alert>}
      <div className="stat-grid">
        <StatCard icon="box" label="Tổng nguyên liệu" value={s.total} to="/inventory/ingredients" />
        <StatCard icon="alert" label="Dưới mức tối thiểu" value={s.low.length} tone={s.low.length ? 'danger' : 'success'} to="/inventory/stock" />
        <StatCard icon="download" label="Phiếu nhập hôm nay" value={s.todayImports} tone="success" to="/inventory/import" />
        <StatCard icon="upload" label="Tự trừ / xuất hủy hôm nay" value={s.todayExports} tone="warning" to="/inventory/export" />
      </div>
      <div className="grid-2 grid-top">
        <div className="card">
          <div className="card-header row-between"><h2>Cần nhập thêm</h2><Link to="/inventory/import" className="see-all">Nhập kho</Link></div>
          {s.low.length === 0 && <p className="muted">Tất cả nguyên liệu đều đủ.</p>}
          <ul className="history-list">
            {s.low.map((i) => (
              <li key={i.id}>
                <strong>{i.name}</strong>
                <span className="danger-text">{i.level === 'OUT' ? 'Đã hết' : 'Sắp hết'} – còn {formatQty(i.quantity)} {i.unit}{i.portionsLeft != null ? ` (đủ ${i.portionsLeft} suất)` : ''}{i.minQuantity ? ` / tối thiểu ${formatQty(i.minQuantity)} ${i.unit}` : ''}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <div className="card-header row-between"><h2>Giao dịch gần đây</h2><Link to="/inventory/history" className="see-all">Lịch sử</Link></div>
          <ul className="history-list">
            {tx.slice(0, 8).map((t) => (
              <li key={t.id}>
                <span><Badge tone={TX_TYPE[t.type]?.tone}>{TX_TYPE[t.type]?.label || t.type}</Badge> <strong>{t.ingredientName}</strong> {t.plus ? '+' : '−'}{formatQty(t.quantity)} {t.unit}</span>
                <small className="muted">{formatDateTime(t.at)} · {t.orderCode ? `Đơn ${t.orderCode}…` : t.by}</small>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
