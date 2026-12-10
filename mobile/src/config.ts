/**
 * Mobile runtime config.
 *  - USE_MOCK = true  -> in-memory mock API, no backend needed
 *  - USE_MOCK = false -> real Backend API at API_BASE_URL
 *
 * Android emulator reaches the host machine at 10.0.2.2.
 * On a physical device use your computer's LAN IP, or the deployed HTTPS URL.
 */
export const USE_MOCK = false;
export const API_BASE_URL = 'http://10.0.2.2:5211/api';
export const REFRESH_MS = 3_000;
