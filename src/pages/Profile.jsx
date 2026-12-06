import { useState } from 'react';
import { Alert, Badge, Button, TextField, useToast } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { parseError } from '../api/client';
import { ROLE_LABELS, STATUS_LABELS } from '../constants/roles';

function ProfileForm() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, showToast] = useToast();

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    const er = {};
    if (!form.name.trim()) er.name = 'Vui lòng nhập họ tên.';
    if (!/^0[0-9]{9}$/.test(form.phone)) er.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0.';
    setErrors(er);
    if (Object.keys(er).length) return;

    setLoading(true);
    try {
      await updateProfile(form);
      showToast('Đã cập nhật thông tin.');
    } catch (err) {
      const p = parseError(err);
      setErrors(p.errors);
      setMessage(p.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      {toast}
      <div className="card-header">
        <h2>Thông tin cá nhân</h2>
      </div>
      <Alert onClose={() => setMessage('')}>{message}</Alert>
      <TextField label="Email" icon="mail" value={user.email} disabled hint="Email không thể thay đổi." />
      <TextField label="Họ và tên" icon="user" name="name" value={form.name} onChange={onChange} error={errors.name} />
      <TextField label="Số điện thoại" icon="phone" name="phone" maxLength={10} inputMode="numeric"
        value={form.phone} onChange={onChange} error={errors.phone} />
      <div className="card-actions">
        <Button type="submit" loading={loading}>Lưu thay đổi</Button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const { changePassword } = useAuth();
  const empty = { current_password: '', password: '', password_confirmation: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, showToast] = useToast();

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    const er = {};
    if (!form.current_password) er.current_password = 'Vui lòng nhập mật khẩu hiện tại.';
    if (form.password.length < 6) er.password = 'Mật khẩu mới tối thiểu 6 ký tự.';
    else if (form.password === form.current_password) er.password = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
    if (form.password !== form.password_confirmation) er.password_confirmation = 'Mật khẩu nhập lại không khớp.';
    setErrors(er);
    if (Object.keys(er).length) return;

    setLoading(true);
    try {
      await changePassword(form);
      setForm(empty);
      showToast('Đổi mật khẩu thành công.');
    } catch (err) {
      const p = parseError(err);
      setErrors(p.errors);
      setMessage(p.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      {toast}
      <div className="card-header">
        <h2>Đổi mật khẩu</h2>
      </div>
      <Alert onClose={() => setMessage('')}>{message}</Alert>
      <TextField label="Mật khẩu hiện tại" icon="lock" type="password" name="current_password"
        autoComplete="current-password" value={form.current_password} onChange={onChange} error={errors.current_password} />
      <TextField label="Mật khẩu mới" icon="key" type="password" name="password" autoComplete="new-password"
        value={form.password} onChange={onChange} error={errors.password} />
      <TextField label="Nhập lại mật khẩu mới" icon="key" type="password" name="password_confirmation"
        autoComplete="new-password" value={form.password_confirmation} onChange={onChange}
        error={errors.password_confirmation} />
      <div className="card-actions">
        <Button type="submit" loading={loading}>Cập nhật mật khẩu</Button>
      </div>
    </form>
  );
}

export default function Profile() {
  const { user } = useAuth();
  return (
    <div className="page">
      <div className="page-header">
        <div className="profile-head">
          <span className="avatar avatar-lg">{user.name?.[0]?.toUpperCase()}</span>
          <div>
            <h1>{user.name}</h1>
            <div className="badges">
              <Badge tone="brand">{ROLE_LABELS[user.role]}</Badge>
              <Badge tone={user.status === 'active' ? 'success' : 'danger'}>{STATUS_LABELS[user.status]}</Badge>
            </div>
          </div>
        </div>
      </div>
      <div className="grid-2 grid-top">
        <ProfileForm />
        <PasswordForm />
      </div>
    </div>
  );
}
