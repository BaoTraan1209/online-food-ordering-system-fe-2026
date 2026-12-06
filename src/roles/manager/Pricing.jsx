import { useEffect, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { Badge, Button, Modal, useToast } from '../../components/ui';
import { DISH_STATUS, listCategories, listDishes, priceHistory, removeImage, updateDish, updateImage, updatePrice } from '../../services/catalog';
import { useAction, useData } from '../../shared/hooks';
import { EmptyState, Loading, PageHeader } from '../../shared/components';
import { formatDateTime, formatVND } from '../../utils/format';

// Ô sửa giá ngay trong bảng: sửa xong bấm Enter hoặc bấm ra ngoài là lưu
function PriceCell({ dish, onSave }) {
  const [value, setValue] = useState(String(dish.price));
  useEffect(() => setValue(String(dish.price)), [dish.price]);
  const commit = () => {
    if (Number(value) !== dish.price) onSave(Number(value), () => setValue(String(dish.price)));
  };
  return (
    <div className="price-cell">
      <input type="number" min={1000} step={1000} value={value} onChange={(e) => setValue(e.target.value)}
        onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} aria-label={`Giá ${dish.name}`} />
      <span>đ</span>
    </div>
  );
}

function DescriptionDialog({ dish, onClose, onSave }) {
  const [text, setText] = useState('');
  useEffect(() => setText(dish?.description || ''), [dish]);
  return (
    <Modal open={!!dish} title={`Mô tả: ${dish?.name}`} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Hủy</Button><Button onClick={() => onSave(text)}>Lưu</Button></>}>
      <textarea className="textarea" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
    </Modal>
  );
}

// MANAGER – Quản lý giá & hình ảnh: giá bán, ảnh, mô tả món
export default function Pricing() {
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const [filters, setFilters] = useState({ q: '', category: '', status: '' });
  const [descFor, setDescFor] = useState(null);
  const [historyFor, setHistoryFor] = useState(null);
  const fileRef = useRef(null);
  const uploadFor = useRef(null);

  const { data: categories } = useData(() => listCategories({ includeHidden: true }), [], { initial: [], live: false });
  const { data: dishes, loading } = useData(
    () => listDishes({ ...filters, includeHidden: true }),
    [filters.q, filters.category, filters.status],
    { initial: [] }
  );
  // Lịch sử giá của 1 món – chỉ tải khi mở hộp thoại
  const { data: dishHistory, loading: historyLoading } = useData(
    () => (historyFor ? priceHistory(historyFor.id) : Promise.resolve([])),
    [historyFor?.id],
    { initial: [], live: false }
  );

  const setFilter = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  const savePrice = (d) => async (price, revert) => {
    const ok = await run(() => updatePrice(d.id, price),`Đã cập nhật giá ${d.name}: ${formatVND(d.price)} → ${formatVND(price)}.`,d.id);
    if (!ok) revert();
  };

  const pickImage = (d) => {
    uploadFor.current = d;
    fileRef.current?.click();
  };
  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const d = uploadFor.current;
    if (!file || !d) return;
    if (file.size > 2 * 1024 * 1024) return showToast('Ảnh tối đa 2MB.', 'error');
    run(() => updateImage(d.id, file), `Đã đổi ảnh ${d.name}. Đơn cũ vẫn hiển thị ảnh lúc đặt.`, d.id); // gửi thẳng File lên BE
  };

  return (
    <div className="page">
      {toast}
      <PageHeader title="Quản lý giá & hình ảnh" />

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

      {loading ? <Loading /> : dishes.length === 0 ? (
        <EmptyState title="Không có món phù hợp" text="Thử đổi từ khóa hoặc bộ lọc." />
      ) : (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr><th>Ảnh</th><th>Món & mô tả</th><th>Danh mục</th><th>Trạng thái</th><th>Giá bán</th><th className="right">Thao tác</th></tr>
            </thead>
            <tbody>
              {dishes.map((d) => (
                <tr key={d.id} className={busy === d.id ? 'row-busy' : ''}>
                  <td>
                    <button type="button" className={`dish-thumb ${d.hasOwnImage ? '' : 'is-illustration'}`} onClick={() => pickImage(d)} title="Bấm để đổi ảnh">
                      <img src={d.image} alt="" /><span className="dish-thumb-edit"><Icon name="edit" size={14} /></span>
                    </button>
                  </td>
                  <td>
                    <strong>{d.name}</strong>
                    <small className="clamp-1">{d.description || '—'}</small>
                  </td>
                  <td>{d.category?.name}</td>
                  <td><Badge tone={DISH_STATUS[d.status].tone}>{DISH_STATUS[d.status].label}</Badge></td>
                  <td><PriceCell dish={d} onSave={savePrice(d)} /></td>
                  <td className="right nowrap">
                    <Button variant="ghost" className="btn-sm" onClick={() => setDescFor(d)}>Mô tả</Button>{' '}
                    <Button variant="ghost" className="btn-sm" onClick={() => setHistoryFor(d)}>Lịch sử giá</Button>{' '}
                    {d.hasOwnImage && (
                      <Button variant="ghost" className="btn-sm" onClick={() => run(() => removeImage(d.id), 'Đã bỏ ảnh riêng, dùng ảnh danh mục.', d.id)}>Bỏ ảnh</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onFile} />

      <DescriptionDialog dish={descFor} onClose={() => setDescFor(null)}
        onSave={(text) => { const d = descFor; setDescFor(null); run(() => updateDish(d.id, { description: text }), 'Đã cập nhật mô tả.'); }} />

      <Modal open={!!historyFor} title={`Lịch sử giá: ${historyFor?.name}`} onClose={() => setHistoryFor(null)}>
        {historyLoading ? <Loading /> : dishHistory.length === 0 ? (
          <p className="muted">Món chưa từng đổi giá. Giá hiện tại: {formatVND(historyFor?.price)}.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Thời gian</th><th>Giá cũ</th><th>Giá mới</th><th>Người đổi</th></tr></thead>
            <tbody>{dishHistory.map((h) => (
              <tr key={h.id}>
                <td>{formatDateTime(h.at)}</td>
                <td>{formatVND(h.oldPrice)}</td>
                <td><strong className={h.newPrice > h.oldPrice ? 'danger-text' : 'ok-text'}>{formatVND(h.newPrice)}</strong></td>
                <td>{h.changedBy}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Modal>
    </div>
  );
}