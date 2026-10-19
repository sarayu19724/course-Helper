import axios from 'axios';
import { clearSession } from './session.mjs';
export const api = axios.create({ baseURL: (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, ''), timeout: 30000 });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('jwtToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/') &&
      error.config?.headers?.Authorization === `Bearer ${localStorage.getItem('jwtToken')}`) {
    clearSession(localStorage);
    window.dispatchEvent(new Event('auth-change'));
  }
  return Promise.reject(error);
});
export const errorMessage = error => error.response?.data?.error || 'Unable to reach the server. Check that the backend is running and try again.';
