import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { ErrorBox, Spinner } from '../components/Feedback';
import { Field, Modal } from '../components/Widgets';
import { ROLES, ROLE_LABELS, validateUserInput, formatDateTime, type FieldErrors, type Role, type User, type UserInput } from '../shared';

type Editing = { id: string | null; form: UserInput };

const NEW_USER: UserInput = { name: '', email: '', role: 'User', password: '' };

export function UsersPage() {
  const { user: me } = useAuth();
  const users = useAsync(() => api.listUsers(), []);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function remove(u: User) {
    if (!window.confirm(`Delete user ${u.email}?`)) return;
    setActionError(null);
    try {
      await api.deleteUser(u.id);
      users.reload();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Delete failed');
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>User management</h1>
        <button className="btn btn-primary" onClick={() => setEditing({ id: null, form: NEW_USER })}>
          + New user
        </button>
      </div>

      {actionError && <ErrorBox message={actionError} />}
      {users.loading && !users.data && <Spinner />}
      {users.error && <ErrorBox message={users.error} onRetry={users.reload} />}

      {users.data && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Push token</th>
                <th>Created</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.data.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`role-tag role-${u.role.toLowerCase()}`}>{ROLE_LABELS[u.role]}</span>
                  </td>
                  <td>{u.hasFcmToken ? <span className="badge badge-ok">Registered</span> : <span className="badge badge-offline">None</span>}</td>
                  <td>{formatDateTime(u.createdAt)}</td>
                  <td className="actions">
                    <button
                      className="btn btn-sm"
                      onClick={() => setEditing({ id: u.id, form: { name: u.name, email: u.email, role: u.role, password: '' } })}
                    >
                      Edit
                    </button>
                    <button className="btn btn-sm btn-danger" disabled={u.id === me?.id} title={u.id === me?.id ? 'You cannot delete yourself' : ''} onClick={() => remove(u)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <UserForm
          editing={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            users.reload();
          }}
        />
      )}
    </>
  );
}

function UserForm({ editing, onClose, onSaved }: { editing: Editing; onClose: () => void; onSaved: () => void }) {
  const isNew = editing.id === null;
  const [form, setForm] = useState<UserInput>(editing.form);
  const [errors, setErrors] = useState<FieldErrors<UserInput>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const v = validateUserInput(form, isNew);
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    setServerError(null);
    try {
      if (isNew) {
        await api.createUser(form);
      } else {
        await api.updateUser(editing.id!, { name: form.name, role: form.role });
      }
      onSaved();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={isNew ? 'New user' : 'Edit user'} onClose={onClose}>
      <form onSubmit={submit} className="form-grid one-col">
        <Field label="Name" error={errors.name}>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        {isNew && (
          <Field label="Email" error={errors.email}>
            <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
        )}
        <Field label="Role" error={errors.role}>
          <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </Field>
        {isNew && (
          <Field label="Password (min 6 chars, 1 uppercase, 1 digit)" error={errors.password}>
            <input className="input" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
        )}

        {serverError && <div className="error-box">{serverError}</div>}
        <div className="modal-actions">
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
