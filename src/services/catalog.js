import client from '../api/client';
import { pendingRead } from '../api/pending';
import { ROLE_LABELS } from '../constants/roles';

// ============================================================
// RESTAURANT SERVICE – API THẬT qua api-gateway (prefix /api/menu)
// Hệ thống chỉ có 1 nhà hàng. BE trả snake_case → đổi sang tên trường giao diện đang dùng.
//
// Phần BE CHƯA có (hiện banner "Cần triển khai"):
//   • Lịch sử đổi giá của tất cả món         GET   /api/menu/price-history
// ============================================================

const SERVICE = 'restaurant-service';

export const DISH_STATUS = {
  available: { label: 'Còn hàng', tone: 'success' },
  sold_out: { label: 'Hết hàng', tone: 'danger' },
  hidden: { label: 'Ngừng bán', tone: 'muted' },
};
export const RESTAURANT_STATUS = {
  open: { label: 'Đang mở cửa', tone: 'success' },
  closed: { label: 'Tạm đóng cửa', tone: 'muted' },
};

// ---------- BE → giao diện ----------
export function toDish(d) {
  const visible = d.status !== 'hidden' && !d.category?.hidden; // món ẩn hoặc danh mục ẩn → khách không thấy
  return {
    id: d.id,
    name: d.name,
    description: d.description || '',
    price: d.price,
    image: d.image_url,
    hasOwnImage: d.has_own_image,
    status: d.status,
    isFeatured: d.is_featured,
    rating: d.rating,
    category: d.category,
    categoryId: d.category?.id,
    restaurantId: 1, // chỉ có 1 nhà hàng
    stock: d.stock, // số suất còn lại (0 = hết)
    visible,
    orderable: visible && d.status === 'available' && d.stock > 0,
    updatedAt: d.updated_at,
  };
}

const toCategory = (c) => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  image: c.image_url,
  sortOrder: c.sort_order,
  hidden: !!c.hidden, // true = đang ẩn với khách
  dishesCount: c.dishes_count ?? 0,
});

// "10:00 - 22:00" ⇄ { openTime: '10:00', closeTime: '22:00' }
function toRestaurant(r) {
  const [openTime = '', closeTime = ''] = (r.opening_hours || '').split('-').map((s) => s.trim());
  return {
    id: r.id,
    name: r.name,
    address: r.address,
    phone: r.phone || '',
    description: r.description || '',
    status: r.status,
    openTime,
    closeTime,
    openingHours: r.opening_hours,
    dishesCount: r.dishes_count ?? 0,
  };
}

const data = (r) => r.data.data;

// Gửi FILE ảnh người dùng chọn (multipart/form-data, trường "image") – jpg, png, webp ≤ 2MB
const uploadFile = (url, file) => {
  const form = new FormData();
  form.append('image', file);
  return client.post(url, form).then((r) => data(r)); // axios tự đặt Content-Type multipart
};

// =================== KHÁCH HÀNG ===================

// GET /api/menu/categories (?include_hidden=1: nhân viên xem cả danh mục đang ẩn)
export const listCategories = ({ includeHidden = false } = {}) =>
  client
    .get('/menu/categories', { params: { include_hidden: includeHidden ? 1 : undefined } })
    .then((r) => data(r).map(toCategory));

// GET /api/menu/dishes?q=&category=&featured=1&status=&include_hidden=1
export const listDishes = ({ q = '', category = '', featured = false, status = '', includeHidden = false } = {}) =>
  client
    .get('/menu/dishes', {
      params: {
        q: q || undefined,
        category: category || undefined,
        featured: featured ? 1 : undefined,
        status: status || undefined,
        include_hidden: includeHidden ? 1 : undefined,
      },
    })
    .then((r) => data(r).map(toDish));

// GET /api/menu/dishes/{id}
export const getDish = (id) => client.get(`/menu/dishes/${id}`).then((r) => toDish(data(r)));

// Tình trạng hiện tại của các món trong giỏ (món bị xóa / ẩn → 404)
export const checkDishes = (ids) =>
  Promise.all(
    ids.map((id) =>
      getDish(id).catch((err) => {
        if (err.response?.status === 404) return { id, removed: true, visible: false, orderable: false };
        throw err;
      })
    )
  );

// =================== NHÀ HÀNG (1 chi nhánh) ===================

// GET /api/menu/restaurant → trả mảng 1 phần tử cho các trang đang dùng danh sách
export const getRestaurant = () => client.get('/menu/restaurant').then((r) => toRestaurant(data(r)));
export const listRestaurants = () => getRestaurant().then((r) => [r]);

// PUT /api/menu/restaurant
export const updateRestaurant = (_id, { name, address, phone, openTime, closeTime, status, description }) =>
  client
    .put('/menu/restaurant', {
      name,
      address,
      phone: phone || null,
      opening_hours: openTime && closeTime ? `${openTime} - ${closeTime}` : null,
      status,
      description: description || null,
    })
    .then((r) => toRestaurant(data(r)));

const singleBranch = () =>
  Promise.reject(Object.assign(new Error('Hệ thống chỉ có 1 nhà hàng – không thêm hoặc xóa nhà hàng, chỉ sửa thông tin.'), { isClient: true }));
export const createRestaurant = singleBranch;
export const deleteRestaurant = singleBranch;

// =================== DANH MỤC ===================

// POST /api/menu/categories/{id}/image – đổi ảnh danh mục (file)
export const uploadCategoryImage = (id, file) => uploadFile(`/menu/categories/${id}/image`, file).then(toCategory);

// POST /api/menu/categories  (image = File người dùng chọn, không bắt buộc)
export const createCategory = async ({ name, slug, sortOrder = 0, image }) => {
  const c = await client
    .post('/menu/categories', { name, slug: slug || undefined, sort_order: Number(sortOrder) || 0 })
    .then((r) => toCategory(data(r)));
  return image ? uploadCategoryImage(c.id, image) : c;
};

// PATCH /api/menu/categories/{id}/visibility – ẩn / hiện danh mục
export const setCategoryHidden = (id, hidden) =>
  client.patch(`/menu/categories/${id}/visibility`, { hidden }).then((r) => toCategory(data(r)));

// PUT /api/menu/categories/{id}
export const updateCategory = async (id, payload) => {
  if ('hidden' in payload) return setCategoryHidden(id, payload.hidden);
  const body = {};
  if (payload.name !== undefined) body.name = payload.name;
  if (payload.sortOrder !== undefined) body.sort_order = Number(payload.sortOrder) || 0;
  const c = await client.put(`/menu/categories/${id}`, body).then((r) => toCategory(data(r)));
  return payload.image ? uploadCategoryImage(id, payload.image) : c;
};

// DELETE /api/menu/categories/{id} – BE chặn khi danh mục còn món (422)
export const deleteCategory = (id) => client.delete(`/menu/categories/${id}`).then((r) => r.data);

// =================== MÓN ĂN ===================

// POST /api/menu/dishes  (image = File người dùng chọn, không bắt buộc)
export const createDish = async (payload) => {
  const d = await client
    .post('/menu/dishes', {
      category_id: Number(payload.categoryId),
      name: payload.name.trim(),
      description: payload.description || null,
      price: Number(payload.price),
      stock: Number(payload.stock),
      is_featured: !!payload.isFeatured,
    })
    .then((r) => toDish(data(r)));
  return payload.image ? updateImage(d.id, payload.image) : d;
};

// PUT /api/menu/dishes/{id} – sửa tên, mô tả, danh mục, nổi bật, ảnh (đường dẫn)
export const updateDish = (id, { name, description, categoryId, isFeatured, image }) => {
  const body = {};
  if (name !== undefined) body.name = name.trim();
  if (description !== undefined) body.description = description || null;
  if (categoryId !== undefined) body.category_id = Number(categoryId);
  if (isFeatured !== undefined) body.is_featured = !!isFeatured;
  if (image !== undefined) body.image = image;
  return client.put(`/menu/dishes/${id}`, body).then((r) => toDish(data(r)));
};

// DELETE /api/menu/dishes/{id}
export const deleteDish = (id) => client.delete(`/menu/dishes/${id}`).then((r) => r.data);

// PATCH /api/menu/dishes/{id}/price – BE tự ghi lịch sử giá
export const updatePrice = (id, price) => client.patch(`/menu/dishes/${id}/price`, { price: Number(price) }).then((r) => toDish(data(r)));

// GET /api/menu/dishes/{id}/price-history (từng món)
// Không truyền dishId = lịch sử của tất cả món → BE chưa có
export const priceHistory = (dishId) => {
  if (!dishId) {
    return pendingRead('GET', 'menu/price-history', SERVICE, [], 'Lịch sử đổi giá của tất cả món, mới nhất trước (khung "Thay đổi giá gần đây")');
  }
  return client.get(`/menu/dishes/${dishId}/price-history`).then((r) => {
    const h = data(r);
    return h.histories.map((x) => ({
      id: x.id,
      dishId: h.dish_id,
      dishName: h.dish_name,
      oldPrice: x.old_price,
      newPrice: x.new_price,
      changedBy: ROLE_LABELS[x.changed_by_role] || x.changed_by_role || '—',
      at: x.changed_at,
    }));
  });
};

// POST /api/menu/dishes/{id}/image – đổi ảnh món (file jpg/png/webp ≤ 2MB); ảnh upload cũ BE tự xóa
export const updateImage = (id, file) => uploadFile(`/menu/dishes/${id}/image`, file).then(toDish);

// Bỏ ảnh riêng → dùng ảnh danh mục
export const removeImage = (id) => updateDish(id, { image: null });

// PATCH /api/menu/dishes/{id}/status – còn hàng / hết hàng / ngừng bán
export const updateStatus = (id, status) => client.patch(`/menu/dishes/${id}/status`, { status }).then((r) => toDish(data(r)));

// PATCH /api/menu/dishes/{id}/stock – số suất còn lại; về 0 BE tự chuyển "Hết hàng", có suất lại tự "Còn hàng"
export const updateStock = (id, stock) => client.patch(`/menu/dishes/${id}/stock`, { stock: Number(stock) }).then((r) => toDish(data(r)));