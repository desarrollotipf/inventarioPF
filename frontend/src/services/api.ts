import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3002/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('inventarios_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('inventarios_token');
      localStorage.removeItem('inventarios_user');
      if (
        window.location.pathname !== '/login' &&
        !window.location.pathname.startsWith('/solicitudes')
      ) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
