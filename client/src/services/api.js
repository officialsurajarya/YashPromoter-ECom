import axios from 'axios';

const getGuestSessionId = () => {
  let sid = localStorage.getItem('nexapulse_session_id');
  if (!sid) {
    sid = 'np_' + Math.random().toString(36).substring(2, 14) + Date.now().toString(36);
    localStorage.setItem('nexapulse_session_id', sid);
  }
  return sid;
};

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const baseURL = rawApiUrl
  ? rawApiUrl.endsWith('/api')
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : '/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nexapulse_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['x-session-id'] = getGuestSessionId();
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message || error.message || 'An unexpected error occurred';
    return Promise.reject({ ...error, userMessage: message });
  }
);

export const formatINR = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
};

export default api;
