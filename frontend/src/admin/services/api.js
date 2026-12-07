import axios from 'axios';

const envApiUrl = import.meta.env.VITE_API_URL;
const API_BASE =
  !import.meta.env.DEV && envApiUrl?.includes('localhost')
    ? '/api/v1'
    : envApiUrl || (import.meta.env.DEV ? 'http://localhost:5000/api/v1' : '/api/v1');

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const csrf = getCookie('csrfToken');
  if (csrf && ['post', 'put', 'patch', 'delete'].includes(config.method)) {
    config.headers['x-csrf-token'] = csrf;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry && !original.url.includes('/auth/')) {
      original._retry = true;
      try {
        const refreshRes = await axios.post(`${API_BASE}/auth/refresh`, {}, { withCredentials: true });
        const nextToken = refreshRes.data?.data?.accessToken;
        if (nextToken) {
          localStorage.setItem('admin_access_token', nextToken);
          original.headers.Authorization = `Bearer ${nextToken}`;
        }
        return api(original);
      } catch {
        localStorage.removeItem('admin_access_token');
      }
    }
    return Promise.reject(err);
  }
);
