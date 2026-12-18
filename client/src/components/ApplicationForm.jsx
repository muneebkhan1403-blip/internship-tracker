import { useState } from 'react';
import { getErrorMessage } from '../api/client.js';

export const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

// Modal form used for both "add" and "edit" (edit when `initial` is passed)
export default function ApplicationForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState({
    company: initial?.company || '',
    role: initial?.role || '',
    status: initial?.status || 'Applied',
    location: initial?.location || '',
    jobUrl: initial?.jobUrl || '',
    appliedDate: toDateInput(initial?.appliedDate) || toDateInput(new Date()),
    followUpDate: toDateInput(initial?.followUpDate),
    notes: initial?.notes || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      // empty followUpDate -> null so the server clears it
      await onSave({ ...form, followUpDate: form.followUpDate || null });
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="card modal" onSubmit={onSubmit} aria-label={initial ? 'Edit application' : 'Add application'}>
        <h2>{initial ? 'Edit application' : 'Add application'}</h2>
        {error && <div className="alert" role="alert">{error}</div>}

        <div className="grid-2">
          <label>
            Company *
            <input name="company" value={form.company} onChange={onChange} required maxLength={100} autoFocus />
          </label>
          <label>
            Role *
            <input name="role" value={form.role} onChange={onChange} required maxLength={100} />
          </label>
          <label>
            Status
            <select name="status" value={form.status} onChange={onChange}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Location
            <input name="location" value={form.location} onChange={onChange} maxLength={100} />
          </label>
          <label>
            Applied on
            <input name="appliedDate" type="date" value={form.appliedDate} onChange={onChange} />
          </label>
          <label>
            Follow up on
            <input name="followUpDate" type="date" value={form.followUpDate} onChange={onChange} />
          </label>
        </div>

        <label>
          Job posting URL
          <input name="jobUrl" type="url" placeholder="https://…" value={form.jobUrl} onChange={onChange} />
        </label>
        <label>
          Notes
          <textarea name="notes" rows={3} value={form.notes} onChange={onChange} maxLength={2000} />
        </label>

        <div className="row end">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
