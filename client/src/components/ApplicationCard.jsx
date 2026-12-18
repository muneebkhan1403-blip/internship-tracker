import { STATUSES } from './ApplicationForm.jsx';

const fmt = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : null);

// True when a follow-up is due today or earlier and the application is still open
const isFollowUpDue = (app) =>
  app.followUpDate && !['Offer', 'Rejected'].includes(app.status) && new Date(app.followUpDate) <= new Date();

export default function ApplicationCard({ app, onEdit, onDelete, onStatusChange }) {
  return (
    <article className="card app-card">
      <header className="row between">
        <div>
          <h3>{app.company}</h3>
          <p className="muted">{app.role}{app.location ? ` · ${app.location}` : ''}</p>
        </div>
        <span className={`badge ${app.status.toLowerCase()}`}>{app.status}</span>
      </header>

      <p className="small muted">
        Applied {fmt(app.appliedDate)}
        {app.followUpDate && (
          <span className={isFollowUpDue(app) ? 'due' : ''}> · Follow up {fmt(app.followUpDate)}{isFollowUpDue(app) ? ' (due)' : ''}</span>
        )}
      </p>

      {app.notes && <p className="notes">{app.notes}</p>}
      {app.jobUrl && <a href={app.jobUrl} target="_blank" rel="noreferrer noopener" className="small">View posting ↗</a>}

      <footer className="row between">
        <select
          aria-label={`Change status for ${app.company}`}
          value={app.status}
          onChange={(e) => onStatusChange(app, e.target.value)}
        >
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <div className="row">
          <button className="btn small-btn" onClick={() => onEdit(app)}>Edit</button>
          <button className="btn small-btn danger" onClick={() => onDelete(app)}>Delete</button>
        </div>
      </footer>
    </article>
  );
}
