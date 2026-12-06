import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { tokenStore } from './tokenStore';
import { can as canDo, isTokenExpired, type Permission, type User } from '../shared';

interface AuthState {
  user: User | null;
  loading: boolean;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  can(permission: Permission): boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    await tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    tokenStore.setUnauthorizedHandler(() => {
      logout();
    });
    let alive = true;
    (async () => {
      const token = await tokenStore.load();
      if (!token || isTokenExpired(token)) {
        await tokenStore.clear();
      } else {
        try {
          const me = await api.me();
          if (alive) setUser(me);
        } catch {
          await tokenStore.clear();
        }
      }
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
      tokenStore.setUnauthorizedHandler(null);
    };
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    await tokenStore.set(res.token);
    setUser(res.user);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, loading, login, logout, can: (p) => canDo(user?.role, p) }),
    [user, loading, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
