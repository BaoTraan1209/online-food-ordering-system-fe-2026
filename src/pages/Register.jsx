import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Icon from '../components/Icon';
import { Alert, Button, TextField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { parseError } from '../api/client';

const PHONE_RE = /^0[0-9]{9}$/; // giống rule regex trong RegisterRequest

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    password_confirmation: '',
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (!form.name.trim()) er.name = 'Vui lòng nhập họ tên.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Email không hợp lệ.';
    if (!PHONE_RE.test(form.phone)) er.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0.';
    if (form.password.length < 6) er.password = 'Mật khẩu tối thiểu 6 ký tự.';
    if (form.password !== form.password_confirmation) er.password_confirmation = 'Mật khẩu nhập lại không khớp.';
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    if (!validate()) return;

    setLoading(true);
    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (err) {
      const { message: msg, errors: fieldErrors } = parseError(err);
      setErrors(fieldErrors); // 422: email / sđt đã tồn tại...
      setMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h2 className="auth-title">Tạo tài khoản</h2>
      <p className="auth-sub">Đăng ký để bắt đầu đặt món tại SushiZen</p>

      <form onSubmit={onSubmit} noValidate className="auth-form">
        <Alert onClose={() => setMessage('')}>{message}</Alert>

        <TextField label="Họ và tên" icon="user" name="name" placeholder="Nguyễn Văn A"
          autoComplete="name" value={form.name} onChange={onChange} error={errors.name} />

        <div className="grid-2">
          <TextField label="Email" icon="mail" type="email" name="email" placeholder="ban@email.com"
            autoComplete="email" value={form.email} onChange={onChange} error={errors.email} />
          <TextField label="Số điện thoại" icon="phone" name="phone" placeholder="0901234567"
            inputMode="numeric" maxLength={10} autoComplete="tel" value={form.phone}
            onChange={onChange} error={errors.phone} />
        </div>

        <div className="grid-2">
          <TextField label="Mật khẩu" icon="lock" type="password" name="password" placeholder="Tối thiểu 6 ký tự"
            autoComplete="new-password" value={form.password} onChange={onChange} error={errors.password} />
          <TextField label="Nhập lại mật khẩu" icon="lock" type="password" name="password_confirmation"
            placeholder="••••••••" autoComplete="new-password" value={form.password_confirmation}
            onChange={onChange} error={errors.password_confirmation} />
        </div>

        <Button type="submit" loading={loading} className="btn-block">
          Đăng ký <Icon name="arrowRight" size={17} />
        </Button>
      </form>

      <p className="auth-switch">
        Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
      </p>
    </AuthLayout>
  );
}
