import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePendingApis } from '../api/pending';

// Banner đầu trang: liệt kê các API trang này cần nhưng BE chưa triển khai
export default function PendingApiBanner() {
  const { pathname } = useLocation();
  const apis = usePendingApis(pathname);
  const [open, setOpen] = useState(true);

  if (apis.length === 0) return null;

  return (
    <div className="pending-api">
      <button type="button" className="pending-api-head" onClick={() => setOpen((o) => !o)}>
        <span>🚧 Trang này cần {apis.length} API chưa được triển khai – dữ liệu đang để trống</span>
        <span className="pending-api-toggle">{open ? 'Thu gọn' : 'Xem'}</span>
      </button>
      {open && (
        <ul className="pending-api-list">
          {apis.map((a) => (
            <li key={`${a.method} ${a.path}`}>
              <code className={`pending-api-method m-${a.method.toLowerCase()}`}>{a.method}</code>
              <code>/api/{a.path}</code>
              <span className="pending-api-service">{a.service}</span>
              {a.note && <small>{a.note}</small>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}