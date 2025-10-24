import api, { setAuthToken, setTenantId } from './api';

export async function login(email, password) {
  const { data } = await api.post('/auth/login', { email, password });
  const token = data.token;
  const user = data.user;
  setAuthToken(token);
  setTenantId(user?.tenant_id || null);
  localStorage.setItem('auth_token', token);
  localStorage.setItem('user', JSON.stringify(user));
  if (user?.tenant_id) {
    localStorage.setItem('tenant_id', String(user.tenant_id));
  } else {
    localStorage.removeItem('tenant_id');
  }
  return { token, user };
}

export function logout() {
  setAuthToken(null);
  setTenantId(null);
  localStorage.removeItem('auth_token');
  localStorage.removeItem('user');
  localStorage.removeItem('tenant_id');
}

export async function me() {
  const { data } = await api.get('/auth/me');
  return data;
}

export function bootstrapAuth() {
  const token = localStorage.getItem('auth_token');
  const rawUser = localStorage.getItem('user');
  const tenantId = localStorage.getItem('tenant_id');
  if (token) setAuthToken(token);
  if (tenantId) setTenantId(tenantId);
  return rawUser ? JSON.parse(rawUser) : null;
}

export async function register(payload) {
  const { data } = await api.post('/auth/register', payload);
  const token = data.token;
  const user = data.user;
  if (token) setAuthToken(token);
  setTenantId(user?.tenant_id || null);
  if (token) localStorage.setItem('auth_token', token);
  if (user) localStorage.setItem('user', JSON.stringify(user));
  if (user?.tenant_id) {
    localStorage.setItem('tenant_id', String(user.tenant_id));
  } else {
    localStorage.removeItem('tenant_id');
  }
  return { token, user };
}