import { Link } from 'react-router-dom';
import { Alert } from '../../components/ui';
import { usersApi } from '../../api/users';
import { orderStats, paymentStats } from '../../services/orders';
import { ROLE_LABELS } from '../../constants/roles';
import { useData } from '../../shared/hooks';
import { Loading, PageHeader, StatCard } from '../../shared/components';
import { formatVND } from '../../utils/format';

// Đếm tài khoản theo role (auth-service thật, mỗi role 1 request lấy meta.total)
async function accountStats() {
  const roles = Object.keys(ROLE_LABELS);
  const totals = await Promise.all(roles.map((role) => usersApi.list({ role }).then((r) => r.meta.total)));
  const locked = await usersApi.list({ status: 'locked' }).then((r) => r.meta.total);
  return { byRole: Object.fromEntries(roles.map((r, i) => [r, totals[i]])), total: totals.reduce((a, b) => a + b, 0), locked };
}

// ADMIN – 1. Dashboard: tổng số tài khoản, nhà hàng, đơn hàng, giao dịch
export default function AdminDashboard() {
  const { data: acc, error: accError } = useData(accountStats, [], { live: false });
  const { data: s, loading, error } = useData(() => orderStats({}), []);
  const { data: p } = useData(() => paymentStats({}), []);

  if (loading) return <Loading />;
  if (error) return <Alert>Báo cáo đơn hàng: {error}</Alert>;
  const st = s.by_status;

  return (
    <div className="page">
      <PageHeader title="Dashboard hệ thống" subtitle="Tổng quan toàn hệ thống SushiKawaii." />
      {accError && <Alert>Không lấy được số liệu tài khoản: {accError}</Alert>}

      <div className="stat-grid">
        <StatCard icon="users" label="Tài khoản" value={acc ? acc.total : '…'} hint={acc ? `${acc.locked} tài khoản đang khóa` : ''} to="/admin/accounts" />
        <StatCard icon="store" label="Nhà hàng" value={1} tone="info" to="/admin/restaurants" />
        <StatCard icon="receipt" label="Đơn hàng (7 ngày)" value={s.total_orders} hint={`${formatVND(s.revenue)} doanh thu · ${s.cancelled} đã hủy`} tone="warning" to="/admin/orders" />
        <StatCard icon="card" label="Giao dịch VNPay" value={p ? p.transactions : '…'} hint={p ? `${formatVND(p.collected)} · ${p.success_rate}% thành công` : ''} tone="success" to="/admin/payments" />
      </div>

      <div className="grid-2 grid-top">
        <div className="card">
          <div className="card-header row-between"><h2>Tài khoản theo vai trò</h2><Link to="/admin/accounts" className="see-all">Quản lý tài khoản</Link></div>
          {!acc ? <p className="muted">Đang tải…</p> : (
            <ul className="role-bars">
              {Object.entries(ROLE_LABELS).map(([code, label]) => (
                <li key={code}>
                  <span>{label}</span>
                  <div className="bar"><span style={{ width: `${(acc.byRole[code] / Math.max(1, acc.total)) * 100}%` }} /></div>
                  <strong>{acc.byRole[code]}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <div className="card-header"><h2>Đơn hàng theo trạng thái</h2></div>
          <ul className="role-bars">
            {[['Chờ thanh toán', st.PENDING_PAYMENT || 0], ['Ở bếp', (st.CONFIRMED || 0) + (st.PREPARING || 0)], ['GHN đang giao', st.READY || 0], ['Đã giao', st.COMPLETED || 0], ['Đã hủy', st.CANCELLED || 0]].map(([label, n]) => (
              <li key={label}>
                <span>{label}</span>
                <div className="bar"><span style={{ width: `${(n / Math.max(1, s.total_orders)) * 100}%` }} /></div>
                <strong>{n}</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}