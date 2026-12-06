import { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { Alert, Badge, Button, Modal, TextField, useToast } from '../../components/ui';
import { rolesApi, usersApi } from '../../api/users';
import { parseError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, STATUS_LABELS } from '../../constants/roles';

const EMPTY_FORM = { name: '', email: '', phone: '', password: '', role: 'kitchen' };

function CreateUserModal({ open, roles, onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
      setErrors({});
      setMessage('');
    }
  }, [open]);

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'Vui lòng nhập họ tên.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Email không hợp lệ.';
    if (!/^0[0-9]{9}$/.test(form.phone)) er.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0.';
    if (form.password.length < 6) er.password = 'Mật khẩu tối thiểu 6 ký tự.';
    setErrors(er);
    if (Object.keys(er).length) return;

    setLoading(true);
    try {
      const user = await usersApi.create(form);
      onCreated(user);
    } catch (err) {
      const p = parseError(err);
      setErrors(p.errors);
      setMessage(p.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Tạo tài khoản nhân viên"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" type="button" onClick={onClose}>Hủy</Button>
          <Button type="submit" form="create-user-form" loading={loading}>Tạo tài khoản</Button>
        </>
      }
    >
      <form id="create-user-form" onSubmit={onSubmit} noValidate className="stack">
        <Alert onClose={() => setMessage('')}>{message}</Alert>
        <TextField label="Họ và tên" icon="user" name="name" value={form.name} onChange={onChange} error={errors.name} />
        <div className="grid-2">
          <TextField label="Email" icon="mail" type="email" name="email" value={form.email} onChange={onChange} error={errors.email} />
          <TextField label="Số điện thoại" icon="phone" name="phone" maxLength={10} inputMode="numeric"
            value={form.phone} onChange={onChange} error={errors.phone} />
        </div>
        <div className="grid-2">
          <TextField label="Mật khẩu" icon="lock" type="password" name="password" autoComplete="new-password"
            value={form.password} onChange={onChange} error={errors.password} />
          <label className="field">
            <span className="field-label">Vai trò</span>
            <select className="select" name="role" value={form.role} onChange={onChange}>
              {roles.map((r) => (
                <option key={r.code} value={r.code}>{r.name}</option>
              ))}
            </select>
            {errors.role && <span className="field-error">{errors.role}</span>}
          </label>
        </div>
      </form>
    </Modal>
  );
}

// ADMIN – 2. Quản lý tài khoản: xem, tạo tài khoản nhân viên, khóa/mở khóa (auth-service thật)
export default function Accounts() {
  const { user: me } = useAuth();
  const [toast, showToast] = useToast();

  const [roles, setRoles] = useState([]);
  const [filters, setFilters] = useState({ search: '', role: '', status: '', page: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    rolesApi.list().then(setRoles).catch(() => {});
  }, []);

  // Debounce ô tìm kiếm 400ms
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.search === searchInput ? f : { ...f, search: searchInput, page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
      const res = await usersApi.list(params);
      setResult({ data: res.data, meta: res.meta });
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const replaceRow = (updated) =>
    setResult((r) => ({ ...r, data: r.data.map((u) => (u.id === updated.id ? updated : u)) }));

  const changeRole = async (u, role) => {
    setBusyId(u.id);
    try {
      replaceRow(await usersApi.updateRole(u.id, role));
      showToast(`Đã đổi vai trò của ${u.name} thành ${ROLE_LABELS[role]}.`);
    } catch (err) {
      showToast(parseError(err).message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const toggleStatus = async (u) => {
    const next = u.status === 'active' ? 'locked' : 'active';
    if (next === 'locked' && !window.confirm(`Khóa tài khoản ${u.name}? Người này sẽ bị đăng xuất ngay.`)) return;
    setBusyId(u.id);
    try {
      replaceRow(await usersApi.updateStatus(u.id, next));
      showToast(next === 'locked' ? `Đã khóa ${u.name}.` : `Đã mở khóa ${u.name}.`);
    } catch (err) {
      showToast(parseError(err).message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const setFilter = (name, value) => setFilters((f) => ({ ...f, [name]: value, page: 1 }));
  const meta = result.meta;
  const roleOptions = roles.length ? roles : Object.entries(ROLE_LABELS).map(([code, name]) => ({ code, name }));

  return (
    <div className="page">
      {toast}
      <div className="page-header">
        <div>
          <h1>Quản lý tài khoản</h1>
          <p className="muted">{meta ? `${meta.total} tài khoản` : '—'}</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Icon name="plus" size={17} /> Tạo nhân viên
        </Button>
      </div>

      <div className="toolbar">
        <div className="search">
          <Icon name="search" size={17} />
          <input
            placeholder="Tìm theo tên, email, số điện thoại…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <select className="select" value={filters.role} onChange={(e) => setFilter('role', e.target.value)}>
          <option value="">Tất cả vai trò</option>
          {roleOptions.map((r) => (
            <option key={r.code} value={r.code}>{r.name}</option>
          ))}
        </select>
        <select className="select" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value="active">Hoạt động</option>
          <option value="locked">Đã khóa</option>
        </select>
      </div>

      <Alert onClose={() => setError('')}>{error}</Alert>

      <div className="card table-card">
        <table className="table">
          <thead>
            <tr>
              <th>Người dùng</th>
              <th>Số điện thoại</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th className="right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="table-empty"><span className="spinner" /></td>
              </tr>
            )}
            {!loading && result.data.length === 0 && (
              <tr>
                <td colSpan={5} className="table-empty">Không có người dùng nào.</td>
              </tr>
            )}
            {!loading &&
              result.data.map((u) => {
                const isMe = u.id === me.id;
                const busy = busyId === u.id;
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="user-cell">
                        <span className="avatar">{u.name?.[0]?.toUpperCase()}</span>
                        <div>
                          <strong>{u.name} {isMe && <Badge tone="muted">Bạn</Badge>}</strong>
                          <small>{u.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{u.phone}</td>
                    <td>
                      <select
                        className="select select-sm"
                        value={u.role}
                        disabled={isMe || busy}
                        title={isMe ? 'Không thể tự đổi quyền của chính mình' : ''}
                        onChange={(e) => changeRole(u, e.target.value)}
                      >
                        {roleOptions.map((r) => (
                          <option key={r.code} value={r.code}>{r.name}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <Badge tone={u.status === 'active' ? 'success' : 'danger'}>{STATUS_LABELS[u.status]}</Badge>
                    </td>
                    <td className="right">
                      <Button
                        variant={u.status === 'active' ? 'danger-ghost' : 'ghost'}
                        className="btn-sm"
                        disabled={isMe}
                        loading={busy}
                        onClick={() => toggleStatus(u)}
                      >
                        <Icon name={u.status === 'active' ? 'lock' : 'key'} size={15} />
                        {u.status === 'active' ? 'Khóa' : 'Mở khóa'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {meta && meta.last_page > 1 && (
        <div className="pagination">
          <span className="muted">
            {meta.from}–{meta.to} / {meta.total}
          </span>
          <button
            className="icon-btn"
            disabled={meta.current_page <= 1}
            onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
            aria-label="Trang trước"
          >
            <Icon name="chevronLeft" />
          </button>
          <span>Trang {meta.current_page} / {meta.last_page}</span>
          <button
            className="icon-btn"
            disabled={meta.current_page >= meta.last_page}
            onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
            aria-label="Trang sau"
          >
            <Icon name="chevronRight" />
          </button>
        </div>
      )}

      <CreateUserModal
        open={showCreate}
        roles={roleOptions}
        onClose={() => setShowCreate(false)}
        onCreated={(u) => {
          setShowCreate(false);
          showToast(`Đã tạo tài khoản ${u.name}.`);
          load();
        }}
      />
    </div>
  );
}
