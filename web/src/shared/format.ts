/** Locale-independent formatting helpers (Hermes-safe: no Intl needed). */
import type { Period, AlertDirection } from './types';

const pad = (n: number) => (n < 10 ? '0' + n : String(n));

export function formatNumber(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '–';
  return n.toFixed(digits);
}

export const formatTemp = (n: number | null | undefined) => `${formatNumber(n)} °C`;
export const formatHumidity = (n: number | null | undefined) => `${formatNumber(n)} %`;

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Short axis tick: time for 24h, day/month otherwise. */
export function formatTick(iso: string, period: Period): string {
  const d = new Date(iso);
  if (period === '24h') return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

export function directionLabel(d: AlertDirection): string {
  return d === 'ABOVE_MAX' ? 'Above max' : 'Below min';
}
