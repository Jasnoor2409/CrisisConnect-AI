/**
 * AdminDashboard.jsx — CrisisConnect AI
 *
 * Admin Panel:
 *   - Real-time MongoDB platform statistics (users by role, incidents by status/severity/category)
 *   - Manage Incidents tab & link to dedicated /admin/incidents page
 *   - Manage Users tab & link to dedicated /admin/users page
 */

import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboard } from '../services/adminService.js';
import UserManagementPanel from '../components/UserManagementPanel.jsx';
import IncidentManagementPanel from '../components/IncidentManagementPanel.jsx';

const SEVERITY_COLOR = {
  Critical: '#A52A3A', High: '#641E2B', Medium: '#8A5D00', Low: '#193B63',
};
const STATUS_COLOR = {
  reported: '#A52A3A', assigned: '#193B63', in_progress: '#8A5D00',
  resolved: '#1F6E43', dismissed: '#534D55',
};

const StatCard = ({ icon, label, value, sub, color = 'var(--color-primary)' }) => (
  <div style={{
    background: 'var(--color-bg-elevated)',
    border: '1px solid var(--color-bg-border)',
    borderRadius: 14, padding: '1.3rem 1.5rem',
    display: 'flex', flexDirection: 'column', gap: '0.3rem',
  }}>
    <div style={{ fontSize: '1.5rem' }}>{icon}</div>
    <div style={{ fontSize: '1.9rem', fontWeight: 800, color }}>{value ?? 0}</div>
    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-primary)' }}>{label}</div>
    {sub && <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{sub}</div>}
  </div>
);

const BarChart = ({ data, colorMap, title }) => {
  const max = Math.max(1, ...Object.values(data));
  return (
    <div style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-bg-border)', borderRadius: 14, padding: '1.3rem 1.5rem' }}>
      <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '1rem', letterSpacing: '0.06em' }}>
        {title}
      </div>
      {Object.entries(data).sort((a, b) => b[1] - a[1]).map(([key, count]) => (
        <div key={key} style={{ marginBottom: '0.7rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem', fontSize: '0.8rem' }}>
            <span style={{ color: 'var(--color-text-secondary)', textTransform: 'capitalize' }}>{key.replace('_', ' ')}</span>
            <span style={{ fontWeight: 600, color: colorMap?.[key] ?? 'var(--color-primary)' }}>{count}</span>
          </div>
          <div style={{ background: 'var(--color-bg-border)', borderRadius: 99, height: 6 }}>
            <div style={{
              width: `${(count / max) * 100}%`,
              height: '100%',
              background: colorMap?.[key] ?? 'var(--color-secondary)',
              borderRadius: 99,
              transition: 'width 0.5s ease',
            }} />
          </div>
        </div>
      ))}
    </div>
  );
};

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'incidents' | 'users'

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const data = await getAdminDashboard();
      setStats(data.stats);
    } catch (err) {
      setStatsError(err.response?.data?.message ?? 'Failed to load statistics.');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const tabStyle = (tab) => ({
    background: activeTab === tab ? 'rgba(25,59,99,0.10)' : 'transparent',
    border: activeTab === tab ? '1px solid rgba(25,59,99,0.35)' : '1px solid transparent',
    color: activeTab === tab ? '#193B63' : 'var(--color-text-muted)',
    borderRadius: 8, padding: '0.5rem 1.2rem',
    cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem',
    transition: 'all 0.2s',
  });

  return (
    <div style={{ padding: '2rem', maxWidth: 1200, margin: '0 auto', animation: 'fadeIn 0.3s ease' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 700, color: 'var(--color-brand)', marginBottom: '0.4rem' }}>
            🛡️ Admin Dashboard
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.95rem' }}>
            Platform-wide oversight — incidents, users, and system health.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          <Link
            to="/admin/incidents"
            style={{
              background: '#A52A3A',
              color: '#FFFFFF',
              borderRadius: 8,
              padding: '0.5rem 1rem',
              fontWeight: 700,
              fontSize: '0.85rem',
              textDecoration: 'none',
            }}
          >
            Manage Incidents →
          </Link>
          <Link
            to="/admin/users"
            style={{
              background: '#193B63',
              color: '#FFFFFF',
              borderRadius: 8,
              padding: '0.5rem 1rem',
              fontWeight: 700,
              fontSize: '0.85rem',
              textDecoration: 'none',
            }}
          >
            Manage Users →
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <button style={tabStyle('overview')} onClick={() => setActiveTab('overview')}>📊 Overview</button>
        <button style={tabStyle('incidents')} onClick={() => setActiveTab('incidents')}>🚨 Manage Incidents</button>
        <button style={tabStyle('users')} onClick={() => setActiveTab('users')}>👤 Manage Users</button>
      </div>

      {/* ── OVERVIEW TAB ── */}
      {activeTab === 'overview' && (
        <>
          {statsLoading && !stats ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-secondary)' }}>⏳ Loading statistics…</div>
          ) : statsError ? (
            <div style={{ background: 'rgba(165,42,58,0.10)', border: '1px solid rgba(165,42,58,0.38)', borderRadius: 10, padding: '1rem 1.5rem', color: '#A52A3A' }}>{statsError}</div>
          ) : stats ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                <StatCard icon="👤" label="Total Users" value={stats.users?.total ?? 0} color="#193B63" />
                <StatCard icon="🏘️" label="Total Citizens" value={stats.users?.citizens ?? stats.users?.byRole?.citizen ?? 0} color="#29252A" />
                <StatCard icon="🚑" label="Total Responders" value={stats.users?.responders ?? stats.users?.byRole?.responder ?? 0} color="#193B63" />
                <StatCard icon="🛡️" label="Total Admins" value={stats.users?.admins ?? stats.users?.byRole?.admin ?? 0} color="#641E2B" />
                <StatCard icon="🚨" label="Total Incidents" value={stats.incidents?.total ?? 0} color="#A52A3A" />
                <StatCard icon="✅" label="Resolved Today" value={stats.incidents?.resolvedToday ?? 0} color="#1F6E43" />
                <StatCard icon="🔴" label="Open Incidents" value={(stats.incidents?.byStatus?.reported ?? 0) + (stats.incidents?.byStatus?.assigned ?? 0) + (stats.incidents?.byStatus?.in_progress ?? 0)} color="#8A5D00" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                {Object.keys(stats.incidents?.byStatus ?? {}).length > 0 && (
                  <BarChart title="INCIDENTS BY STATUS" data={stats.incidents.byStatus} colorMap={STATUS_COLOR} />
                )}
                {Object.keys(stats.incidents?.bySeverity ?? {}).length > 0 && (
                  <BarChart title="INCIDENTS BY SEVERITY" data={stats.incidents.bySeverity} colorMap={SEVERITY_COLOR} />
                )}
                {Object.keys(stats.incidents?.byCategory ?? {}).length > 0 && (
                  <BarChart title="INCIDENTS BY CATEGORY" data={stats.incidents.byCategory} colorMap={{}} />
                )}
                {Object.keys(stats.users?.byRole ?? {}).length > 0 && (
                  <BarChart title="USERS BY ROLE" data={stats.users.byRole} colorMap={{ admin: '#641E2B', responder: '#193B63', citizen: '#8A5D00' }} />
                )}
              </div>
            </>
          ) : null}
        </>
      )}

      {/* ── MANAGE INCIDENTS TAB ── */}
      {activeTab === 'incidents' && (
        <IncidentManagementPanel onIncidentsChanged={fetchStats} />
      )}

      {/* ── MANAGE USERS TAB ── */}
      {activeTab === 'users' && (
        <UserManagementPanel onUsersChanged={fetchStats} />
      )}
    </div>
  );
}
