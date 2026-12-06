import { Alert, Badge } from '../../components/ui';
import { listIngredients, listTransactions, TX_TYPE } from '../../services/inventory';
import { useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';
import { formatDateTime, formatQty } from '../../utils/format';

// MANAGER – 8. Theo dõi kho: tồn kho & cảnh báo thiếu nguyên liệu (chỉ xem)
export default function InventoryMonitor() {
  const { data: items, loading } = useData(listIngredients, [], { initial: [] });
  const { data: tx } = useData(() => listTransactions({ type: 'auto' }), [], { initial: [] });
  const low = items.filter((i) => i.low);

  return (
    <div className="page">
      <PageHeader title="Theo dõi kho" subtitle="Tồn kho hiện tại và nguyên liệu tự trừ theo đơn hàng. Nhập/xuất kho do nhân viên kho thực hiện." />
      {low.length > 0 && (
        <Alert>Có {low.length} nguyên liệu sắp hết / đã hết: {low.map((i) => i.name).join(', ')}. Cân nhắc chuyển các món liên quan sang “Hết hàng”.</Alert>
      )}
      {loading ? <Loading /> : (
        <div className="split-layout">
          <div className="card table-card">
            <table className="table">
              <thead><tr><th>Nguyên liệu</th><th>Tồn kho</th><th>Tối thiểu</th><th>Tình trạng</th></tr></thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.id}>
                    <td><strong>{i.name}</strong></td>
                    <td className={i.low ? 'danger-text' : ''}><strong>{formatQty(i.quantity)}</strong> {i.unit}</td>
                    <td>{formatQty(i.minQuantity)} {i.unit}</td>
                    <td>{i.quantity <= 0 ? <Badge tone="danger">Đã hết</Badge> : i.low ? <Badge tone="danger">Sắp hết</Badge> : <Badge tone="success">Đủ</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <aside className="card">
            <div className="card-header"><h2>Tự trừ theo đơn gần đây</h2></div>
            <ul className="history-list">
              {tx.slice(0, 12).map((t) => (
                <li key={t.id}>
                  <strong>{t.ingredientName} −{formatQty(t.quantity)} {t.unit}</strong>
                  <span><Badge tone={TX_TYPE[t.type]?.tone}>Đơn {t.orderCode}…</Badge> {t.lotCode && <code>{t.lotCode}</code>} {t.note}</span>
                  <small className="muted">{formatDateTime(t.at)}</small>
                </li>
              ))}
              {tx.length === 0 && <p className="muted">Chưa có.</p>}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
