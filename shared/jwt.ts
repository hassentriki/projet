/**
 * Dependency-free JWT helpers (decode only, never verifies signatures:
 * verification is the backend's job). Works in browsers and Hermes.
 * Handles both standard JWT claims (`sub`, `role`) and ASP.NET Core URI claim names.
 */
import type { Role } from './types';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const CLAIM_SUB = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';
const CLAIM_EMAIL = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress';
const CLAIM_NAME = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name';
const CLAIM_ROLE = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';

function utf8ToBinary(s: string): string {
  return encodeURIComponent(s).replace(/%([0-9A-F]{2})/g, (_m, h: string) =>
    String.fromCharCode(parseInt(h, 16)),
  );
}

function binaryToUtf8(b: string): string {
  let pct = '';
  for (let i = 0; i < b.length; i++) {
    pct += '%' + ('0' + b.charCodeAt(i).toString(16)).slice(-2);
  }
  return decodeURIComponent(pct);
}

export function base64UrlEncode(text: string): string {
  const bin = utf8ToBinary(text);
  let out = '';
  for (let i = 0; i < bin.length; i += 3) {
    const a = bin.charCodeAt(i);
    const b = i + 1 < bin.length ? bin.charCodeAt(i + 1) : NaN;
    const c = i + 2 < bin.length ? bin.charCodeAt(i + 2) : NaN;
    out += CHARS[a >> 2];
    out += CHARS[((a & 3) << 4) | ((isNaN(b) ? 0 : b) >> 4)];
    if (!isNaN(b)) out += CHARS[((b & 15) << 2) | ((isNaN(c) ? 0 : c) >> 6)];
    if (!isNaN(c)) out += CHARS[c & 63];
  }
  return out.replace(/\+/g, '-').replace(/\//g, '_'); // unpadded, URL-safe
}

export function base64UrlDecode(input: string): string {
  const s = input.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  let bin = '';
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < s.length; i++) {
    const v = CHARS.indexOf(s[i]);
    if (v < 0) throw new Error('Invalid base64');
    buffer = (buffer << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bin += String.fromCharCode((buffer >> bits) & 0xff);
    }
  }
  return binaryToUtf8(bin);
}

export interface JwtPayload {
  sub: string;
  role: Role;
  name?: string;
  email?: string;
  exp: number; // seconds since epoch
  iat?: number;
}

function normalizeRole(raw: unknown): Role {
  if (Array.isArray(raw)) return raw.includes('Admin') ? 'Admin' : 'User';
  return raw === 'Admin' ? 'Admin' : 'User';
}

export function decodeJwt(token: string | null | undefined): JwtPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const raw = JSON.parse(base64UrlDecode(parts[1])) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object') return null;
    const sub = String(raw.sub ?? raw[CLAIM_SUB] ?? '');
    const exp = typeof raw.exp === 'number' ? raw.exp : 0;
    return {
      sub,
      role: normalizeRole(raw.role ?? raw[CLAIM_ROLE]),
      name: (raw.name ?? raw[CLAIM_NAME]) as string | undefined,
      email: (raw.email ?? raw[CLAIM_EMAIL]) as string | undefined,
      exp,
      iat: typeof raw.iat === 'number' ? raw.iat : undefined,
    };
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string | null | undefined, skewSeconds = 30): boolean {
  const p = decodeJwt(token);
  if (!p || typeof p.exp !== 'number' || p.exp <= 0) return true;
  return p.exp * 1000 <= Date.now() + skewSeconds * 1000;
}
