import { useState, type ChangeEvent, type FormEvent } from 'react';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { Empty, ErrorBox, Spinner } from '../components/Feedback';
import { Field, Modal, StatusBadge } from '../components/Widgets';
import { validateSiteInput, type FieldErrors, type Site, type SiteInput } from '../shared';

const EMPTY: SiteInput = {
  name: '',
  description: '',
  latitude: 48.8566,
  longitude: 2.3522,
  toleranceRadiusM: 100,
  tempMin: 15,
  tempMax: 28,
  humidityMin: 35,
  humidityMax: 70,
  active: true,
};

function toInput(s: Site): SiteInput {
  const { id, status, lastMeasurement, createdAt, ...rest } = s;
  return rest;
}

export function SitesPage() {
  const { can } = useAuth();
  const canWrite = can('sites:write');
  const sites = useAsync(() => api.listSites(), []);
  const [editing, setEditing] = useState<{ id: string | null; input: SiteInput } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function remove(s: Site) {
    if (!window.confirm(`Delete site "${s.name}"? This cannot be undone.`)) return;
    setActionError(null);
    try {
      await api.deleteSite(s.id);
      sites.reload();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Delete failed');
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Monitoring sites</h1>
        {canWrite && (
          <button className="btn btn-primary" onClick={() => setEditing({ id: null, input: EMPTY })}>
            + New site
          </button>
        )}
      </div>

      {actionError && <ErrorBox message={actionError} />}
      {sites.loading && !sites.data && <Spinner />}
      {sites.error && <ErrorBox message={sites.error} onRetry={sites.reload} />}
      {sites.data && !sites.data.length && <Empty>No sites yet.</Empty>}

      {sites.data && sites.data.length > 0 && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>GPS</th>
                <th>Radius</th>
                <th>Temp (°C)</th>
                <th>Humidity (%)</th>
                <th>Status</th>
                {canWrite && <th />}
              </tr>
            </thead>
            <tbody>
              {sites.data.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                    {(s.description || s.address) && <div className="muted small">{s.description || s.address}</div>}
                  </td>
                  <td>
                    {s.latitude.toFixed(5)}, {s.longitude.toFixed(5)}
                  </td>
                  <td>{s.toleranceRadiusM} m</td>
                  <td>
                    {s.tempMin} … {s.tempMax}
                  </td>
                  <td>
                    {s.humidityMin} … {s.humidityMax}
                  </td>
                  <td>
                    <StatusBadge status={s.status} />
                  </td>
                  {canWrite && (
                    <td className="actions">
                      <button className="btn btn-sm" onClick={() => setEditing({ id: s.id, input: toInput(s) })}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => remove(s)}>
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <SiteForm
          id={editing.id}
          initial={editing.input}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            sites.reload();
          }}
        />
      )}
    </>
  );
}

function SiteForm({ id, initial, onClose, onSaved }: { id: string | null; initial: SiteInput; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<SiteInput>(initial);
  const [errors, setErrors] = useState<FieldErrors<SiteInput>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const text = (k: 'name' | 'description') => ({
    className: 'input',
    value: form[k] ?? '',
    onChange: (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }),
  });
  const num = (k: 'latitude' | 'longitude' | 'toleranceRadiusM' | 'tempMin' | 'tempMax' | 'humidityMin' | 'humidityMax') => ({
    className: 'input',
    type: 'number',
    step: 'any',
    value: Number.isFinite(form[k]) ? form[k] : '',
    onChange: (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value === '' ? NaN : Number(e.target.value) }),
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const v = validateSiteInput(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    setServerError(null);
    try {
      if (id) await api.updateSite(id, form);
      else await api.createSite(form);
      onSaved();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={id ? 'Edit site' : 'New site'} onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <Field label="Name" error={errors.name}>
          <input {...text('name')} />
        </Field>
        <Field label="Description">
          <input {...text('description')} />
        </Field>
        <span />

        <Field label="Latitude" error={errors.latitude}>
          <input {...num('latitude')} />
        </Field>
        <Field label="Longitude" error={errors.longitude}>
          <input {...num('longitude')} />
        </Field>
        <Field label="Tolerance radius (m)" error={errors.toleranceRadiusM}>
          <input {...num('toleranceRadiusM')} />
        </Field>

        <Field label="Temp min (°C)" error={errors.tempMin}>
          <input {...num('tempMin')} />
        </Field>
        <Field label="Temp max (°C)" error={errors.tempMax}>
          <input {...num('tempMax')} />
        </Field>
        <span />
        <Field label="Humidity min (%)" error={errors.humidityMin}>
          <input {...num('humidityMin')} />
        </Field>
        <Field label="Humidity max (%)" error={errors.humidityMax}>
          <input {...num('humidityMax')} />
        </Field>
        <label className="check">
          <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
          Site active
        </label>

        {serverError && (
          <div className="error-box span-all">
            {serverError}
          </div>
        )}
        <div className="modal-actions span-all">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
