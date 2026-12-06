import { Badge } from '../../components/ui';
import { TX_TYPE } from '../../services/inventory';
import { formatDateTime, formatQty } from '../../utils/format';

// Bảng giao dịch kho dùng chung
export default function TxTable({ title, rows }) {
  return (
    <div className="card table-card">
      {title && <div className="card-header pad"><h2>{title}</h2></div>}
      <table className="table">
        <thead><tr><th>Thời gian</th><th>Loại</th><th>Nguyên liệu</th><th>Số lượng</th><th>Chi tiết</th></tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={5} className="table-empty">Chưa có giao dịch.</td></tr>}
          {rows.map((t) => {
            const plus = t.plus;
            return (
              <tr key={t.id}>
                <td><small>{formatDateTime(t.at)}</small></td>
                <td><Badge tone={TX_TYPE[t.type]?.tone}>{TX_TYPE[t.type]?.label || t.type}</Badge></td>
                <td><strong>{t.ingredientName}</strong></td>
                <td className={plus ? 'ok-text' : 'danger-text'}><strong>{plus ? '+' : '−'}{formatQty(t.quantity)}</strong> {t.unit}</td>
                <td>
                  {t.lotCode && <code>{t.lotCode} </code>}
                  {t.orderCode && <span className="code-link">Đơn {t.orderCode}… </span>}
                  <small className="muted">{t.note} · {t.by}</small>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
