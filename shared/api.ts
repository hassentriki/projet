/**
 * API SERVICE LAYER (shared by web and mobile).
 *
 * UI code only ever talks to the `ApiClient` interface. Two implementations:
 *   - createHttpApi  -> talks directly to the ASP.NET Core Backend API
 *   - createMockApi  -> in ./mock.ts, temporary in-memory data with identical behavior
 * Switching between them is a single config flag; no UI code changes.
 */
import { ENDPOINTS } from './constants';
import type {
  Alert,
  AlertQuery,
  AlertSeverity,
  AuthResponse,
  DeviceRegistration,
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

export interface ApiClient {
  // auth
  login(email: string, password: string): Promise<AuthResponse>;
  me(): Promise<User>;
  // sites (mapped to backend /api/locations)
  listSites(): Promise<Site[]>;
  getSite(id: string): Promise<Site>;
  createSite(input: SiteInput): Promise<Site>;
  updateSite(id: string, input: SiteInput): Promise<Site>;
  deleteSite(id: string): Promise<void>;
  // measurements & stats (mapped to backend /api/readings)
  getSiteStats(id: string, period: Period): Promise<SiteStats>;
  getMeasurements(id: string, q: MeasurementQuery): Promise<Paginated<Measurement>>;
  // alerts (mapped to backend /api/alerts)
  listAlerts(q?: AlertQuery): Promise<Paginated<Alert>>;
  getUnreadAlertCount(): Promise<number>;
  markAlertRead(id: string): Promise<Alert>;
  markAllAlertsRead(): Promise<void>;
  // users (Admin only, mapped to backend /api/users)
  listUsers(): Promise<User[]>;
  createUser(input: UserInput): Promise<User>;
  updateUser(id: string, patch: UserUpdate): Promise<User>;
  deleteUser(id: string): Promise<void>;
  // push devices (mapped to backend /api/devices/register-token)
  registerDevice(reg: DeviceRegistration): Promise<void>;
  unregisterDevice(token: string): Promise<void>;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export interface HttpApiOptions {
  /** e.g. http://localhost:5211/api (no trailing slash) */
  baseUrl: string;
  getToken: () => string | null;
  /** Called on any 401 from a non-login request (expired/invalid token). */
  onUnauthorized?: () => void;
  timeoutMs?: number;
}

/* ---------- Backend DTO shapes (ASP.NET Core) ---------- */

interface BackendUserDto {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  hasFcmToken: boolean;
  createdAt: string;
}

interface BackendAuthResponse {
  token: string;
  expiresAt: string;
  user: BackendUserDto;
}

interface BackendLocationDto {
  id: number;
  name: string;
  description?: string | null;
  latitude: number;
  longitude: number;
  toleranceRadiusMeters: number;
  minTemperature: number;
  maxTemperature: number;
  minHumidity: number;
  maxHumidity: number;
  isActive: boolean;
  createdAt: string;
}

interface BackendReadingDto {
  id: number;
  locationId: number;
  locationName: string;
  temperature: number;
  humidity: number;
  latitude: number;
  longitude: number;
  deviceId?: string | null;
  recordedAt: string;
}

interface BackendLocationStatsDto {
  locationId: number;
  period: string;
  readingCount: number;
  temperature: { min: number; max: number; average: number } | null;
  humidity: { min: number; max: number; average: number } | null;
}

interface BackendAlertDto {
  id: number;
  locationId: number;
  locationName: string;
  metric: string;
  severity: string;
  measuredValue: number;
  thresholdValue: number;
  message: string;
  isRead: boolean;
  createdAt: string;
}

const SERIES_TARGET = 96;
const round1 = (n: number) => Math.round(n * 10) / 10;

function qs(params: Record<string, string | number | boolean | undefined>): string {
  const parts: string[] = [];
  for (const k of Object.keys(params)) {
    const v = params[k];
    if (v === undefined || v === '') continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

function paginate<T>(all: T[], page = 1, pageSize = 20): Paginated<T> {
  const start = (page - 1) * pageSize;
  return { items: all.slice(start, start + pageSize), total: all.length, page, pageSize };
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback;
  const obj = data as Record<string, unknown>;
  if (typeof obj.message === 'string' && obj.message) return obj.message;
  if (Array.isArray(obj.errors) && obj.errors.length) return obj.errors.map(String).join(' ');
  if (obj.errors && typeof obj.errors === 'object') {
    const msgs = Object.values(obj.errors as Record<string, unknown>)
      .flatMap((v) => (Array.isArray(v) ? v : [v]))
      .map(String)
      .filter(Boolean);
    if (msgs.length) return msgs.join(' ');
  }
  if (typeof obj.title === 'string' && obj.title) return obj.title;
  return fallback;
}

function mapUser(u: BackendUserDto): User {
  return {
    id: u.id,
    name: u.fullName || u.email,
    email: u.email,
    role: u.roles?.includes('Admin') ? 'Admin' : 'User',
    hasFcmToken: u.hasFcmToken,
    active: true,
    createdAt: u.createdAt,
  };
}

function mapReading(r: BackendReadingDto): Measurement {
  return {
    id: String(r.id),
    siteId: String(r.locationId),
    temperature: r.temperature,
    humidity: r.humidity,
    timestamp: r.recordedAt,
    latitude: r.latitude,
    longitude: r.longitude,
    deviceId: r.deviceId,
  };
}

function mapLocation(l: BackendLocationDto, last: Measurement | null): Site {
  let status: Site['status'] = 'OK';
  if (!l.isActive) status = 'OFFLINE';
  else if (
    last &&
    (last.temperature > l.maxTemperature ||
      last.temperature < l.minTemperature ||
      last.humidity > l.maxHumidity ||
      last.humidity < l.minHumidity)
  ) {
    status = 'ALERT';
  }
  return {
    id: String(l.id),
    name: l.name,
    description: l.description ?? undefined,
    latitude: l.latitude,
    longitude: l.longitude,
    toleranceRadiusM: l.toleranceRadiusMeters,
    tempMin: l.minTemperature,
    tempMax: l.maxTemperature,
    humidityMin: l.minHumidity,
    humidityMax: l.maxHumidity,
    active: l.isActive,
    status,
    lastMeasurement: l.isActive ? last : null,
    createdAt: l.createdAt,
  };
}

function mapAlert(a: BackendAlertDto): Alert {
  const isTemp = a.metric.toLowerCase() === 'temperature';
  const below = /below|dropped|min/i.test(a.message);
  return {
    id: String(a.id),
    siteId: String(a.locationId),
    siteName: a.locationName,
    metric: isTemp ? 'TEMPERATURE' : 'HUMIDITY',
    direction: below ? 'BELOW_MIN' : 'ABOVE_MAX',
    severity: (a.severity === 'Critical' ? 'Critical' : 'Warning') as AlertSeverity,
    message: a.message,
    measuredValue: a.measuredValue,
    thresholdValue: a.thresholdValue,
    unit: isTemp ? '°C' : '%',
    timestamp: a.createdAt,
    read: a.isRead,
  };
}

function downsample(chronological: Measurement[]): SeriesPoint[] {
  if (!chronological.length) return [];
  const bucketSize = Math.max(1, Math.ceil(chronological.length / SERIES_TARGET));
  const series: SeriesPoint[] = [];
  for (let i = 0; i < chronological.length; i += bucketSize) {
    const chunk = chronological.slice(i, i + bucketSize);
    series.push({
      timestamp: chunk[chunk.length - 1].timestamp,
      temperature: round1(chunk.reduce((acc, m) => acc + m.temperature, 0) / chunk.length),
      humidity: round1(chunk.reduce((acc, m) => acc + m.humidity, 0) / chunk.length),
    });
  }
  return series;
}

export function createHttpApi(opts: HttpApiOptions): ApiClient {
  const base = opts.baseUrl.replace(/\/+$/, '');
  const timeout = opts.timeoutMs ?? 15000;

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = opts.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    let res: Response;
    try {
      res = await fetch(base + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (err) {
      const aborted = (err as { name?: string })?.name === 'AbortError';
      throw new ApiError(0, aborted ? 'Request timed out' : 'Network error: cannot reach the server');
    } finally {
      clearTimeout(timer);
    }

    if (res.status === 204) return undefined as T;

    let data: unknown = null;
    const text = await res.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!res.ok) {
      if (res.status === 401 && path !== ENDPOINTS.login) opts.onUnauthorized?.();
      const fallback = res.status === 403 ? 'Forbidden: insufficient permissions' : res.statusText || `HTTP ${res.status}`;
      throw new ApiError(res.status, extractErrorMessage(data, fallback), data);
    }
    return data as T;
  }

  async function latestMeasurement(locationId: string): Promise<Measurement | null> {
    try {
      const list = await request<BackendReadingDto[]>('GET', ENDPOINTS.readingsByLocation(locationId) + qs({ period: '24h' }));
      return list.length ? mapReading(list[0]) : null;
    } catch {
      return null;
    }
  }

  return {
    login: async (email, password) => {
      const res = await request<BackendAuthResponse>('POST', ENDPOINTS.login, { email, password });
      return { token: res.token, expiresAt: res.expiresAt, user: mapUser(res.user) };
    },
    me: async () => mapUser(await request<BackendUserDto>('GET', ENDPOINTS.me)),

    listSites: async () => {
      const locs = await request<BackendLocationDto[]>('GET', ENDPOINTS.locations);
      const latest = await Promise.all(locs.map((l) => (l.isActive ? latestMeasurement(String(l.id)) : Promise.resolve(null))));
      return locs.map((l, i) => mapLocation(l, latest[i]));
    },
    getSite: async (id) => {
      const [loc, last] = await Promise.all([
        request<BackendLocationDto>('GET', ENDPOINTS.location(id)),
        latestMeasurement(id),
      ]);
      return mapLocation(loc, last);
    },
    createSite: async (input) => {
      const created = await request<BackendLocationDto>('POST', ENDPOINTS.locations, {
        name: input.name,
        description: input.description || null,
        latitude: input.latitude,
        longitude: input.longitude,
        toleranceRadiusMeters: input.toleranceRadiusM,
        minTemperature: input.tempMin,
        maxTemperature: input.tempMax,
        minHumidity: input.humidityMin,
        maxHumidity: input.humidityMax,
      });
      if (!input.active) {
        const updated = await request<BackendLocationDto>('PUT', ENDPOINTS.location(String(created.id)), {
          name: created.name,
          description: created.description,
          latitude: created.latitude,
          longitude: created.longitude,
          toleranceRadiusMeters: created.toleranceRadiusMeters,
          minTemperature: created.minTemperature,
          maxTemperature: created.maxTemperature,
          minHumidity: created.minHumidity,
          maxHumidity: created.maxHumidity,
          isActive: false,
        });
        return mapLocation(updated, null);
      }
      return mapLocation(created, null);
    },
    updateSite: async (id, input) => {
      const updated = await request<BackendLocationDto>('PUT', ENDPOINTS.location(id), {
        name: input.name,
        description: input.description || null,
        latitude: input.latitude,
        longitude: input.longitude,
        toleranceRadiusMeters: input.toleranceRadiusM,
        minTemperature: input.tempMin,
        maxTemperature: input.tempMax,
        minHumidity: input.humidityMin,
        maxHumidity: input.humidityMax,
        isActive: input.active,
      });
      const last = updated.isActive ? await latestMeasurement(id) : null;
      return mapLocation(updated, last);
    },
    deleteSite: (id) => request('DELETE', ENDPOINTS.location(id)),

    getSiteStats: async (id, period) => {
      const [stats, readings] = await Promise.all([
        request<BackendLocationStatsDto>('GET', ENDPOINTS.readingsStats(id) + qs({ period })),
        request<BackendReadingDto[]>('GET', ENDPOINTS.readingsByLocation(id) + qs({ period })),
      ]);
      const chronological = readings.map(mapReading).reverse();
      return {
        siteId: String(stats.locationId),
        period,
        count: stats.readingCount,
        temperature: {
          min: stats.temperature?.min ?? 0,
          max: stats.temperature?.max ?? 0,
          avg: stats.temperature?.average ?? 0,
        },
        humidity: {
          min: stats.humidity?.min ?? 0,
          max: stats.humidity?.max ?? 0,
          avg: stats.humidity?.average ?? 0,
        },
        series: downsample(chronological),
      };
    },
    getMeasurements: async (id, q) => {
      const raw = await request<BackendReadingDto[]>('GET', ENDPOINTS.readingsByLocation(id) + qs({ period: q.period }));
      return paginate(raw.map(mapReading), q.page, q.pageSize);
    },

    listAlerts: async (q = {}) => {
      const raw = await request<BackendAlertDto[]>(
        'GET',
        ENDPOINTS.alerts + qs({ locationId: q.siteId, unreadOnly: q.unreadOnly ? true : undefined }),
      );
      return paginate(raw.map(mapAlert), q.page, q.pageSize);
    },
    getUnreadAlertCount: async () => {
      const raw = await request<BackendAlertDto[]>('GET', ENDPOINTS.alerts + qs({ unreadOnly: true }));
      return raw.length;
    },
    markAlertRead: async (id) => mapAlert(await request<BackendAlertDto>('PATCH', ENDPOINTS.alertRead(id))),
    markAllAlertsRead: async () => {
      await request<{ updatedCount: number }>('PATCH', ENDPOINTS.alertsReadAll);
    },

    listUsers: async () => (await request<BackendUserDto[]>('GET', ENDPOINTS.users)).map(mapUser),
    createUser: async (input) =>
      mapUser(
        await request<BackendUserDto>('POST', ENDPOINTS.users, {
          email: input.email,
          password: input.password,
          fullName: input.name,
          role: input.role,
        }),
      ),
    updateUser: async (id, patch) =>
      mapUser(
        await request<BackendUserDto>('PUT', ENDPOINTS.user(id), {
          fullName: patch.name,
          role: patch.role,
        }),
      ),
    deleteUser: (id) => request('DELETE', ENDPOINTS.user(id)),

    registerDevice: async (reg) => {
      await request('POST', ENDPOINTS.deviceRegisterToken, { fcmToken: reg.token });
    },
    unregisterDevice: () => request('DELETE', ENDPOINTS.deviceRegisterToken),
  };
}
