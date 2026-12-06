import client from './client';

// Chỉ admin – auth-service, prefix "users" và "roles"
export const usersApi = {
  // params: { search, role, status, page } → { data: [], meta: { current_page, last_page, per_page, total, from, to } }
  // BE trả meta không có from / to → tự tính để hiện "1–15 / 40"
  list: (params) =>
    client.get('/users', { params }).then(({ data: res }) => {
      const m = res.meta;
      const from = res.data.length ? (m.current_page - 1) * m.per_page + 1 : 0;
      return { data: res.data, meta: { ...m, from, to: from ? from + res.data.length - 1 : 0 } };
    }),

  get: (id) => client.get(`/users/${id}`).then((r) => r.data.data),

  // { name, email, phone, password, role }
  create: (payload) => client.post('/users', payload).then((r) => r.data.data),

  updateRole: (id, role) => client.put(`/users/${id}/role`, { role }).then((r) => r.data.data),

  // status: 'active' | 'locked'
  updateStatus: (id, status) => client.patch(`/users/${id}/status`, { status }).then((r) => r.data.data),
};

export const rolesApi = {
  list: () => client.get('/roles').then((r) => r.data.data),
};
