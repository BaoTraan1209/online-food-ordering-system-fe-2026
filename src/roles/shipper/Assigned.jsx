import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import { Badge } from '../../components/ui';
import { GHN_STATUS, listDeliveries } from '../../services/orders';
import { useData } from '../../shared/hooks';
import { EmptyState, Loading, PageHeader } from '../../shared/components';
import { formatDateTime, formatVND } from '../../utils/format';

/**
 * ĐIỀU PHỐI GIAO HÀNG – giao qua Giao Hàng Nhanh (shipper là người của GHN).
 * Nhân viên theo dõi vận đơn: trạng thái GHN gửi về qua webhook, tên / SĐT shipper GHN, đơn giao lỗi.
 * Dùng chung cho các tab bên trái (mỗi tab 1 nhóm trạng thái).
 */
export function DeliveryList({ title, subtitle, statuses = [], empty = 'Không có vận đơn.', linkBase = '/shipper/orders' }) {
  const [q, setQ] = useState('');
  const { data: list, loading } = useData(() => listDeliveries({ statuses, q }), [statuses.join(','), q], { initial: [] });

  return (
    <div className="page">
      <PageHeader title={title} subtitle={subtitle} />
      <div className="toolbar">
        <div className="search"><Icon name="search" size={17} /><input placeholder="Mã GHN, tên hoặc SĐT người nhận…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {loading ? <Loading /> : list.length === 0 ? <EmptyState icon="truck" title={empty} /> : (
        <div className="card table-card">
          <table className="table">
            <thead><tr><th>Mã GHN</th><th>Người nhận</th><th>Địa chỉ</th><th>Trạng thái GHN</th><th>Shipper GHN</th><th>Phí ship</th><th>Dự kiến giao</th></tr></thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.orderId}>
                  <td><Link to={`${linkBase}/${d.orderId}`} className="code-link">{d.ghnCode}</Link></td>
                  <td>{d.receiver.name}<br /><small className="muted">{d.receiver.phone}</small></td>
                  <td className="items-cell"><small>{d.receiver.address}</small></td>
                  <td><Badge tone={GHN_STATUS[d.status]?.tone}>{d.statusLabel}</Badge></td>
                  <td>{d.shipper ? <>{d.shipper.name}<br /><small className="muted">{d.shipper.phone}</small></> : <small className="muted">Chưa có</small>}</td>
                  <td>{formatVND(d.fee)}</td>
                  <td><small>{formatDateTime(d.expectedAt)}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Tab 1: vận đơn đang xử lý (chưa giao xong)
export default function Assigned() {
  return (
    <DeliveryList
      title="Vận đơn GHN đang xử lý"
      subtitle="Bếp nấu xong → hệ thống tạo vận đơn GHN. Trạng thái tự cập nhật khi GHN báo về (webhook)."
      statuses={['ready_to_pick', 'picking', 'picked', 'delivering']}
      empty="Không có vận đơn đang xử lý."
    />
  );
}
