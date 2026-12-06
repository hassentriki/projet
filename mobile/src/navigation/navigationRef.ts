import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';
import type { PushData } from '../shared';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/** Runs `fn` once the navigator is mounted (needed for cold-start notification taps). */
function whenReady(fn: () => void, attempts = 50) {
  if (navigationRef.isReady()) return fn();
  if (attempts <= 0) return;
  setTimeout(() => whenReady(fn, attempts - 1), 100);
}

/** Navigates to the alert center when the user taps a push notification. */
export function openFromPush(_data?: Partial<PushData> | null) {
  whenReady(() => navigationRef.navigate('Tabs', { screen: 'Alerts' }));
}
