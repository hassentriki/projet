import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { api } from '../api';
import { ROLE_LABELS } from '../shared';

export const ALERTS_CHANGED = 'alerts:changed';

export function Layout() {
  const { user, logout, can } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .getUnreadAlertCount()
        .then((n) => alive && setUnread(n))
        .catch(() => undefined);
    load();
    const id = setInterval(load, 30_000);
    window.addEventListener(ALERTS_CHANGED, load);
    return () => {
      alive = false;
      clearInterval(id);
      window.removeEventListener(ALERTS_CHANGED, load);
    };
  }, []);

  const link = ({ isActive }: { isActive: boolean }) => (isActive ? 'nav-link active' : 'nav-link');
  const close = () => setOpen(false);

  return (
    <div className="shell">
      <header className="topbar">
        <button className="icon-btn menu-btn" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
          ☰
        </button>
        <div className="brand">🌡️ IoT Monitor</div>
        <div className="spacer" />
        <div className="user-chip">
          <strong>{user?.name}</strong>
          <span className="role-tag">{user ? ROLE_LABELS[user.role] : ''}</span>
        </div>
        <button className="btn btn-sm" onClick={logout}>
          Sign out
        </button>
      </header>

      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <nav>
          <NavLink to="/dashboard" className={link} onClick={close}>
            📊 Dashboard
          </NavLink>
          <NavLink to="/sites" className={link} onClick={close}>
            📍 Sites
          </NavLink>
          <NavLink to="/alerts" className={link} onClick={close}>
            🔔 Alerts {unread > 0 && <span className="count-badge">{unread > 99 ? '99+' : unread}</span>}
          </NavLink>
          {can('users:manage') && (
            <NavLink to="/admin/users" className={link} onClick={close}>
              👥 Users (Admin)
            </NavLink>
          )}
        </nav>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
