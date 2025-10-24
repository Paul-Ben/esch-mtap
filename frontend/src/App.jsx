import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import TenantsPage from './pages/TenantsPage.jsx';
import { me } from './services/auth';
import SuperAdminDashboard from './pages/SuperAdminDashboard.jsx';
import TenantsAdminPage from './pages/TenantsAdminPage.jsx';
import TenantDetailsPage from './pages/TenantDetailsPage.jsx';
import RegistrationPage from './pages/RegistrationPage.jsx';
import InstitutionAdminDashboard from './pages/InstitutionAdminDashboard.jsx';
import UserDashboard from './pages/UserDashboard.jsx';
import InstitutionUsersPage from './pages/InstitutionUsersPage.jsx';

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
      <Route path="/register" element={<RegistrationPage />} />
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="/institution/dashboard" element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <InstitutionAdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/institution/users" element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <InstitutionUsersPage />
          </ProtectedRoute>
        } />
      <Route
        path="/user/dashboard"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <UserDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/tenants"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <TenantsAdminPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/tenants/:id"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <TenantDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tenants"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <TenantsPage />
          </ProtectedRoute>
        }
      />
      <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="*" element={<LoginPage />} />
    </Routes>
  );
}
