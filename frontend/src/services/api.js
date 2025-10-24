import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

let authToken = null;
let activeTenantId = null;

export function setAuthToken(token) {
  authToken = token;
}

export function setTenantId(id) {
  activeTenantId = id || null;
}

api.interceptors.request.use((config) => {
  // Prefer runtime tenant ID set after login/bootstrap
  if (activeTenantId) {
    config.headers['X-Tenant-ID'] = activeTenantId;
  } else if (import.meta.env.VITE_TENANT) {
    // Fallback: accept either numeric id or subdomain; backend supports subdomain via host
    // If you use subdomain deployments, prefer host-based tenant resolution instead of header
    config.headers['X-Tenant-ID'] = import.meta.env.VITE_TENANT;
  }
  if (authToken) {
    config.headers['Authorization'] = `Bearer ${authToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    return Promise.reject(err);
  }
);

export default api;