/** Client-side form validation (the backend validates again via DataAnnotations). */
import type { SiteInput, UserInput } from './types';

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function validateSiteInput(s: SiteInput): FieldErrors<SiteInput> {
  const e: FieldErrors<SiteInput> = {};
  if (!s.name || !s.name.trim()) e.name = 'Name is required';
  if (!isNum(s.latitude) || s.latitude < -90 || s.latitude > 90) e.latitude = 'Latitude must be between -90 and 90';
  if (!isNum(s.longitude) || s.longitude < -180 || s.longitude > 180) e.longitude = 'Longitude must be between -180 and 180';
  if (!isNum(s.toleranceRadiusM) || s.toleranceRadiusM < 1 || s.toleranceRadiusM > 50000)
    e.toleranceRadiusM = 'Radius must be between 1 and 50,000 m';
  if (!isNum(s.tempMin)) e.tempMin = 'Required';
  if (!isNum(s.tempMax)) e.tempMax = 'Required';
  if (isNum(s.tempMin) && isNum(s.tempMax) && s.tempMin >= s.tempMax) e.tempMax = 'Max must be greater than min';
  if (!isNum(s.humidityMin) || s.humidityMin < 0 || s.humidityMin > 100) e.humidityMin = 'Between 0 and 100';
  if (!isNum(s.humidityMax) || s.humidityMax < 0 || s.humidityMax > 100) e.humidityMax = 'Between 0 and 100';
  if (!e.humidityMin && !e.humidityMax && s.humidityMin >= s.humidityMax) e.humidityMax = 'Max must be greater than min';
  return e;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateUserInput(u: Partial<UserInput>, requirePassword: boolean): FieldErrors<UserInput> {
  const e: FieldErrors<UserInput> = {};
  if (!u.name || !u.name.trim()) e.name = 'Name is required';
  if (!u.email || !EMAIL.test(u.email)) e.email = 'Valid email required';
  if (!u.role) e.role = 'Role is required';
  if (requirePassword) {
    if (!u.password || u.password.length < 6) {
      e.password = 'At least 6 characters';
    } else if (!/[A-Z]/.test(u.password) || !/\d/.test(u.password)) {
      e.password = 'Must contain at least 1 uppercase letter and 1 digit';
    }
  }
  return e;
}
