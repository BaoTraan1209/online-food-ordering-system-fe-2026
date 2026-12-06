import { useState } from 'react';
import Icon from '../../components/Icon';
import { Badge } from '../../components/ui';
import { listPayments, paymentStats, PAY_STATUS } from '../../services/orders';
import { useData } from '../../shared/hooks';
import { Loading, PageHeader, StatCard } from '../../shared/components';
import { formatDateTime, formatVND } from '../../utils/format';

// Mã phản hồi VNPAY hay gặp
const VNP_CODE = { '00': 'Thành công', '24': 'Khách hủy giao dịch', '11': 'Hết hạn chờ thanh toán', '51': 'Không đủ số dư', '65': 'Vượt hạn mức', '75': 'Ngân hàng bảo trì', '79': 'Nhập sai mật khẩu quá số lần' };

// ADMIN / MANAGER – Giám sát thanh toán VNPAY (payment-service: GET /api/payments/manage + /stats)
export default function Payments({ orderBase = '/admin/orders' }) {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const { data: list, loading } = useData(() => listPayments({ status, q }), [status, q], { initial: [] });
  const { data: s } = useData(() => paymentStats({}), []);

  return (
    <div className="page">
      <PageHeader title="Giám sát thanh toán" subtitle="Giao dịch VNPay (sandbox). Mã phản hồi 00 = thành công, 24 = khách hủy giao dịch." />
      {s && (
        <div className="stat-grid">
          <StatCard icon="card" label="Tiền đã thu (7 ngày)" value={formatVND(s.collected)} hint={`Thực thu ${formatVND(s.net)}`} tone="success" />
          <StatCard icon="shield" label="Giao dịch VNPay" value={s.transactions} hint={`${s.success_rate}% thành công`} tone="info" />
          <StatCard icon="refresh" label="Đã hoàn tiền" value={formatVND(s.refunded)} hint={`${s.refunds_need_action} yêu cầu cần xử lý tay`} tone="warning" />
        </div>
      )}
      <div className="toolbar">
        <div className="search"><Icon name="search" size={17} /><input placeholder="Mã đơn, mã giao dịch…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả kết quả</option>
          {Object.entries(PAY_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>
      {loading ? <Loading /> : (
        <div className="card table-card">
          <table className="table">
            <thead><tr><th>Đơn</th><th>Mã giao dịch VNPay</th><th>Số tiền</th><th>Kết quả</th><th>Thời gian</th></tr></thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan={5} className="table-empty">Không có giao dịch.</td></tr>}
              {list.map((p) => (
                <tr key={p.id}>
                  <td><a href={`${orderBase}/${p.orderId}`} className="code-link">#{p.orderCode}</a></td>
                  <td><code>{p.transactionNo || '—'}</code><br /><small className="muted">{p.txnRef}</small></td>
                  <td><strong>{formatVND(p.amount)}</strong></td>
                  <td>
                    <Badge tone={PAY_STATUS[p.status]?.tone}>{PAY_STATUS[p.status]?.label || p.status}</Badge>
                    {p.responseCode && <small className="muted"> ({p.responseCode} – {VNP_CODE[p.responseCode] || 'xem bảng mã VNPay'})</small>}
                  </td>
                  <td><small>{formatDateTime(p.paidAt || p.createdAt)}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
