// Lưu token: "Ghi nhớ đăng nhập" → localStorage, không thì sessionStorage (đóng tab là mất)
const KEY = 'sk_auth';

export const tokenStorage = {
  get() {
    const raw = localStorage.getItem(KEY) || sessionStorage.getItem(KEY);
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (data.expires_at && Date.now() > data.expires_at) {
        this.clear();
        return null;
      }
      return data;
    } catch {
      this.clear();
      return null;
    }
  },

  // payload = response của login/register/changePassword
  save({ access_token, expires_in }, remember) {
    const data = {
      token: access_token,
      expires_at: expires_in ? Date.now() + expires_in * 1000 : null,
      remember: !!remember,
    };
    this.clear();
    (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(data));
  },

  // Cập nhật token mới (vd sau đổi mật khẩu) nhưng giữ nguyên lựa chọn ghi nhớ
  replace(payload) {
    const current = this.get();
    this.save(payload, current?.remember);
  },

  clear() {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  },
};
