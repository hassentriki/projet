import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../theme';
import { REFRESH_MS } from '../config';
import { openFromPush } from '../navigation/navigationRef';
import {
  deleteFcmToken,
  ensureNotificationPermission,
  getFcmToken,
  getInitialNotification,
  onFcmTokenRefresh,
  onForegroundMessage,
  onNotificationTapped,
  parsePushData,
} from './fcm';

export type PushStatus = 'idle' | 'denied' | 'registered' | 'error';

interface Banner {
  title: string;
  body: string;
  data: ReturnType<typeof parsePushData>;
}

interface NotificationState {
  unreadCount: number;
  refreshUnread(): void;
  pushStatus: PushStatus;
  pushError: string | null;
  fcmToken: string | null;
  /** Call BEFORE logging out, while the JWT is still valid. */
  unregisterDevice(): Promise<void>;
}

const Ctx = createContext<NotificationState | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [pushStatus, setPushStatus] = useState<PushStatus>('idle');
  const [pushError, setPushError] = useState<string | null>(null);
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const tokenRef = useRef<string | null>(null);

  const refreshUnread = useCallback(() => {
    api
      .getUnreadAlertCount()
      .then(setUnreadCount)
      .catch(() => undefined);
  }, []);

  // Unread badge: on login + polling.
  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    refreshUnread();
    const id = setInterval(refreshUnread, REFRESH_MS / 2);
    return () => clearInterval(id);
  }, [user, refreshUnread]);

  // FCM: permission -> token -> register with backend -> listeners.
  useEffect(() => {
    if (!user) return;
    let alive = true;
    const unsubs: (() => void)[] = [];

    const register = async (token: string) => {
      tokenRef.current = token;
      await api.registerDevice({ token, platform: 'android' });
      if (alive) {
        setFcmToken(token);
        setPushStatus('registered');
        setPushError(null);
      }
    };

    (async () => {
      try {
        const granted = await ensureNotificationPermission();
        if (!granted) {
          if (alive) setPushStatus('denied');
          return;
        }
        await register(await getFcmToken());
        unsubs.push(onFcmTokenRefresh((t) => register(t).catch(() => undefined)));
      } catch (e) {
        // Typical causes: missing google-services.json, no Google Play services, backend unreachable.
        if (alive) {
          setPushStatus('error');
          setPushError(e instanceof Error ? e.message : String(e));
        }
      }

      try {
        unsubs.push(
          onForegroundMessage((m) => {
            refreshUnread();
            setBanner({
              title: m.notification?.title ?? 'New alert',
              body: m.notification?.body ?? 'A monitored site exceeded its thresholds.',
              data: parsePushData(m),
            });
          }),
        );
        unsubs.push(
          onNotificationTapped((m) => {
            refreshUnread();
            openFromPush(parsePushData(m));
          }),
        );
        const initial = await getInitialNotification();
        if (initial) openFromPush(parsePushData(initial));
      } catch {
        /* messaging unavailable: already surfaced through pushStatus */
      }
    })();

    return () => {
      alive = false;
      unsubs.forEach((u) => u());
    };
  }, [user, refreshUnread]);

  // Auto-hide the in-app banner.
  useEffect(() => {
    if (!banner) return;
    const id = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(id);
  }, [banner]);

  const unregisterDevice = useCallback(async () => {
    const token = tokenRef.current;
    if (token) {
      try {
        await api.unregisterDevice(token);
      } catch {
        /* best effort */
      }
      await deleteFcmToken();
    }
    tokenRef.current = null;
    setFcmToken(null);
    setPushStatus('idle');
  }, []);

  const value = useMemo<NotificationState>(
    () => ({ unreadCount, refreshUnread, pushStatus, pushError, fcmToken, unregisterDevice }),
    [unreadCount, refreshUnread, pushStatus, pushError, fcmToken, unregisterDevice],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {banner && (
        <ForegroundBanner
          banner={banner}
          onPress={() => {
            openFromPush(banner.data);
            setBanner(null);
          }}
          onDismiss={() => setBanner(null)}
        />
      )}
    </Ctx.Provider>
  );
}

function ForegroundBanner({ banner, onPress, onDismiss }: { banner: Banner; onPress: () => void; onDismiss: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      accessibilityRole="alert"
      onPress={onPress}
      onLongPress={onDismiss}
      style={[s.banner, { top: insets.top + 8, backgroundColor: t.surface, borderColor: t.danger }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.danger, fontWeight: '700' }}>🔔 {banner.title}</Text>
        <Text style={{ color: t.text, marginTop: 2 }}>{banner.body}</Text>
      </View>
    </Pressable>
  );
}

export function useNotifications(): NotificationState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useNotifications must be used inside <NotificationProvider>');
  return ctx;
}

const s = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 12,
    right: 12,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
});
