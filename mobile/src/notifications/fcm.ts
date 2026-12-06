import messaging, { type FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform } from 'react-native';
import type { PushData } from '../shared';

/** Android 13+ requires the runtime POST_NOTIFICATIONS permission. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
    const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    if (res !== PermissionsAndroid.RESULTS.GRANTED) return false;
  }
  const status = await messaging().requestPermission(); // no-op prompt on Android, needed on iOS
  return (
    status === messaging.AuthorizationStatus.AUTHORIZED ||
    status === messaging.AuthorizationStatus.PROVISIONAL
  );
}

export function getFcmToken(): Promise<string> {
  return messaging().getToken();
}

export function onFcmTokenRefresh(cb: (token: string) => void): () => void {
  return messaging().onTokenRefresh(cb);
}

/** App in foreground: Android does NOT show a system notification, so the UI must. */
export function onForegroundMessage(cb: (m: FirebaseMessagingTypes.RemoteMessage) => void): () => void {
  return messaging().onMessage(async (m) => cb(m));
}

/** Notification tapped while app was in background. */
export function onNotificationTapped(cb: (m: FirebaseMessagingTypes.RemoteMessage) => void): () => void {
  return messaging().onNotificationOpenedApp(cb);
}

/** Notification tapped while app was killed (cold start). */
export function getInitialNotification(): Promise<FirebaseMessagingTypes.RemoteMessage | null> {
  return messaging().getInitialNotification();
}

export function parsePushData(m: FirebaseMessagingTypes.RemoteMessage): Partial<PushData> {
  const d = (m.data ?? {}) as Record<string, string>;
  return {
    type: (d.type as PushData['type']) ?? 'ALERT',
    alertId: d.alertId,
    locationId: d.locationId ?? d.siteId,
    locationName: d.locationName ?? d.siteName,
    metric: d.metric,
    severity: d.severity,
    measuredValue: d.measuredValue,
    thresholdValue: d.thresholdValue,
  };
}

export async function deleteFcmToken(): Promise<void> {
  try {
    await messaging().deleteToken();
  } catch {
    /* ignore */
  }
}
