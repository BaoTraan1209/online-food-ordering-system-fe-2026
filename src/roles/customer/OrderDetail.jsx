import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import { Alert, Button, useToast } from '../../components/ui';
import { cancelByCustomer, getOrder } from '../../services/orders';
import { useAction, useData } from '../../shared/hooks';
import { Loading, OrderInfo, OrderItems, OrderStatus, OrderTimeline, OrderTotals, PageHeader, ReasonDialog } from '../../shared/components';
import { formatDateTime } from '../../utils/format';

const STEPS = ['pending_payment', 'confirmed', 'preparing', 'ready', 'delivered'];
const STEP_LABEL = ['Đặt hàng', 'Đã thanh toán', 'Chế biến', 'GHN đang giao', 'Hoàn tất'];
const REFUND_TEXT = {
  REQUESTED: 'Đã gửi yêu cầu hoàn tiền tới VNPAY.',
  PROCESSING: 'VNPAY đang xử lý hoàn tiền (thường 1–3 ngày làm việc).',
  SUCCEEDED: 'Đã hoàn tiền thành công về tài khoản của bạn.',
  FAILED: 'Hoàn tiền tự động chưa thành công – nhà hàng sẽ liên hệ để hoàn tiền thủ công.',
  MANUAL_REVIEW: 'Nhà hàng đang kiểm tra để hoàn tiền thủ công.',
  UNSUPPORTED: 'Nhà hàng sẽ liên hệ để hoàn tiền thủ công.',
};

// KHÁCH HÀNG – Chi tiết đơn + hủy đơn (chỉ khi bếp chưa nấu; đã thanh toán → tự hoàn tiền)
export default function OrderDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const [cancelOpen, setCancelOpen] = useState(false);
  const { data: o, loading, error } = useData(() => getOrder(id), [id]);

  if (loading) return <Loading />;
  if (error) return <Alert>{error || 'Không tìm thấy đơn hàng.'}</Alert>;

  // Bước đã ĐẠT được tô ✓, bước KẾ TIẾP đang chờ được làm nổi (vd đã thanh toán → ✓1 ✓2, đang chờ bước 3 "Chế biến")
  const stepIndex = STEPS.indexOf(o.status);
  const isDone = (i) => i <= stepIndex;
  const isCurrent = (i) => i === stepIndex + 1;
  const canCancel = ['pending_payment', 'confirmed'].includes(o.status);

  return (
    <div className="page">
      {toast}
      <PageHeader
        title={<>Đơn #{o.code} <OrderStatus status={o.status} /></>}
        subtitle={`Đặt lúc ${formatDateTime(o.createdAt)}`}
        actions={<Link to="/orders" className="btn btn-ghost">Tất cả đơn</Link>}
      />

      {params.get('payment') === 'success' && <Alert type="success">Thanh toán VNPay thành công. Nhà hàng sẽ bắt đầu chế biến.</Alert>}
      {o.status === 'pending_payment' && <Alert type="info">Đơn đang giữ suất cho bạn – hãy thanh toán VNPay trước {formatDateTime(o.paymentExpiresAt)}, quá hạn đơn tự hủy.</Alert>}
      {o.status === 'cancelled' && o.refundStatus && <Alert type="info">{REFUND_TEXT[o.refundStatus] || `Hoàn tiền: ${o.refundStatus}`}</Alert>}

      {stepIndex >= 0 && (
        <div className="card steps">
          {STEPS.map((s, i) => (
            <div key={s} className={`step ${isDone(i) ? 'done' : ''} ${isCurrent(i) ? 'current' : ''}`}>
              <span className="step-dot">{isDone(i) ? <Icon name="check" size={14} /> : i + 1}</span>
              <small>{STEP_LABEL[i]}</small>
            </div>
          ))}
        </div>
      )}

      <div className="detail-layout">
        <div className="stack">
          <div className="card">
            <div className="card-header"><h2>Món đã đặt</h2></div>
            <OrderItems order={o} />
            <OrderTotals order={o} />
            <small className="muted">Giá, tên và hình món được lưu tại thời điểm đặt – không thay đổi khi thực đơn cập nhật.</small>
          </div>
          <div className="card">
            <div className="card-header"><h2>Thông tin giao hàng</h2></div>
            <OrderInfo order={o} />
            {o.status === 'pending_payment' && (
              <Link to={`/payment/vnpay/${o.id}`} className="btn btn-primary">Tiếp tục thanh toán VNPay</Link>
            )}
            {canCancel && (
              <Button variant="danger-ghost" onClick={() => setCancelOpen(true)} loading={!!busy}>Hủy đơn</Button>
            )}
            {o.status === 'confirmed' && <small className="muted">Hủy lúc này sẽ được hoàn tiền VNPay tự động.</small>}
            {!canCancel && !['cancelled', 'delivered'].includes(o.status) && (
              <small className="muted">Nhà hàng đã bắt đầu chế biến nên không thể tự hủy. Vui lòng liên hệ nhà hàng nếu cần hỗ trợ.</small>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h2>Lịch sử đơn hàng</h2></div>
          <OrderTimeline order={o} />
        </div>
      </div>

      <ReasonDialog
        open={cancelOpen}
        title={`Hủy đơn #${o.code}`}
        label="Lý do hủy"
        confirmText="Hủy đơn"
        suggestions={['Đặt nhầm món', 'Muốn đổi địa chỉ', 'Không còn nhu cầu']}
        onClose={() => setCancelOpen(false)}
        onConfirm={(reason) => run(() => cancelByCustomer(o.id, reason), o.status === 'confirmed' ? 'Đã hủy đơn – tiền sẽ được hoàn về tài khoản.' : 'Đã hủy đơn.')}
      />
    </div>
  );
}
