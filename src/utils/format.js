// 89000 → "89.000đ"
export const formatVND = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;

// Bỏ dấu tiếng Việt để tìm kiếm: "Cá Hồi" → "ca hoi"
export const normalize = (str = '') =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .trim();

// Lời chào theo giờ
export const greeting = (date = new Date()) => {
  const h = date.getHours();
  if (h < 11) return 'Chào buổi sáng';
  if (h < 14) return 'Chào buổi trưa';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
};

// "14:05 · 24/11/2026"
export const formatDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())} · ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
};

// "5 phút trước"
export const timeAgo = (iso, now = Date.now()) => {
  if (!iso) return '';
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (m < 1) return 'vừa xong';
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  return `${Math.floor(h / 24)} ngày trước`;
};

// Số phút đã trôi qua (dùng cho bếp)
export const minutesSince = (iso, now = Date.now()) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));

export const formatQty = (n) => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 });
