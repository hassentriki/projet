/**
 * TEMPORARY MOCK API: implements the same ApiClient as the real backend client.
 * Deterministic generated measurements, in-memory users/sites/alerts, optional
 * persistence hook (web uses localStorage). Replace by setting USE_MOCK=false.
 *
 * Demo accounts (mirroring backend DbSeeder.cs):
 *   admin@iotmonitor.local / Admin123!  (Admin)
 *   user@iotmonitor.local  / User123!   (User)
 */
import { ApiError, type ApiClient } from './api';
import { can, periodHours, type Permission } from './constants';
import { base64UrlEncode, decodeJwt } from './jwt';
import type {
  Alert,
  AlertQuery,
  Measurement,
  MeasurementQuery,
  Paginated,
  Period,
  SeriesPoint,
  Site,
  SiteInput,
  SiteStats,
  User,
  UserInput,
  UserUpdate,
} from './types';

export interface MockOptions {
  getToken: () => string | null;
  latencyMs?: number;
  persist?: { load(): string | null; save(data: string): void };
}

const STEP_MS = 15 * 60 * 1000;
const SERIES_TARGET = 96;

interface StoredUser extends User {
  password: string;
}

interface MockState {
  users: StoredUser[];
  sites: Omit<Site, 'status' | 'lastMeasurement'>[];
  readAlertIds: string[];
  seq: number;
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rand(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function valueAt(siteId: string, bucket: number): { temperature: number; humidity: number } {
  const seed = hash(siteId);
  const baseT = 18 + (seed % 9); // 18..26
  const baseH = 45 + (seed % 21); // 45..65
  const t = bucket * STEP_MS;
  const hour = new Date(t).getHours() + new Date(t).getMinutes() / 60;
  const wave = Math.sin(((hour - 9) / 24) * 2 * Math.PI);
  const spike = rand(seed ^ (bucket * 7919)) > 0.992 ? 9 : 0;
  const dip = rand(seed ^ (bucket * 104729)) > 0.994 ? 22 : 0;
  const temperature = baseT + 3.5 * wave + (rand(seed + bucket) - 0.5) * 1.4 + spike;
  const humidity = baseH - 8 * wave + (rand(seed * 3 + bucket) - 0.5) * 3 - dip;
  return { temperature: round1(temperature), humidity: round1(Math.max(5, Math.min(99, humidity))) };
}

function nowBucket(): number {
  return Math.floor(Date.now() / STEP_MS);
}

function measurementAt(siteId: string, bucket: number): Measurement {
  const v = valueAt(siteId, bucket);
  return { id: `${siteId}-${bucket}`, siteId, ...v, timestamp: new Date(bucket * STEP_MS).toISOString() };
}

function seedState(): MockState {
  const now = new Date().toISOString();
  const mk = (
    id: string,
    name: string,
    description: string,
    lat: number,
    lng: number,
    radius: number,
    tempMin: number,
    tempMax: number,
    hMin: number,
    hMax: number,
    active = true,
  ) => ({
    id,
    name,
    description,
    latitude: lat,
    longitude: lng,
    toleranceRadiusM: radius,
    tempMin,
    tempMax,
    humidityMin: hMin,
    humidityMax: hMax,
    active,
    createdAt: now,
  });
  const u = (id: string, name: string, email: string, role: User['role'], password: string): StoredUser => ({
    id,
    name,
    email,
    role,
    password,
    hasFcmToken: false,
    active: true,
    createdAt: now,
  });
  return {
    seq: 100,
    readAlertIds: [],
    users: [
      u('u1', 'System Administrator', 'admin@iotmonitor.local', 'Admin', 'Admin123!'),
      u('u2', 'Site Operator', 'user@iotmonitor.local', 'User', 'User123!'),
    ],
    sites: [
      mk('1', 'Paris Cold Storage A', 'Pharmaceutical cold storage facility', 48.8566, 2.3522, 250, 15, 28, 35, 65),
      mk('2', 'Lyon Data Center B', 'Main server room', 45.7640, 4.8357, 150, 18, 25, 40, 60),
      mk('3', 'Sfax Cold Room', 'Route de Gabès, Sfax', 34.7406, 10.7603, 150, 17, 25, 40, 65),
      mk('4', 'Djerba Storage', 'Houmt Souk, Djerba', 33.8076, 10.8451, 150, 15, 29, 35, 75, false),
    ],
  };
}

export function createMockApi(opts: MockOptions): ApiClient {
  const latency = opts.latencyMs ?? 250;
  let state: MockState = seedState();
  try {
    const raw = opts.persist?.load();
    if (raw) {
      const parsed = JSON.parse(raw) as MockState;
      if (parsed?.users?.some((u) => u.role === 'Admin' || u.role === 'User')) {
        state = parsed;
      }
    }
  } catch {
    /* ignore corrupted persisted state */
  }
  const save = () => {
    try {
      opts.persist?.save(JSON.stringify(state));
    } catch {
      /* ignore */
    }
  };

  const wait = <T>(v: () => T): Promise<T> =>
    new Promise((resolve, reject) =>
      setTimeout(() => {
        try {
          resolve(v());
        } catch (e) {
          reject(e);
        }
      }, latency),
    );

  const toPublic = (u: StoredUser): User => {
    const { password: _pw, ...rest } = u;
    return rest;
  };

  function currentUser(): StoredUser {
    const payload = decodeJwt(opts.getToken());
    if (!payload || payload.exp * 1000 < Date.now()) throw new ApiError(401, 'Unauthorized');
    const user = state.users.find((x) => x.id === payload.sub);
    if (!user || !user.active) throw new ApiError(401, 'Unauthorized');
    return user;
  }

  function require(permission: Permission): StoredUser {
    const user = currentUser();
    if (!can(user.role, permission)) throw new ApiError(403, 'Forbidden: insufficient role');
    return user;
  }

  function withLive(s: MockState['sites'][number]): Site {
    const last = measurementAt(s.id, nowBucket());
    let status: Site['status'] = 'OK';
    if (!s.active) status = 'OFFLINE';
    else if (
      last.temperature > s.tempMax ||
      last.temperature < s.tempMin ||
      last.humidity > s.humidityMax ||
      last.humidity < s.humidityMin
    )
      status = 'ALERT';
    return { ...s, status, lastMeasurement: s.active ? last : null };
  }

  function findSite(id: string) {
    const s = state.sites.find((x) => x.id === id);
    if (!s) throw new ApiError(404, 'Site not found');
    return s;
  }

  /** Alerts are derived from threshold crossings over the last 30 days. */
  function buildAlerts(): Alert[] {
    const out: Alert[] = [];
    const end = nowBucket();
    const start = end - (30 * 24 * 60 * 60 * 1000) / STEP_MS;
    for (const s of state.sites) {
      if (!s.active) continue;
      let tOut = false;
      let hOut = false;
      for (let b = start; b <= end; b++) {
        const v = valueAt(s.id, b);
        const ts = new Date(b * STEP_MS).toISOString();
        const tBad = v.temperature > s.tempMax || v.temperature < s.tempMin;
        const hBad = v.humidity > s.humidityMax || v.humidity < s.humidityMin;
        if (tBad && !tOut) {
          const above = v.temperature > s.tempMax;
          const threshold = above ? s.tempMax : s.tempMin;
          const severity = Math.abs(v.temperature - threshold) >= 5 ? 'Critical' : 'Warning';
          out.push({
            id: `a-${s.id}-${b}-T`,
            siteId: s.id,
            siteName: s.name,
            metric: 'TEMPERATURE',
            direction: above ? 'ABOVE_MAX' : 'BELOW_MIN',
            severity,
            message: `Temperature (${v.temperature.toFixed(1)}°C) ${above ? 'exceeded maximum' : 'dropped below minimum'} threshold (${threshold.toFixed(1)}°C) at ${s.name}.`,
            measuredValue: v.temperature,
            thresholdValue: threshold,
            unit: '°C',
            timestamp: ts,
            read: state.readAlertIds.includes(`a-${s.id}-${b}-T`),
          });
        }
        if (hBad && !hOut) {
          const above = v.humidity > s.humidityMax;
          const threshold = above ? s.humidityMax : s.humidityMin;
          const severity = Math.abs(v.humidity - threshold) >= 5 ? 'Critical' : 'Warning';
          out.push({
            id: `a-${s.id}-${b}-H`,
            siteId: s.id,
            siteName: s.name,
            metric: 'HUMIDITY',
            direction: above ? 'ABOVE_MAX' : 'BELOW_MIN',
            severity,
            message: `Humidity (${v.humidity.toFixed(1)}%) ${above ? 'exceeded maximum' : 'dropped below minimum'} threshold (${threshold.toFixed(1)}%) at ${s.name}.`,
            measuredValue: v.humidity,
            thresholdValue: threshold,
            unit: '%',
            timestamp: ts,
            read: state.readAlertIds.includes(`a-${s.id}-${b}-H`),
          });
        }
        tOut = tBad;
        hOut = hBad;
      }
    }
    return out.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)).slice(0, 100);
  }

  function points(siteId: string, period: Period): Measurement[] {
    const end = nowBucket();
    const n = Math.floor((periodHours(period) * 3600 * 1000) / STEP_MS);
    const list: Measurement[] = [];
    for (let b = end - n + 1; b <= end; b++) list.push(measurementAt(siteId, b));
    return list;
  }

  function paginate<T>(all: T[], page = 1, pageSize = 20): Paginated<T> {
    const start = (page - 1) * pageSize;
    return { items: all.slice(start, start + pageSize), total: all.length, page, pageSize };
  }

  function stats(list: Measurement[], key: 'temperature' | 'humidity') {
    if (!list.length) return { min: 0, max: 0, avg: 0 };
    const vals = list.map((m) => m[key]);
    return {
      min: Math.min(...vals),
      max: Math.max(...vals),
      avg: round1(vals.reduce((a, b) => a + b, 0) / vals.length),
    };
  }

  return {
    login: (email, password) =>
      wait(() => {
        const user = state.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
        if (!user || user.password !== password) throw new ApiError(401, 'Invalid email or password.');
        const iat = Math.floor(Date.now() / 1000);
        const exp = iat + 24 * 3600;
        const payload = { sub: user.id, role: user.role, name: user.name, email: user.email, iat, exp };
        const token = `${base64UrlEncode('{"alg":"none","typ":"JWT"}')}.${base64UrlEncode(JSON.stringify(payload))}.mock`;
        return { token, expiresAt: new Date(exp * 1000).toISOString(), user: toPublic(user) };
      }),
    me: () => wait(() => toPublic(currentUser())),

    listSites: () =>
      wait(() => {
        require('sites:read');
        return state.sites.map(withLive);
      }),
    getSite: (id) =>
      wait(() => {
        require('sites:read');
        return withLive(findSite(id));
      }),
    createSite: (input: SiteInput) =>
      wait(() => {
        require('sites:write');
        const site = { ...input, id: `${++state.seq}`, createdAt: new Date().toISOString() };
        state.sites.push(site);
        save();
        return withLive(site);
      }),
    updateSite: (id, input) =>
      wait(() => {
        require('sites:write');
        const s = findSite(id);
        Object.assign(s, input);
        save();
        return withLive(s);
      }),
    deleteSite: (id) =>
      wait(() => {
        require('sites:write');
        findSite(id);
        state.sites = state.sites.filter((x) => x.id !== id);
        save();
      }),

    getSiteStats: (id, period) =>
      wait(() => {
        require('sites:read');
        findSite(id);
        const list = points(id, period);
        const bucketSize = Math.max(1, Math.ceil(list.length / SERIES_TARGET));
        const series: SeriesPoint[] = [];
        for (let i = 0; i < list.length; i += bucketSize) {
          const chunk = list.slice(i, i + bucketSize);
          series.push({
            timestamp: chunk[chunk.length - 1].timestamp,
            temperature: round1(chunk.reduce((a, m) => a + m.temperature, 0) / chunk.length),
            humidity: round1(chunk.reduce((a, m) => a + m.humidity, 0) / chunk.length),
          });
        }
        const result: SiteStats = {
          siteId: id,
          period,
          count: list.length,
          temperature: stats(list, 'temperature'),
          humidity: stats(list, 'humidity'),
          series,
        };
        return result;
      }),
    getMeasurements: (id, q: MeasurementQuery) =>
      wait(() => {
        require('sites:read');
        findSite(id);
        const newestFirst = points(id, q.period).reverse();
        return paginate(newestFirst, q.page, q.pageSize);
      }),

    listAlerts: (q: AlertQuery = {}) =>
      wait(() => {
        require('alerts:read');
        let list = buildAlerts();
        if (q.siteId) list = list.filter((a) => a.siteId === q.siteId);
        if (q.unreadOnly) list = list.filter((a) => !a.read);
        return paginate(list, q.page, q.pageSize);
      }),
    getUnreadAlertCount: () =>
      wait(() => {
        require('alerts:read');
        return buildAlerts().filter((a) => !a.read).length;
      }),
    markAlertRead: (id) =>
      wait(() => {
        require('alerts:ack');
        const alert = buildAlerts().find((a) => a.id === id);
        if (!alert) throw new ApiError(404, 'Alert not found');
        if (!state.readAlertIds.includes(id)) state.readAlertIds.push(id);
        save();
        return { ...alert, read: true };
      }),
    markAllAlertsRead: () =>
      wait(() => {
        require('alerts:ack');
        state.readAlertIds = buildAlerts().map((a) => a.id);
        save();
      }),

    listUsers: () =>
      wait(() => {
        require('users:manage');
        return state.users.map(toPublic);
      }),
    createUser: (input: UserInput) =>
      wait(() => {
        require('users:manage');
        if (state.users.some((x) => x.email.toLowerCase() === input.email.toLowerCase()))
          throw new ApiError(409, 'A user with this email already exists.');
        const user: StoredUser = {
          ...input,
          id: `u${++state.seq}`,
          active: true,
          hasFcmToken: false,
          createdAt: new Date().toISOString(),
        };
        state.users.push(user);
        save();
        return toPublic(user);
      }),
    updateUser: (id, patch: UserUpdate) =>
      wait(() => {
        require('users:manage');
        const user = state.users.find((x) => x.id === id);
        if (!user) throw new ApiError(404, 'User not found');
        user.name = patch.name;
        user.role = patch.role;
        save();
        return toPublic(user);
      }),
    deleteUser: (id) =>
      wait(() => {
        const me = require('users:manage');
        if (me.id === id) throw new ApiError(400, 'You cannot delete your own account');
        state.users = state.users.filter((x) => x.id !== id);
        save();
      }),

    registerDevice: () =>
      wait(() => {
        const u = currentUser();
        u.hasFcmToken = true;
        save();
      }),
    unregisterDevice: () =>
      wait(() => {
        const u = currentUser();
        u.hasFcmToken = false;
        save();
      }),
  };
}
