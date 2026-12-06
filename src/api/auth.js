import client from './client';

// auth-service – qua gateway prefix "auth"
// Mọi response có dạng { code, success, data, msg, time } → dữ liệu thật nằm ở r.data.data
export const authApi = {
  // { email, password } → { access_token, token_type, expires_in, user }
  login: (payload) => client.post('/auth/login', payload).then((r) => r.data.data),

  // { name, email, phone, password, password_confirmation }
  register: (payload) => client.post('/auth/register', payload).then((r) => r.data.data),

  logout: () => client.post('/auth/logout').then((r) => r.data),

  // { id, name, email, phone, role, role_name, status }
  me: () => client.get('/auth/me').then((r) => r.data.data),

  // { name?, phone? }
  updateProfile: (payload) => client.put('/auth/profile', payload).then((r) => r.data.data),

  // { current_password, password, password_confirmation } → token mới
  changePassword: (payload) => client.put('/auth/password', payload).then((r) => r.data.data),
};
