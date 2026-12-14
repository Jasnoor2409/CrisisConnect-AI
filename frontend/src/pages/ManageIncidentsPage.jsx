import { Link } from 'react-router-dom';
import IncidentManagementPanel from '../components/IncidentManagementPanel.jsx';

export default function ManageIncidentsPage() {
  return (
    <div style={{ padding: '2rem', maxWidth: 1200, margin: '0 auto', animation: 'fadeIn 0.3s ease' }}>
      <div
        style={{
          marginBottom: '1.75rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 700, color: 'var(--color-brand)', marginBottom: '0.35rem' }}>
            🚨 Manage Incidents
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem' }}>
            Review all reported emergencies, monitor status progression, assign responders, and update statuses.
          </p>
        </div>

        <Link
          to="/admin"
          style={{
            background: 'var(--color-bg-elevated)',
            border: '1px solid var(--color-navy)',
            borderRadius: 8,
            padding: '0.5rem 1rem',
            color: 'var(--color-navy)',
            fontSize: '0.85rem',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          ← Back to Admin Dashboard
        </Link>
      </div>

      <IncidentManagementPanel />
    </div>
  );
}
