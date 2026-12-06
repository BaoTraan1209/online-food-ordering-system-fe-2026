import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import ImagePicker from '../../components/ImagePicker';
import { Alert, Badge, Button, Modal, TextField, useToast } from '../../components/ui';
import { createCategory, deleteCategory, listCategories, updateCategory } from '../../services/catalog';
import { parseError } from '../../api/client';
import { useAction, useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';

function CategoryForm({ open, category, onClose, onSaved, onError }) {
  const [form, setForm] = useState({ name: '', slug: '' });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(category ? { name: category.name, slug: category.slug } : { name: '', slug: '' });
    setFile(null);
    setError('');
  }, [open, category]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Vui lòng nhập tên danh mục.');
    setLoading(true);
    try {
      const image = file || undefined; // gửi thẳng File lên BE
      const payload = { name: form.name.trim(), ...(image && { image }) };
      if (category) await updateCategory(category.id, payload);
      else await createCategory({ ...payload, slug: form.slug });
      onSaved(category ? 'Đã cập nhật danh mục.' : 'Đã thêm danh mục.');
    } catch (err) {
      setError(parseError(err).message);
      onError(); // vd: tạo danh mục được nhưng upload ảnh lỗi → vẫn tải lại để thấy danh mục mới
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} title={category ? `Sửa danh mục: ${category.name}` : 'Thêm danh mục'} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Hủy</Button><Button type="submit" form="cat-form" loading={loading}>Lưu</Button></>}>
      <form id="cat-form" className="stack" onSubmit={submit} noValidate>
        <Alert onClose={() => setError('')}>{error}</Alert>

        <TextField label="Tên danh mục" placeholder="Ví dụ: Tempura" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />

        <TextField label="Mã (slug)" value={form.slug} disabled={!!category} placeholder="Để trống sẽ tự tạo"
          onChange={(e) => setForm({ ...form, slug: e.target.value })} hint={category ? 'Không đổi để link cũ không bị hỏng' : 'Dùng trên URL: /menu?category=…'} />

        <ImagePicker label="Ảnh danh mục" round currentUrl={category?.image} file={file} onChange={setFile} />
      </form>
    </Modal>
  );
}

// MANAGER – 2. Quản lý danh mục: thêm, sửa, xóa hoặc ẩn
export default function Categories() {
  const [toast, showToast] = useToast();
  const [, run] = useAction(showToast);
  const [editing, setEditing] = useState(undefined);
  const { data: items, loading, reload } = useData(() => listCategories({ includeHidden: true }), [], { initial: [] });

  // Thao tác xong → tải lại danh sách NGAY (không đợi 15 giây tự cập nhật)
  const act = (fn, msg) => run(async () => { await fn(); await reload(true); }, msg);

  const remove = (c) => {
    if (!window.confirm(`Xóa danh mục "${c.name}"?`)) return;
    act(() => deleteCategory(c.id), `Đã xóa ${c.name}.`);
  };

  return (
    <div className="page">
      {toast}

      <PageHeader title="Quản lý danh mục"
        actions={<Button onClick={() => setEditing(null)}><Icon name="plus" size={17} /> Thêm danh mục</Button>} />

      {loading ? <Loading /> : (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr>
                <th>Danh mục</th>
                <th>Mã</th>
                <th>Số món</th>
                <th>Hiển thị</th>
                <th className="right">Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {items.map((c) => (
                <tr key={c.id} className={c.hidden ? 'row-muted' : ''}>
                  <td>
                    <div className="dish-cell">
                      <span className="dish-thumb round is-illustration">
                        {c.image ? <img src={c.image} alt="" /> : <Icon name="grid" />}
                      </span>
                      <strong>{c.name}</strong>
                    </div>
                  </td>

                  <td><code>{c.slug}</code></td>

                  <td>{c.dishesCount}</td>

                  <td>
                    {c.hidden
                      ? <Badge tone="muted">Đang ẩn</Badge>
                      : <Badge tone="success">Đang hiện</Badge>}
                  </td>

                  <td className="right nowrap">
                    <Button variant="ghost" className="btn-sm" onClick={() => act(() => updateCategory(c.id, { hidden: !c.hidden }), c.hidden ? `Đã hiện ${c.name}.` : `Đã ẩn ${c.name}.`)}>
                      {c.hidden ? 'Hiện' : 'Ẩn'}
                    </Button>{' '}

                    <Button variant="ghost" className="btn-sm" onClick={() => setEditing(c)}>
                      Sửa
                    </Button>{' '}

                    <Button variant="danger-ghost" className="btn-sm" onClick={() => remove(c)}>
                      <Icon name="trash" size={15} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CategoryForm open={editing !== undefined} category={editing} onClose={() => setEditing(undefined)} onError={() => reload(true)}
        onSaved={async (msg) => { setEditing(undefined); await reload(true); showToast(msg); }} />
    </div>
  );
}