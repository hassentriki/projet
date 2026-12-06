import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { Empty, ErrorBox, Spinner } from '../components/Feedback';
import { Pager } from '../components/Widgets';
import { ALERTS_CHANGED } from '../components/Layout';
import { directionLabel, formatDateTime, formatNumber } from '../shared';

const PAGE_SIZE = 15;

export function AlertsPage() {
  const { can } = useAuth();
  const canAck = can('alerts:ack');
  const [siteId, setSiteId] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [busyAll, setBusyAll] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const sites = useAsync(() => api.listSites(), []);
  const alerts = useAsync(
    () => api.listAlerts({ siteId: siteId || undefined, unreadOnly, page, pageSize: PAGE_SIZE }),
    [siteId, unreadOnly, page],
    30_000,
  );

  useEffect(() => setPage(1), [siteId, unreadOnly]);
  useEffect(() => {
    if (alerts.data && !alerts.data.items.length && page > 1) setPage(1);
  }, [alerts.data, page]);

  async function markRead(id: string) {
    setActionError(null);
    try {
      await api.markAlertRead(id);
      alerts.reload();
      window.dispatchEvent(new Event(ALERTS_CHANGED));
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Action failed');
    }
  }

  async function markAll() {
    setBusyAll(true);
    setActionError(null);
    try {
      await api.markAllAlertsRead();
      alerts.reload();
      window.dispatchEvent(new Event(ALERTS_CHANGED));
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusyAll(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Alert history</h1>
        <div className="toolbar">
          <select className="input" value={siteId} onChange={(e) => setSiteId(e.target.value)} aria-label="Filter by site">
            <option value="">All sites</option>
            {sites.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <label className="check">
            <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
            Unread only
          </label>
          {canAck && (
            <button className="btn" disabled={busyAll} onClick={markAll}>
              {busyAll ? 'Marking…' : 'Mark all as read'}
            </button>
          )}
        </div>
      </div>

      {actionError && <ErrorBox message={actionError} />}
      {alerts.loading && !alerts.data && <Spinner />}
      {alerts.error && <ErrorBox message={alerts.error} onRetry={alerts.reload} />}
      {alerts.data && !alerts.data.items.length && <Empty>No alerts to show 🎉</Empty>}

      {alerts.data && alerts.data.items.length > 0 && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Site</th>
                  <th>Metric</th>
                  <th>Measured</th>
                  <th>Exceeded threshold</th>
                  <th>Status</th>
                  {canAck && <th />}
                </tr>
              </thead>
              <tbody>
                {alerts.data.items.map((a) => (
                  <tr key={a.id} className={a.read ? 'row-read' : 'row-unread'}>
                    <td>{formatDateTime(a.timestamp)}</td>
                    <td>{a.siteName}</td>
                    <td>{a.metric === 'TEMPERATURE' ? '🌡️ Temperature' : '💧 Humidity'}</td>
                    <td className="text-danger">
                      <strong>
                        {formatNumber(a.measuredValue)} {a.unit}
                      </strong>
                    </td>
                    <td>
                      {directionLabel(a.direction)} ({formatNumber(a.thresholdValue)} {a.unit})
                    </td>
                    <td>{a.read ? <span className="badge badge-offline">Read</span> : <span className="badge badge-alert">New</span>}</td>
                    {canAck && (
                      <td className="actions">
                        {!a.read && (
                          <button className="btn btn-sm" onClick={() => markRead(a.id)}>
                            Mark as read
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={alerts.data.page} pageSize={alerts.data.pageSize} total={alerts.data.total} onPage={setPage} />
        </div>
      )}
    </>
  );
}
