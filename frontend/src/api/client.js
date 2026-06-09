// ============================================================
// Central axios instance. Automatically attaches the JWT token
// (stored in localStorage) to every request, and redirects to
// /login if the server says the token is invalid/expired.
// ============================================================

import axios from 'axios';

// In dev, VITE_API_URL is empty -> '/api' is proxied to localhost:5000.
// In production, set VITE_API_URL to your backend URL (e.g.
// https://wholesale-store-api.up.railway.app) so calls hit the live API.
const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
});

// Attach token on every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, clear session and bounce to login.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response && err.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
