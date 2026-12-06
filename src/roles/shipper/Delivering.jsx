import { DeliveryList } from './Assigned';

// Tab 2: shipper GHN đang giao
export default function Delivering() {
  return <DeliveryList title="Đang giao" subtitle="Shipper GHN đã lấy hàng và đang trên đường giao." statuses={['picked', 'delivering']} empty="Không có đơn đang giao." />;
}
