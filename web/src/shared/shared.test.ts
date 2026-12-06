/**
 * Unit tests for the shared layer (run with Vitest from /web: `npm test`).
 * They exercise the mock API through the same ApiClient interface the UI uses.
 */
import { describe, expect, it } from 'vitest';
import { ApiError, base64UrlEncode, can, createMockApi, decodeJwt, isTokenExpired, validateSiteInput } from './index';

function makeApi() {
  let token: string | null = null;
  const api = createMockApi({ getToken: () => token, latencyMs: 0 });
  return {
    api,
    loginAs: async (email: string, pw: string) => {
      const res = await api.login(email, pw);
      token = res.token;
      return res;
    },
  };
}

describe('auth + roles', () => {
  it('rejects bad credentials', async () => {
    const { api } = makeApi();
    await expect(api.login('admin@iotmonitor.local', 'wrong')).rejects.toMatchObject({ status: 401 });
  });

  it('issues a decodable JWT carrying the role', async () => {
    const { loginAs } = makeApi();
    const { token } = await loginAs('admin@iotmonitor.local', 'Admin123!');
    const p = decodeJwt(token)!;
    expect(p.role).toBe('Admin');
    expect(isTokenExpired(token)).toBe(false);
  });

  it('decodes ASP.NET Core URI claims from backend JWTs', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const payload = {
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': 'user-42',
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': 'admin@iotmonitor.local',
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': 'Admin',
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': 'Admin',
      exp,
    };
    const token = `${base64UrlEncode('{"alg":"HS256"}')}.${base64UrlEncode(JSON.stringify(payload))}.sig`;
    const decoded = decodeJwt(token)!;
    expect(decoded.sub).toBe('user-42');
    expect(decoded.role).toBe('Admin');
    expect(decoded.email).toBe('admin@iotmonitor.local');
  });

  it('only Admin can list users', async () => {
    const { api, loginAs } = makeApi();
    await loginAs('user@iotmonitor.local', 'User123!');
    await expect(api.listUsers()).rejects.toBeInstanceOf(ApiError);
    await loginAs('admin@iotmonitor.local', 'Admin123!');
    expect((await api.listUsers()).length).toBeGreaterThan(0);
  });

  it('User cannot write sites; permissions matrix agrees', async () => {
    const { api, loginAs } = makeApi();
    await loginAs('user@iotmonitor.local', 'User123!');
    expect(can('User', 'sites:write')).toBe(false);
    await expect(api.deleteSite('1')).rejects.toMatchObject({ status: 403 });
  });
});

describe('stats', () => {
  it('min <= avg <= max for every period', async () => {
    const { api, loginAs } = makeApi();
    await loginAs('user@iotmonitor.local', 'User123!');
    for (const period of ['24h', '7d', '30d'] as const) {
      const s = await api.getSiteStats('1', period);
      expect(s.temperature.min).toBeLessThanOrEqual(s.temperature.avg);
      expect(s.temperature.avg).toBeLessThanOrEqual(s.temperature.max);
      expect(s.humidity.min).toBeLessThanOrEqual(s.humidity.max);
      expect(s.series.length).toBeGreaterThan(0);
    }
  });
});

describe('alerts', () => {
  it('marks an alert as read and lowers the unread count', async () => {
    const { api, loginAs } = makeApi();
    await loginAs('user@iotmonitor.local', 'User123!');
    const before = await api.getUnreadAlertCount();
    const { items } = await api.listAlerts({ unreadOnly: true, pageSize: 5 });
    if (!items.length) return;
    await api.markAlertRead(items[0].id);
    expect(await api.getUnreadAlertCount()).toBe(before - 1);
  });
});

describe('validation', () => {
  it('flags bad GPS and inverted thresholds', () => {
    const e = validateSiteInput({
      name: '',
      latitude: 120,
      longitude: 0,
      toleranceRadiusM: 0,
      tempMin: 30,
      tempMax: 10,
      humidityMin: 20,
      humidityMax: 80,
      active: true,
    });
    expect(e.name).toBeDefined();
    expect(e.latitude).toBeDefined();
    expect(e.toleranceRadiusM).toBeDefined();
    expect(e.tempMax).toBeDefined();
    expect(e.humidityMax).toBeUndefined();
  });
});

describe('sites & users CRUD', () => {
  it('allows Admin to create, update, and delete a site', async () => {
    const { api, loginAs } = makeApi();
    await loginAs('admin@iotmonitor.local', 'Admin123!');
    const created = await api.createSite({
      name: 'Bizerte Depot',
      description: 'Cold chain',
      latitude: 37.2744,
      longitude: 9.8739,
      toleranceRadiusM: 120,
      tempMin: 12,
      tempMax: 24,
      humidityMin: 30,
      humidityMax: 65,
      active: true,
    });
    expect(created.id).toBeTruthy();
    const { id: _id, status: _st, lastMeasurement: _lm, createdAt: _ca, ...siteInput } = created;
    const updated = await api.updateSite(created.id, { ...siteInput, name: 'Bizerte Hub' });
    expect(updated.name).toBe('Bizerte Hub');
    await api.deleteSite(created.id);
    await expect(api.getSite(created.id)).rejects.toMatchObject({ status: 404 });
  });

  it('allows Admin to manage users and prevents self-deletion', async () => {
    const { api, loginAs } = makeApi();
    const { user: me } = await loginAs('admin@iotmonitor.local', 'Admin123!');
    await expect(api.deleteUser(me.id)).rejects.toMatchObject({ status: 400 });

    const created = await api.createUser({
      name: 'New Tech',
      email: 'tech@iotmonitor.local',
      role: 'User',
      password: 'Password1',
    });
    await expect(
      api.createUser({
        name: 'Dup Tech',
        email: 'tech@iotmonitor.local',
        role: 'User',
        password: 'Password1',
      }),
    ).rejects.toMatchObject({ status: 409 });

    const updated = await api.updateUser(created.id, { name: 'Senior Tech', role: 'Admin' });
    expect(updated.role).toBe('Admin');
    await api.deleteUser(created.id);
  });

  it('registers and unregisters mobile push device tokens', async () => {
    const { api, loginAs } = makeApi();
    await loginAs('user@iotmonitor.local', 'User123!');
    await expect(api.registerDevice({ token: 'fcm-test-token', platform: 'android' })).resolves.toBeUndefined();
    await expect(api.unregisterDevice('fcm-test-token')).resolves.toBeUndefined();
  });
});
