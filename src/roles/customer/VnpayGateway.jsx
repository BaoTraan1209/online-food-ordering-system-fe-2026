import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import { Alert } from '../../components/ui';
import { parseError } from '../../api/client';
import { getOrder, paymentsOfOrder, vnpayReturn } from '../../services/orders';
import { Loading } from '../../shared/components';
import { formatVND } from '../../utils/format';

/**
 * /payment/vnpay/:orderId – "Tiếp tục thanh toán": lấy lại link VNPAY của đơn (payment-service) rồi chuyển sang VNPAY.
 * Khách thoát trang VNPAY giữa chừng vẫn quay lại trả tiền được, trong 15 phút trước khi đơn tự hủy.
 */
export default function VnpayGateway() {
  const { orderId } = useParams();
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const order = await getOrder(orderId);
        if (order.status !== 'pending_payment') return setError('Đơn này không còn chờ thanh toán.');
        const pending = (await paymentsOfOrder(orderId)).find((p) => p.status === 'PENDING' && p.paymentUrl);
        if (!pending) return setError('Không tìm thấy giao dịch VNPAY đang chờ của đơn này.');
        window.location.href = pending.paymentUrl;
      } catch (err) {
        setError(parseError(err).message);
      }
    })();
  }, [orderId]);

  if (!error) return <div className="center-pad"><Loading /><p className="muted center">Đang chuyển sang cổng VNPAY…</p></div>;
  return (
    <div className="page">
      <Alert>{error}</Alert>
      <Link to={`/orders/${orderId}`} className="btn btn-ghost">Xem đơn hàng</Link>
    </div>
  );
}

/**
 * /payment/vnpay-return?vnp_... – VNPAY chuyển trình duyệt về đây sau khi khách thanh toán
 * (đặt VNPAY_RETURN_URL = http://localhost:5173/payment/vnpay-return trong .env của payment-service).
 * Gửi nguyên query cho payment-service kiểm tra chữ ký → cập nhật đơn (đã thanh toán → nhà hàng nấu).
 */
export function VnpayReturn() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    vnpayReturn(search)
      .then((r) => {
        // Thanh toán OK → về thẳng chi tiết đơn (payment-service đã báo order-service xong trước khi trả lời)
        if (r.success && r.status === 'PAID' && r.order_id) {
          navigate(`/orders/${r.order_id}?payment=success`, { replace: true });
          return;
        }
        setState({ loading: false, ...r });
      })
      .catch((err) => setState({ loading: false, success: false, message: parseError(err).message }));
  }, [search, navigate]);

  if (state.loading) return <Loading />;
  const paid = state.success && state.status === 'PAID';

  return (
    <div className="page">
      <div className="card stack center">
        <span className={`stat-icon tone-${paid ? 'success' : 'danger'}`}><Icon name={paid ? 'check' : 'alert'} size={28} /></span>
        <h1>{paid ? 'Thanh toán thành công' : 'Thanh toán không thành công'}</h1>
        {state.order_code && <p>Đơn <strong>#{state.order_code}</strong> · {formatVND(state.amount)}</p>}
        <p className="muted">
          {paid
            ? 'Nhà hàng đã nhận đơn và sẽ bắt đầu chế biến. Bạn có thể theo dõi trạng thái giao hàng GHN trong chi tiết đơn.'
            : state.response_code === '24'
              ? 'Bạn đã hủy giao dịch trên VNPAY. Đơn đã được hủy và các món đã được trả lại thực đơn.'
              : state.message || 'Giao dịch bị từ chối hoặc chữ ký không hợp lệ.'}
        </p>
        <div className="row-center">
          {state.order_id && <Link to={`/orders/${state.order_id}`} className="btn btn-primary">Xem đơn hàng</Link>}
          <Link to="/menu" className="btn btn-ghost">Tiếp tục đặt món</Link>
        </div>
      </div>
    </div>
  );
}
