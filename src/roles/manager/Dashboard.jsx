import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge } from '../../components/ui';
import { GHN_STATUS, listDeliveries, orderStats, paymentStats } from '../../services/orders';
import { inventoryAlerts, shrinkageReport } from '../../services/inventory';
import { useData } from '../../shared/hooks';
import { Loading, PageHeader, StatCard } from '../../shared/components';
import { formatDateTime, formatQty, formatVND } from '../../utils/format';

const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const daysAgo = (n) => iso(new Date(Date.now() - n * 86400000));
const RANGES = [
  { id: 'today', label: 'Hôm nay', from: () => daysAgo(0) },
  { id: '7d', label: '7 ngày', from: () => daysAgo(6) },
  { id: '30d', label: '30 ngày', from: () => daysAgo(29) },
];

/**
 * MANAGER – Dashboard báo cáo nhà hàng, gom số liệu THẬT từ 4 service:
 *   order-service     GET /api/orders/manage/stats        doanh thu, đơn theo trạng thái, món bán chạy, việc cần xử lý
 *   payment-service   GET /api/payments/manage/stats      tiền thu VNPAY, hoàn tiền, tỉ lệ giao dịch thành công
 *   delivery-service  GET /api/deliveries                 vận đơn GHN theo trạng thái
 *   inventory-service GET /api/ingredients/alerts + /reports/shrinkage   sắp hết, sắp hết hạn, hao hụt
 * Mỗi khối tải riêng → 1 service lỗi thì các khối khác vẫn hiện.
 */
export default function ManagerDashboard() {
  const [range, setRange] = useState('7d');
  const from = RANGES.find((r) => r.id === range).from();
  const to = daysAgo(0);

  const orders = useData(() => orderStats({ from, to }), [from, to]);
  const pay = useData(() => paymentStats({ from, to }), [from, to]);
  const deliveries = useData(() => listDeliveries(), [], { initial: [] });
  const stock = useData(inventoryAlerts, []);
  const loss = useData(() => shrinkageReport({ from, to }), [from, to], { initial: [] });

  const s = orders.data;
  const p = pay.data;
  const maxDay = Math.max(1, ...(s?.daily || []).map((d) => d.revenue));
  const maxQty = Math.max(1, ...(s?.top_dishes || []).map((d) => d.quantity));
  const ghnCount = (statuses) => deliveries.data.filter((d) => statuses.includes(d.status)).length;

  return (
    <div className="page">
      <PageHeader
        title="Dashboard nhà hàng"
        subtitle={`Báo cáo từ ${from.split('-').reverse().join('/')} đến ${to.split('-').reverse().join('/')}`}
        actions={
          <div className="chip-row">
            {RANGES.map((r) => (
              <button key={r.id} className={`chip ${range === r.id ? 'active' : ''}`} onClick={() => setRange(r.id)}>{r.label}</button>
            ))}
          </div>
        }
      />

      {/* ===== Việc cần xử lý ngay ===== */}
      {s && (s.needs_attention.inventory_failed > 0 || s.needs_attention.refund_pending > 0) && (
        <Alert>
          {s.needs_attention.inventory_failed > 0 && <>{s.needs_attention.inventory_failed} đơn đã thanh toán nhưng trừ kho lỗi (bếp chưa nấu được). </>}
          {s.needs_attention.refund_pending > 0 && <>{s.needs_attention.refund_pending} đơn hủy đang chờ hoàn tiền / cần hoàn tay. </>}
          <Link to="/manager/orders">Xem đơn hàng</Link>
        </Alert>
      )}

      {/* ===== Doanh thu & đơn hàng (order-service) ===== */}
      {orders.loading ? <Loading /> : orders.error ? <Alert>Báo cáo đơn hàng: {orders.error}</Alert> : (
        <div className="stat-grid">
          <StatCard icon="card" label="Doanh thu (đơn đã thanh toán)" value={formatVND(s.revenue)} hint={`${s.paid_orders} đơn · TB ${formatVND(s.average_order_value)}/đơn`} tone="success" />
          <StatCard icon="receipt" label="Tổng đơn đặt" value={s.total_orders} hint={`${s.cancelled} đơn hủy · ${s.by_status.PENDING_PAYMENT || 0} chờ thanh toán`} to="/manager/orders" />
          <StatCard icon="flame" label="Bếp đang xử lý" value={s.needs_attention.waiting_kitchen + s.needs_attention.cooking} hint={`${s.needs_attention.waiting_kitchen} chờ nấu · ${s.needs_attention.cooking} đang nấu`} tone="warning" to="/manager/kitchen" />
          <StatCard icon="truck" label="GHN đang giao" value={s.needs_attention.delivering} hint={`${ghnCount(['delivery_fail', 'returned'])} vận đơn giao lỗi`} tone="info" to="/manager/deliveries" />
        </div>
      )}

      <div className="grid-2 grid-top">
        {/* Doanh thu theo ngày */}
        <div className="card">
          <div className="card-header"><h2>Doanh thu theo ngày</h2></div>
          {!s?.daily?.length && <p className="muted">Chưa có đơn đã thanh toán trong khoảng này.</p>}
          {s?.daily?.map((d) => (
            <div key={d.day} className="bar-row">
              <span className="bar-rank">{d.day.slice(8, 10)}/{d.day.slice(5, 7)}</span>
              <div className="bar-info">
                <div className="row-between"><strong>{formatVND(d.revenue)}</strong><small className="muted">{d.orders} đơn</small></div>
                <div className="bar"><span style={{ width: `${(d.revenue / maxDay) * 100}%` }} /></div>
              </div>
            </div>
          ))}
        </div>

        {/* Món bán chạy */}
        <div className="card">
          <div className="card-header"><h2>Món bán chạy</h2><Link to="/manager/dishes" className="see-all">Thực đơn</Link></div>
          {!s?.top_dishes?.length && <p className="muted">Chưa có dữ liệu.</p>}
          {s?.top_dishes?.map((b, i) => (
            <div key={b.menu_item_id} className="bar-row">
              <span className="bar-rank">{i + 1}</span>
              <div className="bar-info">
                <div className="row-between"><strong>{b.name}</strong><small className="muted">{b.quantity} suất · {formatVND(b.revenue)}</small></div>
                <div className="bar"><span style={{ width: `${(b.quantity / maxQty) * 100}%` }} /></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2 grid-top">
        {/* Thanh toán VNPAY (payment-service) */}
        <div className="card">
          <div className="card-header"><h2>Thanh toán VNPay</h2><Link to="/manager/payments" className="see-all">Giao dịch</Link></div>
          {pay.loading ? <Loading /> : pay.error ? <p className="danger-text">{pay.error}</p> : (
            <>
              <dl className="summary-lines">
                <div><dt>Tiền đã thu</dt><dd>{formatVND(p.collected)}</dd></div>
                <div><dt>Đã hoàn tiền</dt><dd>{formatVND(p.refunded)}</dd></div>
                <div className="summary-total"><dt>Thực thu</dt><dd>{formatVND(p.net)}</dd></div>
              </dl>
              <ul className="role-bars">
                <li><span>Giao dịch thành công</span><div className="bar"><span style={{ width: `${p.success_rate}%` }} /></div><strong>{p.success_rate}%</strong></li>
              </ul>
              <small className="muted">
                {p.transactions} giao dịch · {p.by_status.PAID?.count || 0} thành công · {p.by_status.FAILED?.count || 0} thất bại
                {p.refunds_need_action > 0 && <span className="danger-text"> · {p.refunds_need_action} hoàn tiền cần xử lý tay</span>}
              </small>
            </>
          )}
        </div>

        {/* Giao hàng GHN (delivery-service) */}
        <div className="card">
          <div className="card-header"><h2>Giao hàng GHN</h2><Link to="/manager/deliveries" className="see-all">Vận đơn</Link></div>
          {deliveries.error ? <p className="danger-text">{deliveries.error}</p> : (
            <ul className="role-bars">
              {[
                ['Chờ lấy hàng', ['ready_to_pick', 'picking']],
                ['Đang giao', ['picked', 'delivering']],
                ['Giao thành công', ['delivered']],
                ['Giao lỗi / hoàn hàng', ['delivery_fail', 'returned']],
                ['Đã hủy', ['cancel']],
              ].map(([label, st]) => (
                <li key={label}>
                  <span>{label}</span>
                  <div className="bar"><span style={{ width: `${(ghnCount(st) / Math.max(1, deliveries.data.length)) * 100}%` }} /></div>
                  <strong>{ghnCount(st)}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid-2 grid-top">
        {/* Cảnh báo kho (inventory-service) */}
        <div className="card">
          <div className="card-header"><h2>Cảnh báo kho</h2><Link to="/manager/inventory" className="see-all">Theo dõi kho</Link></div>
          {stock.loading ? <Loading /> : stock.error ? <p className="danger-text">{stock.error}</p> : (
            <ul className="history-list">
              {stock.data.low.map((i) => (
                <li key={`l${i.id}`}><span><Badge tone="danger">{i.level === 'OUT' ? 'Đã hết' : 'Sắp hết'}</Badge> <strong>{i.name}</strong></span><small className="muted">còn {formatQty(i.quantity)} {i.unit}{i.portionsLeft != null ? ` · đủ ${i.portionsLeft} suất` : ''}</small></li>
              ))}
              {stock.data.expiring.map((l) => (
                <li key={`e${l.lotId}`}><span><Badge tone="warning">{l.expired ? 'Quá hạn' : 'Sắp hết hạn'}</Badge> <strong>{l.name}</strong> · lô {l.lotCode}</span><small className="muted">còn {formatQty(l.remaining)} · hạn {formatDateTime(l.expiryAt)}</small></li>
              ))}
              {stock.data.oversold.map((i) => (
                <li key={`o${i.id}`}><span><Badge tone="danger">Bán vượt tồn</Badge> <strong>{i.name}</strong></span><small className="muted">thiếu {formatQty(i.quantity)} – cần kiểm kê</small></li>
              ))}
              {!stock.data.low.length && !stock.data.expiring.length && !stock.data.oversold.length && <p className="muted">Kho ổn định.</p>}
            </ul>
          )}
        </div>

        {/* Hao hụt nguyên liệu */}
        <div className="card">
          <div className="card-header"><h2>Hao hụt nguyên liệu</h2></div>
          {loss.error ? <p className="danger-text">{loss.error}</p> : !loss.data.length ? <p className="muted">Chưa có dữ liệu.</p> : (
            <table className="table">
              <thead><tr><th>Nguyên liệu</th><th>Dùng theo định mức</th><th>Hủy + mất</th><th>Tỉ lệ</th><th>Giá trị</th></tr></thead>
              <tbody>
                {loss.data.slice(0, 6).map((r) => (
                  <tr key={r.item_id}>
                    <td><strong>{r.item_name}</strong></td>
                    <td>{formatQty(r.used)} {r.unit}</td>
                    <td>{formatQty(r.waste + r.unexplained)} {r.unit}</td>
                    <td className={r.loss_rate > 5 ? 'danger-text' : ''}>{r.loss_rate}%</td>
                    <td>{formatVND(r.loss_value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
