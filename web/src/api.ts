import { createHttpApi, createMockApi, type ApiClient } from './shared';
import { API_BASE_URL, USE_MOCK } from './config';
import { tokenStore } from './auth/tokenStore';

/**
 * The ONLY place that decides mock vs. real backend.
 * Every component imports `api` from here and uses the ApiClient interface.
 */
export const api: ApiClient = USE_MOCK
  ? createMockApi({
      getToken: () => tokenStore.get(),
      persist: {
        load: () => localStorage.getItem('iot.mock'),
        save: (s) => localStorage.setItem('iot.mock', s),
      },
    })
  : createHttpApi({
      baseUrl: API_BASE_URL,
      getToken: () => tokenStore.get(),
      onUnauthorized: () => tokenStore.fireUnauthorized(),
    });
