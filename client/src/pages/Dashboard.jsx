import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ApplicationCard from '../components/ApplicationCard.jsx';
import ApplicationForm, { STATUSES } from '../components/ApplicationForm.jsx';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({ status: '', search: '', sort: 'newest' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, app = edit

  const load = useCallback(async () => {
    setError('');
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const [list, st] = await Promise.all([
        api.get('/applications', { params }),
        api.get('/applications/stats'),
      ]);
      setApplications(list.data.applications);
      setStats(st.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Debounce so we don't hit the API on every keystroke in the search box
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const save = async (data) => {
    if (editing?._id) await api.put(`/applications/${editing._id}`, data);
    else await api.post('/applications', data);
    setEditing(null);
    await load();
  };

  const remove = async (app) => {
    if (!window.confirm(`Delete your application to ${app.company}?`)) return;
    try {
      await api.delete(`/applications/${app._id}`);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const changeStatus = async (app, status) => {
    try {
      await api.put(`/applications/${app._id}`, { status });
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const setFilter = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  return (
    <div className="container">
      <header className="topbar row between">
        <h1>Internship Tracker</h1>
        <div className="row">
          <span className="muted small">Hi, {user.name}</span>
          <button className="btn small-btn" onClick={logout}>Log out</button>
        </div>
      </header>

      {stats && (
        <section className="stats" aria-label="Application summary">
          <div className="stat"><strong>{stats.total}</strong><span>Total</span></div>
          {STATUSES.map((s) => (
            <button
              key={s}
              className={`stat clickable ${filters.status === s ? 'active' : ''}`}
              onClick={() => setFilters({ ...filters, status: filters.status === s ? '' : s })}
            >
              <strong>{stats.stats[s]}</strong><span>{s}</span>
            </button>
          ))}
        </section>
      )}

      <section className="toolbar row">
        <input
          type="search"
          placeholder="Search company or role…"
          value={filters.search}
          onChange={setFilter('search')}
          aria-label="Search"
        />
        <select value={filters.status} onChange={setFilter('status')} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.sort} onChange={setFilter('sort')} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="company">Company A–Z</option>
        </select>
        <button className="btn primary" onClick={() => setEditing({})}>+ Add application</button>
      </section>

      {error && <div className="alert" role="alert">{error}</div>}

      {loading ? (
        <p className="center-text">Loading…</p>
      ) : applications.length === 0 ? (
        <p className="center-text muted">
          {filters.status || filters.search ? 'No applications match your filters.' : 'No applications yet. Add your first one!'}
        </p>
      ) : (
        <section className="list">
          {applications.map((a) => (
            <ApplicationCard key={a._id} app={a} onEdit={setEditing} onDelete={remove} onStatusChange={changeStatus} />
          ))}
        </section>
      )}

      {editing && (
        <ApplicationForm initial={editing._id ? editing : null} onSave={save} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
