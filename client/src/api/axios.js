import axios from 'axios';

// VITE_API_URL is read when the app is BUILT, so set it on your host and then redeploy.
// A trailing slash or a missing "/api" is corrected here. localhost is used only in development.
const rawUrl = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).trim();
const baseURL = rawUrl.replace(/\/+$/, '').replace(/\/api$/, '') + '/api';

if (import.meta.env.PROD && !rawUrl) {
  console.error('VITE_API_URL is not set. Add your backend URL on the frontend host and redeploy.');
}

const api = axios.create({ baseURL });

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token is rejected, clear it and send the user to the login page
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.includes('/auth/login')) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const getErrorMessage = (err) => err.response?.data?.errors?.[0]?.message || err.response?.data?.message || err.message || 'Something went wrong';
export const getFieldErrors = (err) =>
  Object.fromEntries((err.response?.data?.errors || []).map((e) => [e.field, e.message]));

export default api;
