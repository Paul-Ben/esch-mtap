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
    <div style={{ maxWidth: 640, margin: '2rem auto' }}>
      <h1>Tenants</h1>
      <ul>
        {tenants.map((t) => (
          <li key={t.id}>{t.name} ({t.status})</li>
        ))}
      </ul>
    </div>
  );
}