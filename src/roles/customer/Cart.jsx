import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import { Alert, Button } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { checkCart, createOrder, ghnDistricts, ghnFee, ghnProvinces, ghnWards, PROBLEM } from '../../services/orders';
import { parseError } from '../../api/client';
import { useData } from '../../shared/hooks';
import { EmptyState, PageHeader } from '../../shared/components';
import { formatVND } from '../../utils/format';

// KHÁCH HÀNG – Giỏ hàng & đặt món
export default function Cart() {
  const { user } = useAuth();
  const { items, subtotal, closed, setQty, remove, clear, acceptPrice } = useCart();
  const [recipient, setRecipient] = useState({ name: user.name || '', phone: user.phone || '' });
  const [street, setStreet] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ===== Địa chỉ theo danh mục của GHN: tỉnh → quận → phường (delivery-service, có cache) =====
  const [province, setProvince] = useState(null);
  const [district, setDistrict] = useState(null);
  const [ward, setWard] = useState(null);
  const { data: provinces } = useData(ghnProvinces, [], { live: false, initial: [] });
  const { data: districts } = useData(() => (province ? ghnDistricts(province.id) : Promise.resolve([])), [province?.id], { live: false, initial: [] });
  const { data: wards } = useData(() => (district ? ghnWards(district.id) : Promise.resolve([])), [district?.id], { live: false, initial: [] });

  // ===== Phí ship GHN: tính lại khi đổi phường hoặc số suất =====
  const portions = items.reduce((s, i) => s + i.qty, 0);
  const [fee, setFee] = useState({ value: null, loading: false, error: '' });
  useEffect(() => {
    if (!district || !ward || portions === 0) return setFee({ value: null, loading: false, error: '' });
    let alive = true;
    setFee((f) => ({ ...f, loading: true, error: '' }));
    ghnFee({ districtId: district.id, wardCode: ward.code, portions })
      .then((v) => alive && setFee({ value: v, loading: false, error: '' }))
      .catch((err) => alive && setFee({ value: null, loading: false, error: parseError(err).message }));
    return () => { alive = false; };
  }, [district, ward, portions]);

  // Kiểm tra giỏ với dữ liệu hiện tại – tự chạy lại khi quản lý đổi giá / trạng thái
  const lines = items.map((i) => ({ dishId: i.dishId, qty: i.qty, expectedPrice: i.price }));
  const { data: problems, reload } = useData(() => checkCart(lines), [JSON.stringify(lines)], { initial: [] });
  const problemOf = (dishId) => problems.find((p) => p.dishId === dishId);

  const placeOrder = async () => {
    setError('');
    if (closed) return setError('Nhà hàng đang tạm đóng cửa, vui lòng quay lại sau.');
    if (!recipient.name.trim()) return setError('Vui lòng nhập tên người nhận.');
    if (!/^0\d{9}$/.test(recipient.phone)) return setError('Số điện thoại phải gồm 10 số, bắt đầu bằng 0.');
    if (!province || !district || !ward) return setError('Vui lòng chọn Tỉnh / Quận / Phường.');
    if (!street.trim()) return setError('Vui lòng nhập số nhà, tên đường.');
    if (fee.value === null) return setError(fee.error || 'Chưa tính được phí giao hàng cho địa chỉ này.');
    setSubmitting(true);
    try {
      const { paymentUrl } = await createOrder({
        items: lines,
        street,
        province,
        district,
        ward,
        recipientName: recipient.name,
        recipientPhone: recipient.phone,
        note,
      });
      clear();
      window.location.href = paymentUrl; // sang trang thanh toán VNPAY (sandbox)
    } catch (err) {
      // Ví dụ 409: người khác vừa đặt suất cuối cùng ngay trước bạn
      setError(parseError(err).message);
      reload();
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <EmptyState icon="cart" title="Giỏ hàng trống" text="Chọn vài món ngon trong thực đơn nhé!"
        action={<Link to="/menu" className="btn btn-primary">Xem thực đơn</Link>} />
    );
  }

  const total = subtotal + (fee.value || 0);
  const pick = (list, key, value) => list.find((x) => String(x[key]) === String(value)) || null;

  return (
    <div className="cart-page">
      <PageHeader title="Giỏ hàng" actions={<button className="link" onClick={clear}>Xóa tất cả</button>} />

      <div className="cart-layout">
        <div className="card cart-list">
          {items.map((i) => {
            const p = problemOf(i.dishId);
            return (
              <div key={i.dishId} className={`cart-row ${p ? 'has-problem' : ''}`}>
                <div className="cart-item">
                  <img src={i.image} alt="" className={i.hasOwnImage ? '' : 'is-illustration'} />
                  <div className="cart-item-info">
                    <strong>{i.name}</strong>
                    <span className="muted">{formatVND(i.price)}</span>
                  </div>
                  <div className="qty">
                    <button onClick={() => setQty(i.dishId, i.qty - 1)} aria-label="Giảm"><Icon name="minus" size={15} /></button>
                    <span>{i.qty}</span>
                    <button onClick={() => setQty(i.dishId, i.qty + 1)} aria-label="Tăng"><Icon name="plus" size={15} /></button>
                  </div>
                  <strong className="cart-line-total">{formatVND(i.price * i.qty)}</strong>
                  <button className="icon-btn" onClick={() => remove(i.dishId)} aria-label="Xóa món"><Icon name="trash" size={17} /></button>
                </div>

                {p && (
                  <div className="cart-problem">
                    <Icon name="alert" size={16} />
                    <span>
                      <strong>“{p.name}”</strong> – {PROBLEM[p.type]}
                      {p.type === 'price_changed' && <> : {formatVND(p.oldPrice)} → <strong>{formatVND(p.newPrice)}</strong></>}
                      {p.type === 'out_of_stock' && <> : chỉ còn {p.available} suất</>}
                    </span>
                    {p.type === 'price_changed' && <button className="btn btn-sm btn-primary" onClick={() => acceptPrice(i.dishId, p.newPrice)}>Đồng ý giá mới</button>}
                    {p.type === 'out_of_stock' && p.available > 0 && <button className="btn btn-sm btn-ghost" onClick={() => setQty(i.dishId, p.available)}>Giảm còn {p.available}</button>}
                    {p.type !== 'price_changed' && <button className="btn btn-sm btn-ghost" onClick={() => remove(i.dishId)}>Xóa khỏi giỏ</button>}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <aside className="card cart-summary">
          <h2>Thông tin đơn hàng</h2>
          <Alert onClose={() => setError('')}>{error}</Alert>

          <div className="grid-2">
            <label className="field"><span className="field-label">Người nhận</span>
              <input className="input" value={recipient.name} onChange={(e) => setRecipient({ ...recipient, name: e.target.value })} />
            </label>
            <label className="field"><span className="field-label">Số điện thoại</span>
              <input className="input" inputMode="numeric" placeholder="0901234567" value={recipient.phone} onChange={(e) => setRecipient({ ...recipient, phone: e.target.value })} />
            </label>
          </div>
          <label className="field"><span className="field-label">Tỉnh / Thành phố</span>
            <select className="select" value={province?.id || ''} onChange={(e) => { setProvince(pick(provinces, 'id', e.target.value)); setDistrict(null); setWard(null); }}>
              <option value="">— Chọn tỉnh / thành —</option>
              {provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <div className="grid-2">
            <label className="field"><span className="field-label">Quận / Huyện</span>
              <select className="select" value={district?.id || ''} disabled={!province} onChange={(e) => { setDistrict(pick(districts, 'id', e.target.value)); setWard(null); }}>
                <option value="">— Chọn quận —</option>
                {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
            <label className="field"><span className="field-label">Phường / Xã</span>
              <select className="select" value={ward?.code || ''} disabled={!district} onChange={(e) => setWard(pick(wards, 'code', e.target.value))}>
                <option value="">— Chọn phường —</option>
                {wards.map((w) => <option key={w.code} value={w.code}>{w.name}</option>)}
              </select>
            </label>
          </div>
          <label className="field">
            <span className="field-label">Số nhà, tên đường</span>
            <input className="input" placeholder="Ví dụ: 240 Lê Văn Lương" value={street} onChange={(e) => setStreet(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Ghi chú cho nhà hàng (không bắt buộc)</span>
            <textarea className="textarea" rows={2} placeholder="Ví dụ: ít wasabi, không hành…" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>

          <div className="field">
            <span className="field-label">Thanh toán</span>
            <div className="pay-options">
              <label className="pay-option active"><Icon name="shield" size={18} /> VNPay (ATM / thẻ / QR) – thanh toán trước khi nhà hàng nấu</label>
            </div>
          </div>

          <dl className="summary-lines">
            <div><dt>Tạm tính</dt><dd>{formatVND(subtotal)}</dd></div>
            <div><dt>Phí giao hàng (GHN)</dt><dd>{fee.loading ? 'Đang tính…' : fee.value === null ? '—' : formatVND(fee.value)}</dd></div>
            <div className="summary-total"><dt>Tổng cộng</dt><dd>{formatVND(total)}</dd></div>
          </dl>

          {fee.error && <p className="field-error">Phí giao hàng: {fee.error}</p>}
          {closed && <p className="field-error">Nhà hàng đang tạm đóng cửa – chưa thể đặt hàng.</p>}
          {problems.length > 0 && (
            <div className="field-error">
              Vui lòng xử lý {problems.length} món trước khi đặt hàng:
              <ul className="problem-names">
                {problems.map((p) => <li key={p.dishId}><strong>{p.name}</strong> – {PROBLEM[p.type]}</li>)}
              </ul>
            </div>
          )}
          <Button className="btn-block" onClick={placeOrder} loading={submitting} disabled={closed || problems.length > 0}>
            Đặt hàng & thanh toán VNPay <Icon name="arrowRight" size={17} />
          </Button>
          <small className="muted center">Giá được chốt và suất món được giữ ngay khi đặt. Chưa thanh toán trong 15 phút, đơn tự hủy.</small>
        </aside>
      </div>
    </div>
  );
}