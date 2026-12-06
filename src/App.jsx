import { Navigate, Route, Routes } from 'react-router-dom';
import { GuestRoute, ProtectedRoute, RoleRoute } from './routes/guards';
import { useAuth } from './context/AuthContext';
import { ROLE_HOME } from './constants/roles';
import AppLayout from './components/AppLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import ErrorPage from './pages/ErrorPage';

// Customer
import CustomerHome from './roles/customer/Home';
import Menu from './roles/customer/Menu';
import Cart from './roles/customer/Cart';
import VnpayGateway, { VnpayReturn } from './roles/customer/VnpayGateway';
import MyOrders from './roles/customer/MyOrders';
import MyOrderDetail from './roles/customer/OrderDetail';
// Admin
import AdminDashboard from './roles/admin/Dashboard';
import Accounts from './roles/admin/Accounts';
import Restaurants from './roles/admin/Restaurants';
import AdminOrders from './roles/admin/Orders';
import Payments from './roles/admin/Payments';

// Manager
import ManagerDashboard from './roles/manager/Dashboard';
import Categories from './roles/manager/Categories';
import Dishes from './roles/manager/Dishes';
import Pricing from './roles/manager/Pricing';
import ManagerOrders from './roles/manager/Orders';
import KitchenMonitor from './roles/manager/KitchenMonitor';
import InventoryMonitor from './roles/manager/InventoryMonitor';
import { DeliveryList } from './roles/shipper/Assigned';
// Kitchen
import KitchenQueue from './roles/kitchen/Queue';
import KitchenOrderDetail from './roles/kitchen/OrderDetail';
import Preparing from './roles/kitchen/Preparing';
import KitchenDone from './roles/kitchen/Done';
import KitchenHistory from './roles/kitchen/History';
// Inventory
import InventoryDashboard from './roles/inventory/Dashboard';
import Ingredients from './roles/inventory/Ingredients';
import ImportStock from './roles/inventory/Import';
import ExportStock from './roles/inventory/Export';
import Recipes from './roles/inventory/Recipes';
import Stock from './roles/inventory/Stock';
import InventoryHistory from './roles/inventory/History';
// Shipper
import Assigned from './roles/shipper/Assigned';
import ShipperOrderDetail from './roles/shipper/OrderDetail';
import Delivering from './roles/shipper/Delivering';
import DeliveryResult from './roles/shipper/Result';
import ShipperHistory from './roles/shipper/History';
// Đơn hàng – màn hình chi tiết dùng chung cho quản lý & admin
import StaffOrderDetail from './shared/StaffOrderDetail';

// "/" : khách → trang chủ; role khác → trang đầu của role
function RoleHome() {
  const { user } = useAuth();
  return user.role === 'customer' ? <CustomerHome /> : <Navigate to={ROLE_HOME[user.role] || '/profile'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<RoleHome />} />
          <Route path="profile" element={<Profile />} />

          {/* ===== KHÁCH HÀNG ===== */}
          <Route element={<RoleRoute roles={['customer']} />}>
            <Route path="menu" element={<Menu />} />
            <Route path="cart" element={<Cart />} />
            <Route path="payment/vnpay/:orderId" element={<VnpayGateway />} />
            <Route path="payment/vnpay-return" element={<VnpayReturn />} />
            <Route path="orders" element={<MyOrders />} />
            <Route path="orders/:id" element={<MyOrderDetail />} />
          </Route>

          {/* ===== ADMIN ===== */}
          <Route path="admin" element={<RoleRoute roles={['admin']} />}>
            <Route index element={<AdminDashboard />} />
            <Route path="accounts" element={<Accounts />} />
            <Route path="restaurants" element={<Restaurants />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="orders/:id" element={<StaffOrderDetail base="/admin/orders" readOnly />} />
            <Route path="payments" element={<Payments />} />
          </Route>

          {/* ===== QUẢN LÝ NHÀ HÀNG ===== */}
          <Route path="manager" element={<RoleRoute roles={['manager']} />}>
            <Route index element={<ManagerDashboard />} />
            <Route path="categories" element={<Categories />} />
            <Route path="dishes" element={<Dishes />} />
            <Route path="pricing" element={<Pricing />} />
            <Route path="orders" element={<ManagerOrders />} />
            <Route path="orders/:id" element={<StaffOrderDetail base="/manager/orders" />} />
            <Route path="kitchen" element={<KitchenMonitor />} />
            <Route path="inventory" element={<InventoryMonitor />} />
            <Route path="payments" element={<Payments orderBase="/manager/orders" />} />
            <Route path="deliveries" element={<DeliveryList title="Giao hàng GHN" subtitle="Tất cả vận đơn Giao Hàng Nhanh – trạng thái tự cập nhật qua webhook." linkBase="/manager/orders" />} />
          </Route>

          {/* ===== BẾP ===== */}
          <Route path="kitchen" element={<RoleRoute roles={['kitchen']} />}>
            <Route index element={<KitchenQueue />} />
            <Route path="orders/:id" element={<KitchenOrderDetail />} />
            <Route path="preparing" element={<Preparing />} />
            <Route path="done" element={<KitchenDone />} />
            <Route path="history" element={<KitchenHistory />} />
          </Route>

          {/* ===== KHO ===== */}
          <Route path="inventory" element={<RoleRoute roles={['inventory']} />}>
            <Route index element={<InventoryDashboard />} />
            <Route path="ingredients" element={<Ingredients />} />
            <Route path="import" element={<ImportStock />} />
            <Route path="export" element={<ExportStock />} />
            <Route path="recipes" element={<Recipes />} />
            <Route path="stock" element={<Stock />} />
            <Route path="history" element={<InventoryHistory />} />
          </Route>

          {/* ===== GIAO HÀNG ===== */}
          <Route path="shipper" element={<RoleRoute roles={['shipper']} />}>
            <Route index element={<Assigned />} />
            <Route path="orders/:id" element={<ShipperOrderDetail />} />
            <Route path="delivering" element={<Delivering />} />
            <Route path="result" element={<DeliveryResult />} />
            <Route path="history" element={<ShipperHistory />} />
          </Route>

          <Route path="403" element={<ErrorPage code={403} message="Bạn không có quyền truy cập trang này." />} />
        </Route>
      </Route>

      <Route path="*" element={<ErrorPage />} />
    </Routes>
  );
}