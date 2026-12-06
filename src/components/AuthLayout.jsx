import Icon from './Icon';
import Brand from './Brand';

// Bố cục 2 cột giống ảnh mẫu: trái là hero ảnh món ăn, phải là thẻ form
// Đặt ảnh nền tại public/images/login-bg.jpg (nếu không có sẽ dùng nền gradient)
const FEATURES = [
  { icon: 'truck', title: 'Giao nhanh', sub: 'Đúng giờ, mỗi lần' },
  { icon: 'shield', title: 'Thanh toán an toàn', sub: 'Bảo mật 100%' },
  { icon: 'award', title: 'Chất lượng nhất', sub: 'Tuyển chọn cho bạn' },
];

export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <div className="auth-bg" aria-hidden="true" />
      <div className="auth-overlay" aria-hidden="true" />

      <section className="auth-hero">
        <Brand tagline />

        <div className="hero-copy">
          <h1>
            Hơn cả một bữa ăn,
            <br />
            là một trải nghiệm văn hóa.
          </h1>
          <span className="hero-rule" />
          <p>Sushi, sashimi, ramen tươi ngon chuẩn vị Nhật – đặt món và giao tận cửa nhà bạn.</p>
        </div>

        <ul className="hero-features">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <span className="feature-icon">
                <Icon name={f.icon} size={20} />
              </span>
              <strong>{f.title}</strong>
              <small>{f.sub}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="auth-panel">
        <div className="auth-card">{children}</div>
      </section>
    </div>
  );
}
