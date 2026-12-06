import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { Alert, Badge, Button, Modal, TextField, useToast } from '../../components/ui';
import { createRestaurant, deleteRestaurant, listRestaurants, RESTAURANT_STATUS, updateRestaurant } from '../../services/catalog';
import { parseError } from '../../api/client';
import { useAction, useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';

const EMPTY = { name: '', address: '', phone: '', openTime: '10:00', closeTime: '22:00', status: 'open', description: '' };

function RestaurantForm({ open, restaurant, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (open) {
      setForm(restaurant ? { ...EMPTY, ...restaurant } : EMPTY);
      setError('');
    }
  }, [open, restaurant]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.address.trim()) return setError('Vui lòng nhập tên và địa chỉ.');
    if (form.phone && !/^0[0-9]{9,10}$/.test(form.phone)) return setError('Số điện thoại gồm 10–11 số, bắt đầu bằng 0.');
    if (form.openTime >= form.closeTime) return setError('Giờ đóng cửa phải sau giờ mở cửa.');
    setLoading(true);
    try {
      const { name, address, phone, openTime, closeTime, status, description } = form;
      const payload = { name: name.trim(), address: address.trim(), phone, openTime, closeTime, status, description };
      if (restaurant) await updateRestaurant(restaurant.id, payload);
      else await createRestaurant(payload);
      onSaved(restaurant ? 'Đã cập nhật nhà hàng.' : 'Đã thêm nhà hàng.');
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} title={restaurant ? `Sửa: ${restaurant.name}` : 'Thêm nhà hàng'} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Hủy</Button><Button type="submit" form="rs-form" loading={loading}>Lưu</Button></>}>
      <form id="rs-form" className="stack" onSubmit={submit} noValidate>
        <Alert onClose={() => setError('')}>{error}</Alert>
        <TextField label="Tên nhà hàng" icon="store" value={form.name} onChange={(e) => set('name', e.target.value)} />
        <TextField label="Địa chỉ" icon="mapPin" value={form.address} onChange={(e) => set('address', e.target.value)} />
        <div className="grid-2">
          <TextField label="Số điện thoại" icon="phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          <label className="field"><span className="field-label">Trạng thái</span>
            <select className="select" value={form.status} onChange={(e) => set('status', e.target.value)}>
              {Object.entries(RESTAURANT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
        </div>
        <div className="grid-2">
          <TextField label="Giờ mở cửa" type="time" value={form.openTime} onChange={(e) => set('openTime', e.target.value)} />
          <TextField label="Giờ đóng cửa" type="time" value={form.closeTime} onChange={(e) => set('closeTime', e.target.value)} />
        </div>
        <label className="field"><span className="field-label">Mô tả</span>
          <textarea className="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </label>
      </form>
    </Modal>
  );
}

// ADMIN – 4. Quản lý nhà hàng: thông tin, trạng thái, giờ hoạt động
export default function Restaurants() {
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const [editing, setEditing] = useState(undefined);
  const { data: items, loading } = useData(listRestaurants, [], { initial: [] });

  return (
    <div className="page">
      {toast}
      <PageHeader title="Quản lý nhà hàng" subtitle="Nhà hàng “Tạm đóng cửa” sẽ không nhận đơn mới."
        actions={<Button onClick={() => setEditing(null)}><Icon name="plus" size={17} /> Thêm nhà hàng</Button>} />
      {loading ? <Loading /> : (
        <div className="restaurant-grid">
          {items.map((r) => (
            <article key={r.id} className="card restaurant-card">
              <div className="restaurant-head">
                <h3>{r.name}</h3>
                <Badge tone={RESTAURANT_STATUS[r.status].tone}>{RESTAURANT_STATUS[r.status].label}</Badge>
              </div>
              <ul className="info-list">
                <li><Icon name="mapPin" size={15} /> <span>{r.address}</span></li>
                {r.phone && <li><Icon name="phone" size={15} /> <span>{r.phone}</span></li>}
                <li><Icon name="clock" size={15} /> <span>{r.openTime} – {r.closeTime}</span></li>
                <li><Icon name="menu" size={15} /> <span>{r.dishesCount} món</span></li>
              </ul>
              <div className="card-actions">
                <Button variant="ghost" className="btn-sm" loading={busy === r.id}
                  onClick={() => run(() => updateRestaurant(r.id, { status: r.status === 'open' ? 'closed' : 'open' }), r.status === 'open' ? 'Đã tạm đóng cửa.' : 'Đã mở cửa lại.', r.id)}>
                  {r.status === 'open' ? 'Tạm đóng cửa' : 'Mở cửa'}
                </Button>
                <Button variant="ghost" className="btn-sm" onClick={() => setEditing(r)}>Sửa</Button>
                <Button variant="danger-ghost" className="btn-sm" onClick={() => window.confirm(`Xóa ${r.name}?`) && run(() => deleteRestaurant(r.id), 'Đã xóa nhà hàng.')}>
                  <Icon name="trash" size={15} />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <RestaurantForm open={editing !== undefined} restaurant={editing} onClose={() => setEditing(undefined)}
        onSaved={(msg) => { setEditing(undefined); showToast(msg); }} />
    </div>
  );
}
