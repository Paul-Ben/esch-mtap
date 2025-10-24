# React Frontend Setup Guide

This guide walks through initializing a React frontend and connecting it to the existing Laravel backend. It covers project setup, environment configuration, API integration, authentication with Sanctum tokens, component architecture, and example usage scenarios to validate connectivity.

## Overview

- Backend: Laravel API with Sanctum and Super Admin endpoints
- Key endpoints (from `routes/api.php`):
  - `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
  - `GET /api/admin/tenants`, `GET /api/admin/tenants/{tenant}`, `POST /api/admin/tenants`, `PUT /api/admin/tenants/{tenant}`, `DELETE /api/admin/tenants/{tenant}`
  - `POST /api/admin/tenants/{tenant}/suspend`, `POST /api/admin/tenants/{tenant}/reactivate`
  - `POST /api/admin/users/{user}/roles`, `DELETE /api/admin/users/{user}/roles/{role}`
- Tenant resolution: the backend supports tenant resolution via header or subdomain. For local dev, we will send `X-Tenant` header with the tenant subdomain.

## Prerequisites

- Node.js `>= 18`
- npm `>= 9`
- Backend running locally (`php artisan serve` or via Valet) at `http://localhost:8000`
- Confirm backend health: `GET http://localhost:8000/api/health` ⇒ `{ "status": "ok" }`

## 1) Initialize the React Project

Use Vite to scaffold a React app.

```bash
# From the project root or your preferred directory
npm create vite@latest frontend -- --template react
cd frontend
npm install
```

Recommended dependencies:

```bash
npm install axios react-router-dom @tanstack/react-query
```

Optional (if you want forms/schema validation and state management):

```bash
npm install zod zustand
```

## 2) Environment Configuration

Create environment files for development and production in the React app (Vite uses `import.meta.env`).

- `frontend/.env.development`:

```env
VITE_API_URL=http://localhost:8000/api
VITE_TENANT=your-tenant-subdomain
```

- `frontend/.env.production` (adapt for your deployment):

```env
VITE_API_URL=https://your-api-host/api
VITE_TENANT=your-tenant-subdomain
```

Notes:
- If you use cookie-based Sanctum for an SPA, you’ll need `SANCTUM_STATEFUL_DOMAINS` and CORS configured server-side. This guide uses token-based auth with `Authorization: Bearer <token>` to keep setup simple.
- Ensure CORS in Laravel allows your frontend origin (default Vite dev server is `http://localhost:5173`). See `config/cors.php`.

## 3) API Client Setup (Axios)

Create a reusable Axios instance with `X-Tenant` and `Authorization` headers.

- `frontend/src/services/api.js`:

```js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Simple token store; you may prefer context or Zustand
let authToken = null;

export function setAuthToken(token) {
  authToken = token;
}

api.interceptors.request.use((config) => {
  // Tenant header for backend tenant resolution
  config.headers['X-Tenant'] = import.meta.env.VITE_TENANT;

  // Bearer token if available
  if (authToken) {
    config.headers['Authorization'] = `Bearer ${authToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response && err.response.status === 401) {
      // Auto-logout behavior could go here
      // e.g., redirect to /login or clear token
    }
    return Promise.reject(err);
  }
);

export default api;
```

## 4) Authentication Handling

Implement a simple auth utility to call backend endpoints and manage the token.

- `frontend/src/services/auth.js`:

```js
import api, { setAuthToken } from './api';

const TOKEN_KEY = 'auth_token';

export async function login(email, password) {
  const { data } = await api.post('/auth/login', { email, password });
  // Expecting Sanctum personal access token returned by backend
  const token = data.token;
  localStorage.setItem(TOKEN_KEY, token);
  setAuthToken(token);
  return data;
}

export async function logout() {
  try {
    await api.post('/auth/logout');
  } catch (_) {}
  localStorage.removeItem(TOKEN_KEY);
  setAuthToken(null);
}

export function bootstrapAuth() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) setAuthToken(token);
}

export async function me() {
  const { data } = await api.get('/auth/me');
  return data;
}
```

Initialize token on app start:

- `frontend/src/main.jsx`:

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { bootstrapAuth } from './services/auth';

bootstrapAuth();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
```

## 5) Routing and Protected Routes

Use `react-router-dom` with a simple protected route component.

- `frontend/src/routes/ProtectedRoute.jsx`:

```jsx
import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ isAuthenticated, children }) {
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}
```

- `frontend/src/App.jsx`:

```jsx
import { useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import TenantsPage from './pages/TenantsPage.jsx';
import { me } from './services/auth';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    me()
      .then(() => setIsAuthenticated(true))
      .catch(() => setIsAuthenticated(false));
  }, []);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/tenants"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <TenantsPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
```

## 6) Example Pages

Basic pages to validate connectivity and auth.

- `frontend/src/pages/LoginPage.jsx`:

```jsx
import { useState } from 'react';
import { login } from '../services/auth';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password);
      navigate('/tenants');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <form onSubmit={onSubmit}>
      <h1>Login</h1>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button type="submit">Login</button>
    </form>
  );
}
```

- `frontend/src/pages/TenantsPage.jsx`:

```jsx
import { useEffect, useState } from 'react';
import api from '../services/api';

export default function TenantsPage() {
  const [tenants, setTenants] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/admin/tenants')
      .then(({ data }) => setTenants(data.data || data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load tenants'));
  }, []);

  if (error) return <div style={{ color: 'red' }}>{error}</div>;

  return (
    <div>
      <h1>Tenants</h1>
      <ul>
        {tenants.map((t) => (
          <li key={t.id}>{t.name} ({t.status})</li>
        ))}
      </ul>
    </div>
  );
}
```

## 7) Suggested Folder Structure

```
frontend/
  src/
    components/
    pages/
      LoginPage.jsx
      TenantsPage.jsx
    routes/
      ProtectedRoute.jsx
    services/
      api.js
      auth.js
    hooks/
    context/
    utils/
    styles/
    App.jsx
    main.jsx
```

- `services/`: API clients and auth utilities
- `pages/`: Route-level components
- `components/`: Reusable UI components
- `routes/`: Routing helpers like protected routes
- `context/` or `hooks/`: Global app state/auth patterns

## 8) Running, Building, and Debugging

- Development server:

```bash
npm run dev
```

- Production build:

```bash
npm run build
```

- Preview production build locally:

```bash
npm run preview
```

Debugging tips:
- Check network requests in the browser devtools; confirm `Authorization` and `X-Tenant` headers are present.
- Backend logs: `storage/logs/laravel.log`
- CORS errors typically indicate missing origin in `config/cors.php` or incorrect `VITE_API_URL`.
- 401/403 responses can indicate missing/expired token, suspended tenant, or insufficient permissions.

## 9) Validating Backend Connectivity (Usage Scenarios)

Use these flows to confirm frontend ↔ backend integration:

1. Login
   - Submit email/password via `POST /api/auth/login`.
   - Verify `auth_token` is stored and subsequent requests include `Authorization: Bearer <token>`.
   - Call `GET /api/auth/me` and confirm it returns the user.

2. Tenants (Super Admin)
   - Visit Tenants page ⇒ `GET /api/admin/tenants` should return a list.
   - If logged in as non-super admin, expect `403`.

3. Role Assignment (Super Admin)
   - Attach: `POST /api/admin/users/{userId}/roles` with `{ role_id }` ⇒ should return updated roles list.
   - Detach: `DELETE /api/admin/users/{userId}/roles/{roleId}` ⇒ verify removal.
   - If role tenant mismatches user tenant (non-global role), expect validation error.

4. Tenant Suspension / Reactivation (Super Admin)
   - Suspend: `POST /api/admin/tenants/{tenantId}/suspend` ⇒ backend revokes all tokens; next requests should 401.
   - Attempt login while suspended ⇒ expect error.
   - Reactivate: `POST /api/admin/tenants/{tenantId}/reactivate` ⇒ login should succeed again.

## 10) Troubleshooting

- "Network Error" from Axios: check `VITE_API_URL` and server is reachable.
- 401 after a successful login: verify token storage and `setAuthToken()` call; ensure `X-Tenant` header matches the user’s tenant.
- 403 on admin endpoints: your user likely lacks Super Admin privileges.
- CORS blocked: update `config/cors.php` and ensure your frontend origin is allowed; restart backend if needed.
- Suspended tenant behavior: tokens revoked; you must login again after reactivation.

## 11) Optional Enhancements

- Use React Query (@tanstack/react-query) for caching and auto-refetching.
- Centralized AuthContext for a cleaner authentication state model.
- UI library (e.g., Tailwind, MUI) for faster scaffolding.
- OpenAPI specification and codegen for typed API clients.

---

With this setup, you can quickly spin up a React UI, authenticate against the Laravel backend using Sanctum tokens, and exercise the Super Admin tenant and role management APIs from the browser.