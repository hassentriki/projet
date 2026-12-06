/**
 * SHARED DATA MODELS
 * Source of truth: /shared (copied into web/src/shared and mobile/src/shared
 * by scripts/sync-shared.sh or scripts/sync-shared.ps1). Do not edit the copies.
 *
 * These types normalize the ASP.NET Core Backend API DTOs for both Web and Mobile.
 */

export type Role = 'Admin' | 'User';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  hasFcmToken?: boolean;
  active: boolean;
  createdAt: string; // ISO 8601
}

export interface UserInput {
  name: string;
  email: string;
  role: Role;
  password: string; // required on create
}

export interface UserUpdate {
  name: string;
  role: Role;
}

export interface AuthResponse {
  token: string; // JWT
  expiresAt?: string;
  user: User;
}

export type SiteStatus = 'OK' | 'ALERT' | 'OFFLINE';

export interface Measurement {
  id: string;
  siteId: string;
  temperature: number; // °C
  humidity: number; // % RH
  timestamp: string; // ISO 8601
  latitude?: number;
  longitude?: number;
  deviceId?: string | null;
}

export interface Site {
  id: string;
  name: string;
  description?: string;
  address?: string;
  latitude: number;
  longitude: number;
  toleranceRadiusM: number; // GPS tolerance radius, metres
  tempMin: number;
  tempMax: number;
  humidityMin: number;
  humidityMax: number;
  active: boolean;
  status: SiteStatus;
  lastMeasurement: Measurement | null;
  createdAt: string;
}

export type SiteInput = Omit<Site, 'id' | 'status' | 'lastMeasurement' | 'createdAt'>;

export type Period = '24h' | '7d' | '30d';

export interface MetricStats {
  min: number;
  max: number;
  avg: number;
}

export interface SeriesPoint {
  timestamp: string;
  temperature: number;
  humidity: number;
}

export interface SiteStats {
  siteId: string;
  period: Period;
  count: number;
  temperature: MetricStats;
  humidity: MetricStats;
  series: SeriesPoint[];
}

export type AlertMetric = 'TEMPERATURE' | 'HUMIDITY';
export type AlertDirection = 'ABOVE_MAX' | 'BELOW_MIN';
export type AlertSeverity = 'Warning' | 'Critical';

export interface Alert {
  id: string;
  siteId: string;
  siteName: string;
  metric: AlertMetric;
  direction: AlertDirection;
  severity?: AlertSeverity;
  message?: string;
  measuredValue: number;
  thresholdValue: number; // the threshold that was exceeded
  unit: string; // '°C' | '%'
  timestamp: string;
  read: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number; // 1-based
  pageSize: number;
}

export interface MeasurementQuery {
  period: Period;
  page?: number;
  pageSize?: number;
}

export interface AlertQuery {
  siteId?: string;
  unreadOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export type DevicePlatform = 'android' | 'ios' | 'web';

export interface DeviceRegistration {
  token: string; // FCM registration token
  platform: DevicePlatform;
}

/**
 * Contract for the FCM message `data` payload sent by the backend FcmService
 * (all FCM data values are strings).
 */
export interface PushData {
  type?: 'ALERT';
  alertId: string;
  locationId: string;
  locationName?: string;
  metric?: string;
  severity?: string;
  measuredValue?: string;
  thresholdValue?: string;
}
