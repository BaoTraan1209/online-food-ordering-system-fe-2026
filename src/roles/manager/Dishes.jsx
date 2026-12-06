import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import ImagePicker from '../../components/ImagePicker';
import { Alert, Badge, Button, Modal, TextField, useToast } from '../../components/ui';
import { createDish, deleteDish, DISH_STATUS, listCategories, listDishes, updateDish, updateStatus, updateStock } from '../../services/catalog';
import { parseError } from '../../api/client';
import { useAction, useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';
import { formatVND } from '../../utils/format';

const EMPTY = { name: '', description: '', categoryId: '', price: '', stock: '10', isFeatured: false };
const validStock = (v) => String(v).trim() !== '' && Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 999;

// Ô sửa số suất ngay trong bảng: Enter hoặc bấm ra ngoài là lưu, nhập sai thì trả về số cũ
function StockInput({ dish, onSave, disabled }) {
  const [v, setV] = useState(String(dish.stock ?? 0));
  useEffect(() => setV(String(dish.stock ?? 0)), [dish.stock]);
  const commit = () => {
    if (!validStock(v) || Number(v) === Number(dish.stock ?? 0)) return setV(String(dish.stock ?? 0));
    onSave(Number(v));
  };
  return (
    <input className="stock-input" type="number" min={0} max={999} step={1} value={v} disabled={disabled}
      onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
  );
}

// Form thêm / sửa món (dùng chung 1 form)
function DishForm({ open, dish, categories, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isEdit = !!dish;

  useEffect(() => {
    if (!open) return;
    setForm(dish
      ? { name: dish.name, description: dish.description || '', categoryId: dish.categoryId, isFeatured: dish.isFeatured }
      : { ...EMPTY, categoryId: categories[0]?.id || '' });
    setFile(null);
    setError('');
  }, [open, dish, categories]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Vui lòng nhập tên món.');
    if (!isEdit && !(Number.isInteger(Number(form.price)) && Number(form.price) >= 1000)) return setError('Giá tối thiểu 1.000đ.');
    if (!isEdit && !validStock(form.stock)) return setError('Số suất phải là số nguyên từ 0 đến 999.');

    setLoading(true);
    try {
      if (isEdit) await updateDish(dish.id, form);
      else await createDish({ ...form, image: file }); // gửi thẳng File, service tự upload sau khi tạo món
      onSaved(isEdit ? 'Đã cập nhật món.' : 'Đã thêm món mới.');
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} title={isEdit ? `Sửa món: ${dish.name}` : 'Thêm món mới'} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Hủy</Button><Button type="submit" form="dish-form" loading={loading}>{isEdit ? 'Lưu thay đổi' : 'Thêm món'}</Button></>}>
      <form id="dish-form" className="stack" onSubmit={submit} noValidate>
        <Alert onClose={() => setError('')}>{error}</Alert>
        <TextField label="Tên món" value={form.name} onChange={(e) => set('name', e.target.value)} />
        <label className="field"><span className="field-label">Danh mục</span>
          <select className="select" value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.hidden ? ' (đang ẩn)' : ''}</option>)}
          </select>
        </label>
        {!isEdit && (
          <div className="grid-2">
            <TextField label="Giá bán (VND)" type="number" min={1000} step={1000} value={form.price} onChange={(e) => set('price', e.target.value)} hint={form.price ? formatVND(form.price) : 'Ví dụ: 89000'} />
            <TextField label="Số suất hôm nay" type="number" min={0} max={999} step={1} value={form.stock} onChange={(e) => set('stock', e.target.value)} hint="Từ 0 đến 999 (0 = hết hàng)" />
          </div>
        )}
        {isEdit && <small className="muted">Số suất và trạng thái sửa ngay trên bảng. Giá & hình ảnh sửa ở trang “Giá & hình ảnh”.</small>}
        <label className="field"><span className="field-label">Mô tả</span>
          <textarea className="textarea" rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </label>
        <label className="checkbox"><input type="checkbox" checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} /><span>Món nổi bật (hiện ở trang chủ khách hàng)</span></label>
        {!isEdit && <ImagePicker label="Ảnh món (không bắt buộc – mặc định dùng ảnh danh mục)" file={file} onChange={setFile} />}
      </form>
    </Modal>
  );
}

// MANAGER – Quản lý món ăn: thêm, sửa, xóa + số suất + trạng thái (còn hàng / hết hàng / ngừng bán)
export default function Dishes() {
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const [editing, setEditing] = useState(undefined); // undefined = đóng form, null = thêm mới, object = sửa
  const [filters, setFilters] = useState({ q: '', category: '', status: '' });
  const { data: categories } = useData(() => listCategories({ includeHidden: true }), [], { initial: [] });
  const { data: dishes, loading, reload } = useData(
    () => listDishes({ ...filters, includeHidden: true }),
    [filters.q, filters.category, filters.status],
    { initial: [] }
  );

  const setFilter = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  // Mọi thao tác trên 1 dòng đều theo 1 khuôn: gọi API → tải lại bảng → báo toast
  const act = (d, fn, msg) => run(async () => { await fn(); await reload(true); }, msg, d.id);

  const remove = (d) => {
    if (!window.confirm(`Xóa món "${d.name}"?\n\nMón sẽ biến mất khỏi thực đơn và tìm kiếm.`)) return;
    act(d, () => deleteDish(d.id), `Đã xóa ${d.name}.`);
  };

  return (
    <div className="page">
      {toast}
      <PageHeader title="Quản lý món ăn" subtitle=""
        actions={<Button onClick={() => setEditing(null)}><Icon name="plus" size={17} /> Thêm món</Button>} />

      <div className="toolbar">
        <div className="search"><Icon name="search" size={17} />
          <input placeholder="" value={filters.q} onChange={setFilter('q')} />
        </div>
        <select className="select" value={filters.category} onChange={setFilter('category')}>
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select className="select" value={filters.status} onChange={setFilter('status')}>
          <option value="">Tất cả trạng thái</option>
          {Object.entries(DISH_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : (
        <div className="card table-card">
          <table className="table">
            <thead><tr><th>Món ăn</th><th>Danh mục</th><th>Giá</th><th>Suất còn</th><th>Trạng thái</th><th className="right">Thao tác</th></tr></thead>
            <tbody>
              {dishes.length === 0 && <tr><td colSpan={6} className="table-empty">Không có món nào.</td></tr>}
              {dishes.map((d) => (
                <tr key={d.id} className={[d.status === 'hidden' && 'row-muted', busy === d.id && 'row-busy'].filter(Boolean).join(' ')}>
                  <td><div className="dish-cell">
                    <span className={`dish-thumb ${d.hasOwnImage ? '' : 'is-illustration'}`}><img src={d.image} alt="" /></span>
                    <div><strong>{d.name} {d.isFeatured && <Badge tone="brand">Nổi bật</Badge>}</strong><small className="clamp-1">{d.description}</small></div>
                  </div></td>
                  <td>{d.category?.name}{d.category?.hidden && <small className="muted"> (danh mục ẩn)</small>}</td>
                  <td><strong>{formatVND(d.price)}</strong></td>
                  <td>
                    <StockInput dish={d} disabled={busy === d.id}
                      onSave={(v) => act(d, () => updateStock(d.id, v), `Đã cập nhật suất ${d.name}: ${v} suất.`)} />
                  </td>
                  <td>
                    <div className="segmented">
                      {Object.entries(DISH_STATUS).map(([k, v]) => (
                        <button key={k} type="button" className={`seg seg-${k} ${d.status === k ? 'active' : ''}`}
                          disabled={busy === d.id || (k === 'available' && Number(d.stock ?? 0) <= 0)}
                          title={k === 'available' && Number(d.stock ?? 0) <= 0 ? 'Nhập số suất > 0 trước' : ''}
                          onClick={() => d.status !== k && act(d, () => updateStatus(d.id, k), `${d.name}: ${v.label}.`)}>
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </td>
                  <td className="right nowrap">
                    <Button variant="ghost" className="btn-sm" onClick={() => setEditing(d)}>Sửa</Button>{' '}
                    <Button variant="danger-ghost" className="btn-sm" onClick={() => remove(d)}><Icon name="trash" size={15} /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DishForm open={editing !== undefined} dish={editing} categories={categories}
        onClose={() => setEditing(undefined)}
        onSaved={async (msg) => { setEditing(undefined); await reload(true); showToast(msg); }} />
    </div>
  );
}