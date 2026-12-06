import { DeliveryList } from './Assigned';

// Tab 3: đơn có vấn đề – giao thất bại / đã hoàn hàng → gọi khách hoặc liên hệ GHN
export default function Result() {
  return <DeliveryList title="Giao không thành công" subtitle="Giao thất bại hoặc GHN đã hoàn hàng về nhà hàng – cần liên hệ khách." statuses={['delivery_fail', 'returned']} empty="Không có đơn giao lỗi." />;
}
