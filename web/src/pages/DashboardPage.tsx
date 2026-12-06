import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { REFRESH_MS } from '../config';
import { useAsync } from '../hooks/useAsync';
import { Empty, ErrorBox, Spinner } from '../components/Feedback';
import { Pager, PeriodFilter, SiteSelect, StatCard, StatusBadge } from '../components/Widgets';
import { TimeSeriesChart } from '../components/TimeSeriesChart';
import { formatDateTime, formatHumidity, formatNumber, formatTemp, type Period } from '../shared';

export function DashboardPage() {
  const [siteId, setSiteId] = useState('');
  const [period, setPeriod] = useState<Period>('24h');
  const [page, setPage] = useState(1);

  const sites = useAsync(() => api.listSites(), [], REFRESH_MS);

  // Default to the first site once loaded; recover if the selected site disappears.
  useEffect(() => {
    if (!sites.data?.length) return;
    if (!sites.data.some((s) => s.id === siteId)) setSiteId(sites.data[0].id);
  }, [sites.data, siteId]);

  useEffect(() => setPage(1), [siteId, period]);

  const site = useMemo(() => sites.data?.find((s) => s.id === siteId) ?? null, [sites.data, siteId]);

  const stats = useAsync(() => (siteId ? api.getSiteStats(siteId, period) : Promise.resolve(null)), [siteId, period], REFRESH_MS);
  const history = useAsync(
    () => (siteId ? api.getMeasurements(siteId, { period, page, pageSize: 10 }) : Promise.resolve(null)),
    [siteId, period, page],
    REFRESH_MS,
  );

  if (sites.loading && !sites.data) return <Spinner />;
  if (sites.error) return <ErrorBox message={sites.error} onRetry={sites.reload} />;
  if (!sites.data?.length) return <Empty>No monitoring sites yet. Create one in the Sites page.</Empty>;

  const s = stats.data;
  const tempSeries = s?.series.map((p) => ({ timestamp: p.timestamp, value: p.temperature })) ?? [];
  const humSeries = s?.series.map((p) => ({ timestamp: p.timestamp, value: p.humidity })) ?? [];

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        <div className="toolbar">
          <SiteSelect sites={sites.data} value={siteId} onChange={setSiteId} />
          <PeriodFilter value={period} onChange={setPeriod} />
        </div>
      </div>

      <section className="site-grid">
        {sites.data.map((x) => (
          <button key={x.id} className={`site-tile ${x.id === siteId ? 'selected' : ''}`} onClick={() => setSiteId(x.id)}>
            <div className="site-tile-head">
              <strong>{x.name}</strong>
              <StatusBadge status={x.status} />
            </div>
            <div className="site-tile-values">
              <span>🌡️ {x.lastMeasurement ? formatTemp(x.lastMeasurement.temperature) : '–'}</span>
              <span>💧 {x.lastMeasurement ? formatHumidity(x.lastMeasurement.humidity) : '–'}</span>
            </div>
          </button>
        ))}
      </section>

      {site && (
        <p className="muted">
          Thresholds – temperature {formatNumber(site.tempMin, 0)}…{formatNumber(site.tempMax, 0)} °C · humidity{' '}
          {formatNumber(site.humidityMin, 0)}…{formatNumber(site.humidityMax, 0)} %
        </p>
      )}

      {stats.error && <ErrorBox message={stats.error} onRetry={stats.reload} />}
      {stats.loading && !s && <Spinner />}

      {s && (
        <>
          <section className="stat-grid">
            <StatCard tone="temp" label="Temperature min" value={formatTemp(s.temperature.min)} />
            <StatCard tone="temp" label="Temperature max" value={formatTemp(s.temperature.max)} />
            <StatCard tone="temp" label="Temperature avg" value={formatTemp(s.temperature.avg)} hint={`${s.count} measurements`} />
            <StatCard tone="hum" label="Humidity min" value={formatHumidity(s.humidity.min)} />
            <StatCard tone="hum" label="Humidity max" value={formatHumidity(s.humidity.max)} />
            <StatCard tone="hum" label="Humidity avg" value={formatHumidity(s.humidity.avg)} />
          </section>

          <section className="chart-grid">
            <div className="card">
              <h3>Temperature (°C)</h3>
              <TimeSeriesChart data={tempSeries} period={period} unit="°C" color="var(--temp)" min={site?.tempMin} max={site?.tempMax} />
            </div>
            <div className="card">
              <h3>Humidity (%)</h3>
              <TimeSeriesChart data={humSeries} period={period} unit="%" color="var(--hum)" min={site?.humidityMin} max={site?.humidityMax} />
            </div>
          </section>
        </>
      )}

      <section className="card">
        <h3>Recent measurements</h3>
        {history.error && <ErrorBox message={history.error} onRetry={history.reload} />}
        {history.data && (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Temperature</th>
                    <th>Humidity</th>
                  </tr>
                </thead>
                <tbody>
                  {history.data.items.map((m) => {
                    const tBad = site && (m.temperature > site.tempMax || m.temperature < site.tempMin);
                    const hBad = site && (m.humidity > site.humidityMax || m.humidity < site.humidityMin);
                    return (
                      <tr key={m.id}>
                        <td>{formatDateTime(m.timestamp)}</td>
                        <td className={tBad ? 'text-danger' : ''}>{formatTemp(m.temperature)}</td>
                        <td className={hBad ? 'text-danger' : ''}>{formatHumidity(m.humidity)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager page={history.data.page} pageSize={history.data.pageSize} total={history.data.total} onPage={setPage} />
          </>
        )}
      </section>
    </>
  );
}
