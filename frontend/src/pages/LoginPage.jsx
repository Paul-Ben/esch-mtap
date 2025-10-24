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
      const { user } = await login(email, password);
      const slugs = Array.isArray(user?.roles) ? user.roles.map(r => r.slug) : [];
      const isSuperAdmin = slugs.includes('super-admin') && !user?.tenant_id;
      const isInstitutionAdmin = slugs.includes('institution-admin');
      if (isSuperAdmin) {
        navigate('/admin/dashboard');
      } else if (isInstitutionAdmin) {
        navigate('/institution/dashboard');
      } else {
        navigate('/user/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <form onSubmit={onSubmit} style={{ maxWidth: 320, margin: '2rem auto' }}>
      <h1>Login</h1>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <div style={{ display: 'grid', gap: 12 }}>
        <input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit">Login</button>
      </div>
    </form>
  );
}