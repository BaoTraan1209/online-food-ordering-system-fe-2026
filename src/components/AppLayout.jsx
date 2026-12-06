import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon';
import Brand from './Brand';
import PendingApiBanner from './PendingApiBanner';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { NAV, ROLE_LABELS } from '../constants/roles';
import { useData } from '../shared/hooks';
import { navBadges } from '../services/badges';

// Bố cục chung cho mọi role: menu tối bên trái (nội dung theo role) + nội dung nền kem
export default function AppLayout() {
  const { user, logout } = useAuth();
  const { count, closed, restaurant } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const { data: badges } = useData(() => navBadges(user.role), [user.role], { initial: {} });

  const isCustomer = user.role === 'customer';
  const items = NAV[user.role] || [];
  const badgeValue = (key) => (key === 'cart' ? count : badges?.[key]);

  useEffect(() => setOpen(false), [location.pathname]);

  const onLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar theme-dark ${open ? 'open' : ''}`}>
        <Link to="/" className="sidebar-brand">
          <Brand small />
        </Link>

        <span className="sidebar-role">{ROLE_LABELS[user.role]}</span>

        <nav className="side-nav">
          {items.map((item) => {
            const n = item.badge ? badgeValue(item.badge) : 0;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `side-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
                {n > 0 && <span className="side-count">{n}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-user">
          <span className="avatar">
            {user.name?.[0]?.toUpperCase()}
          </span>

          <div className="sidebar-user-info">
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>

          <button
            className="icon-btn"
            onClick={onLogout}
            title="Đăng xuất"
            aria-label="Đăng xuất"
          >
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>

      {open && (
        <div
          className="sidebar-backdrop"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="app-main">
        <header className="topbar">
          <button
            className="icon-btn menu-toggle"
            onClick={() => setOpen(true)}
            aria-label="Mở menu"
          >
            <Icon name="burger" size={22} />
          </button>

          <span className="topbar-spacer" />

          {/* Giờ mở cửa – lấy từ restaurants.opening_hours (admin sửa ở "Quản lý nhà hàng") */}
          {isCustomer && restaurant?.openingHours && (
            <span
              className={`opening-hours ${closed ? 'is-closed' : ''}`}
              title="Giờ mở cửa"
            >
              <Icon name="clock" size={16} />

              <span>{restaurant.openingHours}</span>

              <b>
                {closed ? 'Tạm đóng cửa' : 'Đang mở cửa'}
              </b>
            </span>
          )}

          {isCustomer && (
            <Link
              to="/cart"
              className="icon-btn cart-btn"
              aria-label="Giỏ hàng"
            >
              <Icon name="cart" size={21} />

              {count > 0 && (
                <span className="cart-count">
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </Link>
          )}

          <Link
            to="/profile"
            className="avatar topbar-avatar"
            title="Tài khoản"
          >
            {user.name?.[0]?.toUpperCase()}
          </Link>
        </header>

        <main className="app-content">
          <PendingApiBanner />

          {isCustomer && closed && createPortal(
            <div className="restaurant-closed-overlay">
              <div className="restaurant-closed-modal" role="alert">

                <div className="restaurant-closed-icon">
                  <Icon name="alert" size={36} />
                </div>

                <h2>Nhà hàng đang tạm đóng cửa</h2>

                <p>
                  Nhà hàng hiện chưa phục vụ.
                  Vui lòng quay lại sau!
                </p>

                {restaurant?.openingHours && (
                  <p className="restaurant-closed-hours">
                    <Icon name="clock" size={16} />
                    Giờ mở cửa: <strong>{restaurant.openingHours}</strong>
                  </p>
                )}

              </div>
            </div>,
            document.body
          )}

          <Outlet />
        </main>
      </div>
    </div>
  );
}