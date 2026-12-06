import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { getRestaurant } from '../services/catalog';
import { useData } from '../shared/hooks';

// Giỏ hàng lưu ở localStorage theo từng tài khoản.
// Nhà hàng "Tạm đóng cửa" (admin bật) → closed = true: không thêm món, không đặt hàng.
// Mỗi dòng nhớ GIÁ LÚC THÊM VÀO GIỎ (price) → khi đặt, server so với giá hiện tại;
// lệch thì báo khách xác nhận lại (không âm thầm tính giá khác).
const CartContext = createContext(null);
const keyFor = (userId) => `sz_cart_${userId || 'guest'}`;

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const key = keyFor(user?.id);
  const [cart, setCart] = useState(() => ({ key, items: load(key) }));
  if (cart.key !== key) setCart({ key, items: load(key) }); // đổi tài khoản → nạp giỏ tương ứng
  const items = cart.key === key ? cart.items : [];

  // Trạng thái nhà hàng – chỉ khách hàng cần biết; tự cập nhật mỗi 15 giây (useData live)
  const isCustomer = user?.role === 'customer';
  const { data: restaurant } = useData(() => (isCustomer ? getRestaurant() : Promise.resolve(null)), [isCustomer], { initial: null });
  const closed = restaurant?.status === 'closed';

  const setItems = useCallback((updater) => {
    setCart((c) => ({ ...c, items: typeof updater === 'function' ? updater(c.items) : updater }));
  }, []);

  useEffect(() => {
    localStorage.setItem(cart.key, JSON.stringify(cart.items));
  }, [cart]);

  // dish: dữ liệu món từ thực đơn. Trả false nếu nhà hàng đang đóng cửa (không thêm).
  const add = useCallback(
    (dish, qty = 1) => {
      if (closed) return false;
      setItems((list) => {
        const found = list.find((i) => i.dishId === dish.id);
        if (found) return list.map((i) => (i.dishId === dish.id ? { ...i, qty: i.qty + qty } : i));
        return [...list, { dishId: dish.id, name: dish.name, price: dish.price, image: dish.image, hasOwnImage: dish.hasOwnImage, qty }];
      });
      return true;
    },
    [setItems, closed]
  );

  const setQty = useCallback(
    (dishId, qty) =>
      setItems((list) => (qty <= 0 ? list.filter((i) => i.dishId !== dishId) : list.map((i) => (i.dishId === dishId ? { ...i, qty } : i)))),
    [setItems]
  );
  const remove = useCallback((dishId) => setItems((list) => list.filter((i) => i.dishId !== dishId)), [setItems]);
  const clear = useCallback(() => setItems([]), [setItems]);
  // Khách đồng ý giá mới
  const acceptPrice = useCallback(
    (dishId, price) => setItems((list) => list.map((i) => (i.dishId === dishId ? { ...i, price } : i))),
    [setItems]
  );

  const value = useMemo(() => {
    const count = items.reduce((s, i) => s + i.qty, 0);
    const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
    return { items, count, subtotal, restaurant, closed, add, setQty, remove, clear, acceptPrice };
  }, [items, restaurant, closed, add, setQty, remove, clear, acceptPrice]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart phải dùng bên trong <CartProvider>');
  return ctx;
};