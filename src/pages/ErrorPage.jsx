import { Link } from 'react-router-dom';

export default function ErrorPage({ code = 404, message = 'Không tìm thấy trang.' }) {
  return (
    <div className="error-page">
      <span className="error-code">{code}</span>
      <p>{message}</p>
      <Link to="/" className="btn btn-primary">
        Về trang chủ
      </Link>
    </div>
  );
}
