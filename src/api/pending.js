import { useSyncExternalStore } from 'react';

// ============================================================
// API CHƯA TRIỂN KHAI
// Service nào BE chưa làm thì FE gọi các hàm dưới đây thay vì gọi API thật:
//   • pendingRead(...)  – API lấy dữ liệu: trả dữ liệu RỖNG để khung giao diện vẫn hiện đủ
//   • pendingWrite(...) – API thao tác (bấm nút): báo lỗi "Cần triển khai API ..."
// Mọi API chưa có đều được ghi lại → banner đầu trang liệt kê cho nhóm BE biết cần làm gì.
// Khi BE làm xong: thay hàm pending... bằng lời gọi client.get/post/... như src/api/auth.js
// ============================================================

const calls = new Map(); // key "METHOD path" → { method, path, service, note, pages: Set }
const listeners = new Set();
let snapshot = [];

function record(method, path, service, note) {
  const key = `${method} ${path}`;
  const page = window.location.pathname;
  const item = calls.get(key) || { method, path, service, note, pages: new Set() };
  if (item.pages.has(page)) return;
  item.pages.add(page);
  calls.set(key, item);
  snapshot = [...calls.values()].map((c) => ({ ...c, pages: [...c.pages] }));
  listeners.forEach((fn) => fn());
}

export class PendingApiError extends Error {
  constructor(method, path, service) {
    super(`Cần triển khai API: ${method} /api/${path} (${service}).`);
    this.isPending = true;
    this.endpoint = `${method} /api/${path}`;
    this.service = service;
  }
}

/** API đọc dữ liệu chưa có → ghi lại + trả dữ liệu rỗng (fallback) */
export function pendingRead(method, path, service, fallback, note = '') {
  record(method, path, service, note);
  return Promise.resolve(typeof fallback === 'function' ? fallback() : fallback);
}

/** API thao tác chưa có → ghi lại + báo lỗi để người dùng thấy ngay */
export function pendingWrite(method, path, service, note = '') {
  record(method, path, service, note);
  return Promise.reject(new PendingApiError(method, path, service));
}

/** Danh sách API chưa có mà trang hiện tại đã gọi (dùng cho banner) */
export function usePendingApis(pathname) {
  const all = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => snapshot
  );
  return all.filter((c) => c.pages.includes(pathname));
}