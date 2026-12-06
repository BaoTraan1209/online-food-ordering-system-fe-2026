import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import DishCard from '../../components/DishCard';
import { useToast } from '../../components/ui';
import { useCart } from '../../context/CartContext';
import { listCategories, listDishes } from '../../services/catalog';
import { useData } from '../../shared/hooks';
import { EmptyState, Loading } from '../../shared/components';

// KHÁCH HÀNG – Thực đơn: /menu, ?featured=1, ?category=ramen, ?q=ramen
// Món ẩn / ngừng bán / đã xóa KHÔNG xuất hiện kể cả khi tìm đúng tên.
export default function Menu() {
  const { add, closed } = useCart();
  const [toast, showToast] = useToast();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const featured = params.get('featured') === '1';
  const [keyword, setKeyword] = useState(q);

  const { data: categories } = useData(() => listCategories(), [], { initial: [] });
  const { data: dishes, loading } = useData(() => listDishes({ q, category, featured }), [q, category, featured], { initial: [] });

  useEffect(() => setKeyword(q), [q]);

  useEffect(() => {
    if (keyword === q) return undefined;
    const t = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (keyword.trim()) next.set('q', keyword.trim());
      else next.delete('q');
      setParams(next, { replace: true });
    }, 350);
    return () => clearTimeout(t);
  }, [keyword]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectChip = (value) => {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (value === 'featured') next.set('featured', '1');
    else if (value) next.set('category', value);
    setParams(next);
  };

  const active = featured ? 'featured' : category;
  const chips = [{ slug: '', name: 'Tất cả' }, { slug: 'featured', name: 'Món nổi bật' }, ...categories];
  const title = featured ? 'Món nổi bật' : categories.find((c) => c.slug === category)?.name || 'Tất cả món ăn';

  const onAdd = (dish) => {
    if (!add(dish)) return showToast('Nhà hàng đang tạm đóng cửa, chưa nhận đơn.', 'error');
    showToast(`Đã thêm ${dish.name} vào giỏ hàng.`);
  };

  return (
    <div className="menu-page">
      {toast}
      <div className="menu-header">
        <h1>Thực đơn SushiZen</h1>
        <div className="home-search menu-search">
          <Icon name="search" size={19} />
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm món ăn… (gõ không dấu cũng được)" aria-label="Tìm món ăn" />
          {keyword && (
            <button className="icon-btn" onClick={() => setKeyword('')} aria-label="Xóa tìm kiếm"><Icon name="x" size={16} /></button>
          )}
        </div>
      </div>

      <div className="chip-row" role="tablist">
        {chips.map((c) => (
          <button key={c.slug || 'all'} role="tab" aria-selected={active === c.slug} className={`chip ${active === c.slug ? 'active' : ''}`} onClick={() => selectChip(c.slug)}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="section-head">
        <h2>{title}{q && <span className="muted"> · kết quả cho “{q}”</span>}</h2>
      </div>

      {loading ? <Loading /> : dishes.length === 0 ? (
        <EmptyState
          title="Không tìm thấy món phù hợp"
          text={q ? 'Món bạn tìm có thể đã ngừng phục vụ hoặc không có trong thực đơn. Thử từ khóa khác nhé.' : 'Danh mục này hiện chưa có món.'}
        />
      ) : (
        <div className="dish-grid dish-list">
          {dishes.map((d) => <DishCard key={d.id} dish={d} onAdd={onAdd} canOrder={!closed} />)}
        </div>
      )}
    </div>
  );
}