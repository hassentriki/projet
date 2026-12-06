import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDateTime, formatTick, type Period } from '../shared';

interface Props {
  data: { timestamp: string; value: number }[];
  period: Period;
  unit: string;
  color: string;
  /** Site thresholds, drawn as dashed reference lines. */
  min?: number;
  max?: number;
}

export function TimeSeriesChart({ data, period, unit, color, min, max }: Props) {
  if (!data.length) return <div className="empty">No measurements in this period.</div>;

  const values = data.map((d) => d.value);
  const lo = Math.min(...values, min ?? Infinity);
  const hi = Math.max(...values, max ?? -Infinity);
  const pad = Math.max(1, (hi - lo) * 0.1);

  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--grid)" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={(v: string) => formatTick(v, period)}
            minTickGap={32}
            stroke="var(--muted)"
            fontSize={12}
          />
          <YAxis
            domain={[Math.floor(lo - pad), Math.ceil(hi + pad)]}
            unit={unit}
            width={52}
            stroke="var(--muted)"
            fontSize={12}
          />
          <Tooltip
            labelFormatter={(v) => formatDateTime(String(v ?? ''))}
            formatter={(v) => [`${v ?? ''}${unit}`, 'Value']}
          />
          {max !== undefined && <ReferenceLine y={max} stroke="var(--danger)" strokeDasharray="6 4" label={{ value: 'max', fill: 'var(--danger)', fontSize: 11 }} />}
          {min !== undefined && <ReferenceLine y={min} stroke="var(--danger)" strokeDasharray="6 4" label={{ value: 'min', fill: 'var(--danger)', fontSize: 11 }} />}
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
