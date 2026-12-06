import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'iot.token';
let memory: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

/**
 * The API layer needs a synchronous getToken(), so the token is cached in
 * memory and mirrored to AsyncStorage. For production hardening, swap the
 * storage calls for react-native-keychain (Android Keystore).
 */
export const tokenStore = {
  async load(): Promise<string | null> {
    try {
      memory = await AsyncStorage.getItem(KEY);
    } catch {
      memory = null;
    }
    return memory;
  },
  get(): string | null {
    return memory;
  },
  async set(token: string): Promise<void> {
    memory = token;
    try {
      await AsyncStorage.setItem(KEY, token);
    } catch {
      /* ignore */
    }
  },
  async clear(): Promise<void> {
    memory = null;
    try {
      await AsyncStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
  setUnauthorizedHandler(fn: (() => void) | null) {
    unauthorizedHandler = fn;
  },
  fireUnauthorized() {
    unauthorizedHandler?.();
  },
};
