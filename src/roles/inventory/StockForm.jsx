import { useState } from 'react';
import { Alert, Button, TextField } from '../../components/ui';
import { parseError } from '../../api/client';
import { formatQty } from '../../utils/format';

// Form dùng chung cho Nhập kho / Xuất kho
export default function StockForm({ type, ingredients, onSubmit }) {
  const isImport = type === 'import';
  const defaultExpiry = () => new Date(Date.now() + 3 * 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const [form, setForm] = useState({ ingredientId: '', quantity: '', unitPrice: '', note: '', expiryAt: defaultExpiry(), supplierLotCode: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const selected = ingredients.find((i) => i.id === Number(form.ingredientId));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await onSubmit(form);
      setMsg({ type: 'success', text: `${isImport ? 'Đã nhập' : 'Đã xuất'} ${form.quantity} ${r.unit} ${r.name}. Tồn mới: ${formatQty(r.quantity)} ${r.unit}.` });
      setForm({ ingredientId: form.ingredientId, quantity: '', unitPrice: '', note: '', expiryAt: defaultExpiry(), supplierLotCode: '' });
    } catch (err) {
      setMsg({ type: 'error', text: parseError(err).message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="card stack" onSubmit={submit} noValidate>
      <div className="card-header"><h2>{isImport ? 'Phiếu nhập kho' : 'Phiếu xuất kho'}</h2></div>
      <Alert type={msg.type || 'error'} onClose={() => setMsg({ type: '', text: '' })}>{msg.text}</Alert>
      <label className="field"><span className="field-label">Nguyên liệu</span>
        <select className="select" value={form.ingredientId} onChange={(e) => setForm({ ...form, ingredientId: e.target.value })}>
          <option value="">— Chọn nguyên liệu —</option>
          {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name} (tồn {formatQty(i.quantity)} {i.unit})</option>)}
        </select>
      </label>
      <div className="grid-2">
        <TextField label={`Số lượng${selected ? ` (${selected.unit})` : ''}`} type="number" min={0} step="any" value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          hint={!isImport && selected ? `Tối đa ${formatQty(selected.quantity)} ${selected.unit}` : ''} />
        {isImport && <TextField label={`Giá vốn / 1 ${selected?.unit || 'đơn vị'}`} type="number" min={0} value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} />}
      </div>
      {isImport && (
        <div className="grid-2">
          <TextField label="Hạn sử dụng của lô" type="datetime-local" value={form.expiryAt} onChange={(e) => setForm({ ...form, expiryAt: e.target.value })} />
          <TextField label="Mã lô của NCC (không bắt buộc)" value={form.supplierLotCode} onChange={(e) => setForm({ ...form, supplierLotCode: e.target.value })} />
        </div>
      )}
      {!isImport && <small className="muted"></small>}
      <label className="field"><span className="field-label">{isImport ? 'Ghi chú (nhà cung cấp, số hóa đơn…)' : 'Lý do hủy (bắt buộc)'}</span>
        <textarea className="textarea" rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })}
          placeholder={isImport ? 'Ví dụ: NCC Hải sản Nhật – HĐ 0123' : 'Ví dụ: Hư hỏng, chuyển chi nhánh…'} />
      </label>
      <Button type="submit" loading={loading}>{isImport ? 'Nhập kho' : 'Xuất kho'}</Button>
    </form>
  );
}
