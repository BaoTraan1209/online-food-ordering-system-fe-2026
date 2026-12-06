import { listDeliveries, listOrders, orderStats } from './orders';
import { inventoryAlerts } from './inventory';

// Số đếm trên menu bên trái – chỉ gọi API mà vai trò đó được phép (khách không gọi gì)
const safe = (p) => p.catch(() => 0);

export async function navBadges(role) {
  const badges = { pendingOrders: 0, kitchenQueue: 0, readyDeliveries: 0, lowStock: 0 };
  if (role === 'manager') {
    badges.pendingOrders = await safe(orderStats({}).then((s) => s.needs_attention.waiting_kitchen + s.needs_attention.inventory_failed));
  }
  if (role === 'kitchen') {
    badges.kitchenQueue = await safe(listOrders({ status: 'confirmed' }).then((l) => l.length));
  }
  if (role === 'shipper') {
    badges.readyDeliveries = await safe(listDeliveries({ statuses: ['ready_to_pick', 'picking', 'picked', 'delivering'] }).then((l) => l.length));
  }
  if (role === 'inventory') {
    badges.lowStock = await safe(inventoryAlerts().then((a) => a.low.length));
  }
  return badges;
}
