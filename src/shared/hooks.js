import { useCallback, useEffect, useRef, useState } from 'react';
import { parseError } from '../api/client';

const LIVE_INTERVAL = 15000; // tự tải lại mỗi 15 giây

/**
 * Tải dữ liệu từ API + tự tải lại định kỳ (live) → màn hình bếp, quản lý, shipper luôn mới.
 *   const { data, loading, error, reload } = useData(() => listOrders({ status }), [status]);
 *   live: false → chỉ tải 1 lần (trang hồ sơ, form…)
 */
export function useData(fetcher, deps = [], { live = true, initial = null } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;

  const reload = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      setData(await fetchRef.current());
      setError('');
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') reload(true); // tab ẩn thì không gọi
    }, LIVE_INTERVAL);
    return () => clearInterval(t);
  }, [live, reload]);

  return { data, loading, error, reload, setData };
}

/**
 * Chạy 1 thao tác (bấm nút) với trạng thái đang xử lý + toast kết quả
 *   const [busy, run] = useAction(showToast);
 *   run(() => confirmOrder(id), 'Đã xác nhận đơn.');
 */
export function useAction(showToast) {
  const [busy, setBusy] = useState(null);
  const run = useCallback(
    async (fn, successMsg, key = true) => {
      setBusy(key);
      try {
        const result = await fn();
        if (successMsg) showToast?.(typeof successMsg === 'function' ? successMsg(result) : successMsg);
        return result;
      } catch (err) {
        showToast?.(parseError(err).message, 'error');
        return undefined;
      } finally {
        setBusy(null);
      }
    },
    [showToast]
  );
  return [busy, run];
}

// Đồng hồ cập nhật mỗi 30 giây (hiển thị "5 phút trước")
export function useNow(interval = 30000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}