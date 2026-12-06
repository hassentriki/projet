import { createHttpApi, createMockApi, type ApiClient } from './shared';
import { API_BASE_URL, USE_MOCK } from './config';
import { tokenStore } from './auth/tokenStore';

/** Single switch between mock and real backend (same ApiClient as the web app). */
export const api: ApiClient = USE_MOCK
  ? createMockApi({ getToken: () => tokenStore.get() })
  : createHttpApi({
      baseUrl: API_BASE_URL,
      getToken: () => tokenStore.get(),
      onUnauthorized: () => tokenStore.fireUnauthorized(),
    });
