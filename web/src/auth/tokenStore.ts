const KEY = 'iot.token';
let memory: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export const tokenStore = {
  get(): string | null {
    if (memory) return memory;
    try {
      memory = localStorage.getItem(KEY);
    } catch {
      /* storage unavailable */
    }
    return memory;
  },
  set(token: string) {
    memory = token;
    try {
      localStorage.setItem(KEY, token);
    } catch {
      /* ignore */
    }
  },
  clear() {
    memory = null;
    try {
      localStorage.removeItem(KEY);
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
