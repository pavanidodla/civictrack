import api from './axios.js';

export const authApi = {
  login: (body) => api.post('/auth/login', body),
  register: (body) => api.post('/auth/register', body),
  me: () => api.get('/auth/me'),
};

export const issueApi = {
  create: (fd) => api.post('/issues', fd),
  list: (params) => api.get('/issues', { params }),
  mine: (params) => api.get('/issues/my-issues', { params }),
  nearby: (params) => api.get('/issues/nearby', { params }),
  queue: () => api.get('/issues/queue'),
  support: (id) => api.post(`/issues/${id}/support`),
  confirm: (id, rating) => api.patch(`/issues/${id}/confirm`, { rating }),
  stats: () => api.get('/issues/stats'),
  map: (params) => api.get('/issues/map', { params }),
  recentUpdates: () => api.get('/issues/updates/recent'),
  get: (id) => api.get(`/issues/${id}`),
  timeline: (id) => api.get(`/issues/${id}/timeline`),
  update: (id, fd) => api.put(`/issues/${id}`, fd),
  remove: (id) => api.delete(`/issues/${id}`),
  setStatus: (id, fd) => api.patch(`/issues/${id}/status`, fd),
  assign: (id, body) => api.patch(`/issues/${id}/assign`, body),
};

export const departmentApi = {
  list: () => api.get('/departments'),
  create: (body) => api.post('/departments', body),
  update: (id, body) => api.put(`/departments/${id}`, body),
  remove: (id) => api.delete(`/departments/${id}`),
};

export const userApi = {
  list: (params) => api.get('/users', { params }),
  create: (body) => api.post('/users', body),
  update: (id, body) => api.put(`/users/${id}`, body),
  remove: (id) => api.delete(`/users/${id}`),
};

export const categoryApi = {
  list: () => api.get('/categories'),
  create: (body) => api.post('/categories', body),
  update: (id, body) => api.put(`/categories/${id}`, body),
  remove: (id) => api.delete(`/categories/${id}`),
};