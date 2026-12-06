/**
 * SHARED CONSTANTS: roles, permissions, periods, endpoint map.
 * Source of truth: /shared (copied by scripts/sync-shared.sh / .ps1).
 */
import type { Period, Role } from './types';

export const ROLES: Role[] = ['Admin', 'User'];

export const ROLE_LABELS: Record<Role, string> = {
  Admin: 'Administrator',
  User: 'User',
};

export type Permission =
  | 'sites:read'
  | 'sites:write'
  | 'alerts:read'
  | 'alerts:ack'
  | 'users:manage';

const MATRIX: Record<Role, Permission[]> = {
  Admin: ['sites:read', 'sites:write', 'alerts:read', 'alerts:ack', 'users:manage'],
  User: ['sites:read', 'alerts:read', 'alerts:ack'],
};

/** UI-level permission check. The backend remains the authority (403). */
export function can(role: Role | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return MATRIX[role]?.includes(permission) ?? false;
}

export const PERIODS: { value: Period; label: string; hours: number }[] = [
  { value: '24h', label: '24 hours', hours: 24 },
  { value: '7d', label: '7 days', hours: 24 * 7 },
  { value: '30d', label: '30 days', hours: 24 * 30 },
];

export function periodHours(p: Period): number {
  return PERIODS.find((x) => x.value === p)!.hours;
}

/**
 * Endpoint paths relative to the API base URL (`/api`).
 * Matches the ASP.NET Core controllers in `Système de Monitoring IoT/Controllers`.
 */
export const ENDPOINTS = {
  login: '/auth/login', // POST {email,password} -> AuthResponse
  me: '/auth/me', // GET -> UserDto

  locations: '/locations', // GET list, POST create (Admin)
  location: (id: string) => `/locations/${encodeURIComponent(id)}`, // GET, PUT (Admin), DELETE (Admin)

  readingsByLocation: (id: string) => `/readings/location/${encodeURIComponent(id)}`, // GET ?period=
  readingsStats: (id: string) => `/readings/location/${encodeURIComponent(id)}/stats`, // GET ?period=

  alerts: '/alerts', // GET ?locationId&unreadOnly
  alertRead: (id: string) => `/alerts/${encodeURIComponent(id)}/read`, // PATCH
  alertsReadAll: '/alerts/read-all', // PATCH ?locationId=

  users: '/users', // GET list, POST create (Admin)
  user: (id: string) => `/users/${encodeURIComponent(id)}`, // PUT, DELETE (Admin)

  deviceRegisterToken: '/devices/register-token', // POST {fcmToken}, DELETE
} as const;
