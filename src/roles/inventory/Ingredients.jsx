import { useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import { Alert, Badge, Button, Modal, TextField, useToast } from '../../components/ui';
import { createIngredient, deleteIngredient, listIngredients, UNITS, updateIngredient } from '../../services/inventory';
import { parseError } from '../../api/client';
import { useAction, useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';
import { formatQty } from '../../utils/format';


function IngredientForm({ open, item, onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', unit: 'g', minQuantity: 0 });
  const [error, setError] = useState('');
  useEffect(() => {
    if (open) {
      setForm(item ? { name: item.name, unit: item.unit, minQuantity: item.minQuantity } : { name: '', unit: 'g', minQuantity: 0 });
      setError('');
    }
  }, [open, item]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Vui lòng nhập tên nguyên liệu.');
    try {
      if (item) await updateIngredient(item.id, form);
      else await createIngredient(form);
      onSaved(item ? 'Đã cập nhật nguyên liệu.' : 'Đã thêm nguyên liệu (tồn = 0, hãy nhập kho).');
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  return (
    <Modal open={open} title={item ? `Sửa: ${item.name}` : 'Thêm nguyên liệu'} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Hủy</Button><Button type="submit" form="ing-form">Lưu</Button></>}>
      <form id="ing-form" className="stack" onSubmit={submit} noValidate>
        <Alert onClose={() => setError('')}>{error}</Alert>
        <TextField label="Tên nguyên liệu" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <div className="grid-2">
          <label className="field"><span className="field-label">Đơn vị đo</span>
            <select className="select" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
              {Object.entries(UNITS).map(([u, label]) => <option key={u} value={u}>{label}</option>)}
            </select>
          </label>
          <TextField label="Mức tối thiểu (còn ≤ mức này hoặc không đủ 5 suất sẽ báo sắp hết)" type="number" min={0} step="any" value={form.minQuantity} onChange={(e) => setForm({ ...form, minQuantity: e.target.value })} />
        </div>
        {item && <small className="muted">Số lượng tồn chỉ thay đổi qua Nhập kho / Xuất kho để luôn có lịch sử. Đã có lô nhập thì không đổi được đơn vị.</small>}
      </form>
    </Modal>
  );
}

// Trạng thái tồn – dùng cho ô lọc
const STOCK_STATUS = {
  ok: 'Đủ hàng',
  low: 'Sắp hết',
  out: 'Đã hết',
};
const stockStatus = (i) => (i.quantity <= 0 ? 'out' : i.low ? 'low' : 'ok');

// Bỏ dấu để gõ "ca hoi" vẫn ra "Cá hồi"
const plain = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

// INVENTORY – 2. Quản lý nguyên liệu: thêm, sửa nguyên liệu và đơn vị đo
export default function Ingredients() {
  const [toast, showToast] = useToast();
  const [, run] = useAction(showToast);
  const [editing, setEditing] = useState(undefined);
  const [filters, setFilters] = useState({ q: '', unit: '', status: '' });
  const { data: items, loading, reload } = useData(listIngredients, [], { initial: [] });

  const setFilter = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  // Lọc ngay trên trình duyệt (danh sách nguyên liệu ít, không cần gọi lại API)
  const list = useMemo(() => {
    const q = plain(filters.q.trim());
    return items.filter((i) =>
      (!q || plain(i.name).includes(q) || plain(i.code).includes(q))
      && (!filters.unit || i.unit === filters.unit)
      && (!filters.status || stockStatus(i) === filters.status));
  }, [items, filters]);

  return (
    <div className="page">
      {toast}
      <PageHeader title="Quản lý nguyên liệu" actions={<Button onClick={() => setEditing(null)}><Icon name="plus" size={17} /> Thêm nguyên liệu</Button>} />

      <div className="toolbar">
        <div className="search"><Icon name="search" size={17} />
          <input placeholder="Tìm theo tên hoặc mã nguyên liệu..." value={filters.q} onChange={setFilter('q')} />
        </div>
        <select className="select" value={filters.unit} onChange={setFilter('unit')}>
          <option value="">Tất cả đơn vị</option>
          {Object.entries(UNITS).map(([u, label]) => <option key={u} value={u}>{label}</option>)}
        </select>
        <select className="select" value={filters.status} onChange={setFilter('status')}>
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STOCK_STATUS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : (
        <div className="card table-card">
          <table className="table">
            <thead><tr><th>Nguyên liệu</th><th>Đơn vị</th><th>Tồn kho</th><th>Mức tối thiểu</th><th>Dùng cho</th><th className="right">Thao tác</th></tr></thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id}>
                  <td><strong>{i.name}</strong> {i.low && <Badge tone="danger">Sắp hết</Badge>}</td>
                  <td>{i.unit}</td>
                  <td>{formatQty(i.quantity)}</td>
                  <td>{formatQty(i.minQuantity)}</td>
                  <td>{i.usedIn} món</td>
                  <td className="right nowrap">
                    <Button variant="ghost" className="btn-sm" onClick={() => setEditing(i)}>Sửa</Button>{' '}
                    <Button variant="danger-ghost" className="btn-sm" onClick={() => window.confirm(`Ngừng sử dụng ${i.name}? (lịch sử kho vẫn được giữ)`) && run(() => deleteIngredient(i.id), `Đã ngừng sử dụng ${i.name}.`).then(() => reload(true))}><Icon name="trash" size={15} /></Button>
                  </td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={6} className="muted" style={{ textAlign: 'center' }}>Không có nguyên liệu phù hợp.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <IngredientForm open={editing !== undefined} item={editing} onClose={() => setEditing(undefined)} onSaved={(m) => { setEditing(undefined); showToast(m); reload(true); }} />
    </div>
  );
}