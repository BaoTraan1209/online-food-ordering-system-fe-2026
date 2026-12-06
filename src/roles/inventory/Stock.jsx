import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import { listIngredients } from '../../services/inventory';
import { useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';
import { formatQty } from '../../utils/format';

// Tình trạng tồn: màu dùng chung cho thẻ thống kê, thanh mức tồn và chữ tình trạng
const STATUS = {
  ok: { label: 'Đủ hàng', tone: 'success', icon: 'check', color: 'var(--success)' },
  low: { label: 'Sắp hết', tone: 'warning', icon: 'alert', color: '#f59e0b' },
  out: { label: 'Đã hết', tone: 'danger', icon: 'box', color: 'var(--danger)' },
};
const statusOf = (i) => (i.quantity <= 0 ? 'out' : i.low ? 'low' : 'ok');
const ORDER = { out: 0, low: 1, ok: 2 }; // hết trước, sắp hết sau, đủ cuối

// Bỏ dấu để gõ "ca hoi" vẫn ra "Cá hồi"
const plain = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();

// Thẻ thống kê bấm được → lọc bảng theo tình trạng đó
function FilterCard({ icon, tone, label, value, active, onClick }) {
  return (
    <button type="button" className="stat-card stat-link" onClick={onClick}
      style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit', borderColor: active ? 'var(--brand)' : undefined }}>
      <span className={`stat-icon tone-${tone}`}><Icon name={icon} size={20} /></span>
      <div><small>{label}</small><strong className={`tone-${tone}`} style={{ background: 'none' }}>{value}</strong></div>
    </button>
  );
}

// INVENTORY – 6. Tồn kho: kiểm tra số lượng nguyên liệu còn lại
export default function Stock() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const { data: items, loading } = useData(listIngredients, [], { initial: [] });

  // Đếm theo tình trạng cho 4 thẻ
  const count = useMemo(() => items.reduce((c, i) => ({ ...c, [statusOf(i)]: c[statusOf(i)] + 1 }), { ok: 0, low: 0, out: 0 }), [items]);

  // Lọc + sắp xếp: nguyên liệu cần xử lý (hết / sắp hết, % thấp) lên đầu
  const list = useMemo(() => {
    const k = plain(q.trim());
    return items
      .filter((i) => (!status || statusOf(i) === status) && (!k || plain(i.name).includes(k) || plain(i.code).includes(k)))
      .map((i) => ({ ...i, st: statusOf(i), pct: i.minQuantity > 0 ? Math.round((i.quantity / i.minQuantity) * 100) : null }))
      .sort((a, b) => ORDER[a.st] - ORDER[b.st] || (a.pct ?? 1e9) - (b.pct ?? 1e9));
  }, [items, status, q]);

  const toggle = (s) => setStatus(status === s ? '' : s);

  return (
    <div className="page stack">
      <PageHeader title="Tồn kho" subtitle="Theo dõi số lượng và tình trạng nguyên liệu trong kho. Tự cập nhật khi có đơn được trừ kho." />

      <div className="stat-grid">
        <FilterCard icon="layers" tone="brand" label="Tổng nguyên liệu" value={items.length} active={!status} onClick={() => setStatus('')} />
        {Object.entries(STATUS).map(([k, s]) => (
          <FilterCard key={k} icon={s.icon} tone={s.tone} label={s.label} value={count[k]} active={status === k} onClick={() => toggle(k)} />
        ))}
      </div>

      <div className="toolbar">
        <div className="search"><Icon name="search" size={17} />
          <input placeholder="Tìm theo tên hoặc mã nguyên liệu..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả tình trạng</option>
          {Object.entries(STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : (
        <div className="card table-card">
          <table className="table">
            <thead><tr><th>Nguyên liệu</th><th>Tồn kho</th><th>Tối thiểu</th><th style={{ width: '28%' }}>Mức tồn</th><th>Tình trạng</th><th /></tr></thead>
            <tbody>
              {list.map((i) => {
                const s = STATUS[i.st];
                // thanh đầy khi tồn gấp 3 lần mức tối thiểu; chưa đặt tối thiểu thì đầy nếu còn hàng
                const width = i.pct === null ? (i.quantity > 0 ? 100 : 0) : Math.min(100, i.pct / 3);
                return (
                  <tr key={i.id}>
                    <td><strong>{i.name}</strong></td>
                    <td style={{ color: i.st === 'ok' ? undefined : s.color }}><strong>{formatQty(i.quantity)}</strong> {i.unit}</td>
                    <td className="muted">{i.minQuantity > 0 ? `${formatQty(i.minQuantity)} ${i.unit}` : '—'}</td>
                    <td>
                      <div className="bar"><span style={{ width: `${width}%`, background: s.color }} /></div>
                      <small className="muted">{i.pct === null ? 'Chưa đặt tối thiểu' : `${i.pct}% mức tối thiểu`}</small>
                    </td>
                    <td><span style={{ color: s.color, display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}><Icon name={s.icon} size={15} />{s.label}</span></td>
                    <td className="right">{i.st !== 'ok' && <Link to="/inventory/import" className="btn btn-ghost btn-sm">Nhập thêm</Link>}</td>
                  </tr>
                );
              })}
              {!list.length && <tr><td colSpan={6} className="muted" style={{ textAlign: 'center' }}>Không có nguyên liệu phù hợp.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
