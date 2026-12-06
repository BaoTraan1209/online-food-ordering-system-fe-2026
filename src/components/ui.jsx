import { useEffect, useState } from 'react';
import Icon from './Icon';

// Ô input có icon bên trái + nút ẩn/hiện mật khẩu + hiển thị lỗi validate
export function TextField({ label, icon, error, type = 'text', hint, ...props }) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';

  return (
    <label className="field">
      {label && <span className="field-label">{label}</span>}
      <span className={`field-control ${error ? 'has-error' : ''}`}>
        {icon && <Icon name={icon} size={17} className="field-icon" />}
        <input type={isPassword && show ? 'text' : type} {...props} />
        {isPassword && (
          <button
            type="button"
            className="field-toggle"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          >
            <Icon name={show ? 'eyeOff' : 'eye'} size={17} />
          </button>
        )}
      </span>
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Button({ loading, children, variant = 'primary', className = '', ...props }) {
  return (
    <button className={`btn btn-${variant} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <span className="spinner" />}
      {children}
    </button>
  );
}

export function Alert({ type = 'error', children, onClose }) {
  if (!children) return null;
  return (
    <div className={`alert alert-${type}`} role="alert">
      <Icon name={type === 'success' ? 'check' : 'alert'} size={18} />
      <span>{children}</span>
      {onClose && (
        <button type="button" className="alert-close" onClick={onClose} aria-label="Đóng">
          <Icon name="x" size={15} />
        </button>
      )}
    </div>
  );
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Modal({ open, title, onClose, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">
            <Icon name="x" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// Toast đơn giản: const [toast, showToast] = useToast();
export function useToast() {
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);
  const node = toast ? (
    <div className={`toast toast-${toast.type}`}>
      <Icon name={toast.type === 'success' ? 'check' : 'alert'} size={18} />
      {toast.message}
    </div>
  ) : null;
  return [node, (message, type = 'success') => setToast({ message, type })];
}
