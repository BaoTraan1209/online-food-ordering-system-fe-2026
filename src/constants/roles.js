// Khớp với RoleSeeder bên auth-service
export const ROLE_LABELS = {
  customer: 'Khách hàng',
  admin: 'Quản trị viên',
  manager: 'Quản lý nhà hàng',
  kitchen: 'Nhân viên bếp',
  inventory: 'Nhân viên kho',
  shipper: 'Điều phối giao hàng (GHN)',
};

export const STATUS_LABELS = { active: 'Hoạt động', locked: 'Đã khóa' };

// Trang đầu tiên sau khi đăng nhập của từng role
export const ROLE_HOME = {
  customer: '/',
  admin: '/admin',
  manager: '/manager',
  kitchen: '/kitchen',
  inventory: '/inventory',
  shipper: '/shipper',
};

// Menu bên trái của từng role (đúng theo bảng màn hình FE)
export const NAV = {
  customer: [
    { to: '/', label: 'Trang chủ', icon: 'home', end: true },
    { to: '/menu', label: 'Thực đơn', icon: 'menu' },
    { to: '/cart', label: 'Giỏ hàng', icon: 'cart' },
    { to: '/orders', label: 'Đơn hàng của tôi', icon: 'receipt' },
    { to: '/profile', label: 'Tài khoản', icon: 'user' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: 'home', end: true },
    { to: '/admin/accounts', label: 'Quản lý tài khoản', icon: 'users' },
    { to: '/admin/restaurants', label: 'Quản lý nhà hàng', icon: 'store' },
    { to: '/admin/orders', label: 'Giám sát đơn hàng', icon: 'receipt' },
    { to: '/admin/payments', label: 'Giám sát thanh toán', icon: 'card' },
    { to: '/profile', label: 'Tài khoản', icon: 'user' },
  ],
  manager: [
    { to: '/manager', label: 'Dashboard nhà hàng', icon: 'home', end: true },
    { to: '/manager/categories', label: 'Quản lý danh mục', icon: 'grid' },
    { to: '/manager/dishes', label: 'Quản lý món ăn', icon: 'menu' },
    { to: '/manager/pricing', label: 'Giá & hình ảnh', icon: 'tag' },
    { to: '/manager/orders', label: 'Quản lý đơn hàng', icon: 'receipt', badge: 'pendingOrders' },
    { to: '/manager/payments', label: 'Thanh toán VNPay', icon: 'card' },
    { to: '/manager/deliveries', label: 'Giao hàng GHN', icon: 'truck' },
    { to: '/manager/kitchen', label: 'Theo dõi bếp', icon: 'flame' },
    { to: '/manager/inventory', label: 'Theo dõi kho', icon: 'box' },
    { to: '/profile', label: 'Tài khoản', icon: 'user' },
  ],
  kitchen: [
    { to: '/kitchen', label: 'Đơn chờ chế biến', icon: 'clipboard', end: true, badge: 'kitchenQueue' },
    { to: '/kitchen/preparing', label: 'Đang chuẩn bị', icon: 'flame' },
    { to: '/kitchen/done', label: 'Hoàn thành món', icon: 'check' },
    { to: '/kitchen/history', label: 'Lịch sử chế biến', icon: 'clock' },
    { to: '/profile', label: 'Tài khoản', icon: 'user' },
  ],
  inventory: [
    { to: '/inventory', label: 'Dashboard kho', icon: 'home', end: true },
    { to: '/inventory/ingredients', label: 'Quản lý nguyên liệu', icon: 'box' },
    { to: '/inventory/import', label: 'Nhập kho', icon: 'download' },
    { to: '/inventory/export', label: 'Xuất kho', icon: 'upload' },
    { to: '/inventory/recipes', label: 'Công thức & định mức', icon: 'clipboard' },
    { to: '/inventory/stock', label: 'Tồn kho', icon: 'layers', badge: 'lowStock' },
    { to: '/inventory/history', label: 'Lịch sử kho', icon: 'clock' },
    { to: '/profile', label: 'Tài khoản', icon: 'user' },
  ],
  shipper: [
    { to: '/shipper', label: 'Vận đơn GHN đang xử lý', icon: 'clipboard', end: true, badge: 'readyDeliveries' },
    { to: '/shipper/delivering', label: 'Đang giao', icon: 'truck' },
    { to: '/shipper/result', label: 'Giao không thành công', icon: 'alert' },
    { to: '/shipper/history', label: 'Lịch sử giao hàng', icon: 'clock' },
    { to: '/profile', label: 'Tài khoản', icon: 'user' },
  ],
};