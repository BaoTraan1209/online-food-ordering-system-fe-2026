import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Icon from '../components/Icon';
import { Alert, Button, TextField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { parseError } from '../api/client';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '', remember: false });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (!form.email.trim()) er.email = 'Vui lòng nhập email.';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Email không hợp lệ.';
    if (!form.password) er.password = 'Vui lòng nhập mật khẩu.';
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setInfo('');
    if (!validate()) return;

    setLoading(true);
    try {
      await login(form);
      const to = location.state?.from?.pathname || '/';
      navigate(to, { replace: true });
    } catch (err) {
      const { message: msg, errors: fieldErrors } = parseError(err);
      setErrors(fieldErrors);
      setMessage(msg); // 401: sai email/mật khẩu, 403: tài khoản bị khóa
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h2 className="auth-title">Chào mừng trở lại!</h2>
      <p className="auth-sub">Đăng nhập vào tài khoản SushiZen của bạn</p>

      <form onSubmit={onSubmit} noValidate className="auth-form">
        <Alert onClose={() => setMessage('')}>{message}</Alert>
        <Alert type="info" onClose={() => setInfo('')}>{info}</Alert>

        <TextField
          label="Email"
          icon="mail"
          type="email"
          name="email"
          placeholder="ban@email.com"
          autoComplete="email"
          autoFocus
          value={form.email}
          onChange={onChange}
          error={errors.email}
        />

        <TextField
          label="Mật khẩu"
          icon="lock"
          type="password"
          name="password"
          placeholder="••••••••"
          autoComplete="current-password"
          value={form.password}
          onChange={onChange}
          error={errors.password}
        />

        <div className="auth-row">
          <label className="checkbox">
            <input type="checkbox" name="remember" checked={form.remember} onChange={onChange} />
            <span>Ghi nhớ đăng nhập</span>
          </label>
          <button
            type="button"
            className="link"
            onClick={() => setInfo('Vui lòng liên hệ quản trị viên để được cấp lại mật khẩu.')}
          >
            Quên mật khẩu?
          </button>
        </div>

        <Button type="submit" loading={loading} className="btn-block">
          Đăng nhập <Icon name="arrowRight" size={17} />
        </Button>
      </form>

      <p className="auth-switch">
        Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
      </p>
    </AuthLayout>
  );
}
