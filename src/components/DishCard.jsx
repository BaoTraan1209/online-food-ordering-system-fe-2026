import Icon from './Icon';
import { formatVND } from '../utils/format';

export default function DishCard({ dish, onAdd, canOrder = true }) {
  // Số suất còn lại từ Backend
  const stock = Number(dish.stock ?? 0);

  // Kiểm tra món có thể đặt hay không
  const soldOut =
    !dish.orderable ||
    dish.status !== 'available' ||
    stock <= 0;

  // Nội dung trạng thái món ăn
  const label =
    dish.status === 'sold_out' || stock <= 0
      ? 'Hết hàng'
      : 'Tạm ngừng';

  return (
    <article className={`dish-card ${soldOut ? 'sold-out' : ''}`}>

      {/* Hình ảnh món ăn */}
      <div className={`dish-media ${dish.hasOwnImage ? '' : 'is-illustration'}`}>
        <img
          src={dish.image}
          alt={dish.name}
          loading="lazy"
        />

        {dish.isFeatured && (
          <span className="dish-flag">
            Nổi bật
          </span>
        )}

        {soldOut && (
          <span className="dish-soldout">
            {label}
          </span>
        )}
      </div>

      {/* Thông tin món ăn */}
      <div className="dish-body">

        {/* Tên và đánh giá */}
        <div className="dish-title">
          <h3>{dish.name}</h3>

          {dish.rating != null && (
            <span className="dish-rating">
              <Icon
                name="star"
                size={13}
                fill="currentColor"
                strokeWidth={0}
              />
              {dish.rating}
            </span>
          )}
        </div>

        {/* Mô tả */}
        <p className="dish-desc">
          {dish.description}
        </p>

        {/* Số suất còn lại */}
        {!soldOut && (
          <span
            className={
              stock <= 3
                ? 'dish-stock-low'
                : 'dish-stock'
            }
          >
            {stock <= 3
              ? `Chỉ còn ${stock} suất`
              : `Còn ${stock} suất`}
          </span>
        )}

        {/* Giá và nút thêm giỏ hàng */}
        <div className="dish-foot">
          <span className="dish-price">
            {formatVND(dish.price)}
          </span>

          {canOrder && (
            <button
              type="button"
              className="dish-add"
              onClick={() => onAdd?.(dish)}
              disabled={soldOut}
            >
              <Icon
                name="plus"
                size={15}
                strokeWidth={2.6}
              />
              Thêm
            </button>
          )}
        </div>

      </div>
    </article>
  );
}