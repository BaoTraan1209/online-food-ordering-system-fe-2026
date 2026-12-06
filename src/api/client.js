import axios from 'axios';
import { tokenStorage } from '../utils/storage';

// Mọi request đi qua api-gateway: /api/{service}/...
const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: { Accept: 'application/json' },
});

client.interceptors.request.use((config) => {
  const auth = tokenStorage.get();
  if (auth?.token) config.headers.Authorization = `Bearer ${auth.token}`;
  return config;
});

// Khi token hết hạn / bị thu hồi → báo cho AuthContext đăng xuất
let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

client.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthForm = url.includes('auth/login') || url.includes('auth/register');
    if (status === 401 && !isAuthForm && onUnauthorized) onUnauthorized();
    return Promise.reject(error);
  }
);

/**
 * Chuẩn hóa lỗi từ Laravel:
 *  - 422: { message, errors: { field: [msg] } }
 *  - khác: { message }
 */
export function parseError(error) {
  // API BE chưa triển khai (src/api/pending.js)
  if (error?.isPending) {
    return { status: 501, message: error.message, errors: {}, code: 'NOT_IMPLEMENTED' };
  }
  // Lỗi kiểm tra phía FE (vd: hệ thống chỉ có 1 nhà hàng)
  if (error?.isClient) {
    return { status: error.status || 422, message: error.message, errors: {}, code: error.code };
  }
  if (!error.response) {
    return { message: 'Không kết nối được tới máy chủ. Kiểm tra lại docker / api-gateway.', errors: {} };
  }
  const { status, data } = error.response;
  const errors = {};
  if (data?.errors) {
    Object.entries(data.errors).forEach(([field, msgs]) => {
      errors[field] = Array.isArray(msgs) ? msgs[0] : msgs;
    });
  }
  let message = data?.message;
  if (status === 429) message = 'Bạn thao tác quá nhanh, vui lòng thử lại sau 1 phút.';
  if (!message) message = `Có lỗi xảy ra (HTTP ${status}).`;
  return { status, message, errors, code: data?.code, details: data?.details };
}

export default client;