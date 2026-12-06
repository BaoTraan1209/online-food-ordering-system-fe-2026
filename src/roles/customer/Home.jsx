import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import DishCard from '../../components/DishCard';
import { Badge, useToast } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { listCategories, listDishes } from '../../services/catalog';
import { myOrders, ORDER_STATUS } from '../../services/orders';
import { useData } from '../../shared/hooks';
import { Loading, OrderStatus } from '../../shared/components';
import { formatVND, greeting } from '../../utils/format';

// KHÁCH HÀNG – Trang chủ
export default function CustomerHome() {
  const { user } = useAuth();
  const { add, closed } = useCart();
  const [toast, showToast] = useToast();
  const { data: categories } = useData(() => listCategories(), [], { initial: [] });
  const { data: featured, loading } = useData(() => listDishes({ featured: true }), [], { initial: [] });
  const { data: orders } = useData(() => myOrders(user.id), [user.id], { initial: [] });

  // Đơn đang xử lý gần nhất
  const active = orders.find((o) => !['delivered', 'cancelled', 'delivery_failed'].includes(o.status));

  const onAdd = (dish) => {
    if (!add(dish)) return showToast('Nhà hàng đang tạm đóng cửa, chưa nhận đơn.', 'error');
    showToast(`Đã thêm ${dish.name} vào giỏ hàng.`);
  };

  return (
    <div className="home">
      {toast}

      {active && (
        <Link to={`/orders/${active.id}`} className="active-order">
          <Icon name="truck" size={22} />
          <div>
            <strong>Đơn #{active.code} · {ORDER_STATUS[active.status].label}</strong>
            <small>{active.items.map((i) => `${i.name} ×${i.qty}`).join(', ')} · {formatVND(active.total)}</small>
          </div>
          <OrderStatus status={active.status} />
          <Icon name="chevronRight" size={18} />
        </Link>
      )}

      <section className="hero-banner">
        <div className="hero-banner-copy">
          <span className="hero-kicker">寿司 · SushiZen</span>
          <h2>Tinh hoa ẩm thực Nhật Bản</h2>
          <p>Hương vị Nhật Bản trong từng món ăn – tươi mới mỗi ngày, giao tận cửa nhà bạn.</p>
          <Link to="/menu" className="btn btn-primary">Khám phá ngay <Icon name="arrowRight" size={17} /></Link>
        </div>
        <div className="hero-banner-art" aria-hidden="true" />
      </section>

      <section className="home-section">
        <div className="section-head">
          <h2>Danh mục</h2>
          <Link to="/menu" className="see-all">Xem tất cả <Icon name="arrowRight" size={16} /></Link>
        </div>
        <div className="category-row">
          {categories.map((c) => (
            <Link key={c.id} to={`/menu?category=${c.slug}`} className="category-tile">
              <span className="category-img"><img src={c.image} alt="" /></span>
              <span>{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="section-head">
          <h2>Món nổi bật</h2>
          <Link to="/menu?featured=1" className="see-all">Xem tất cả <Icon name="arrowRight" size={16} /></Link>
        </div>
        {loading ? <Loading /> : (
          <div className="dish-grid dish-list">
            {featured.slice(0, 4).map((d) => <DishCard key={d.id} dish={d} onAdd={onAdd} canOrder={!closed} />)}
          </div>
        )}
      </section>
    </div>
  );
}