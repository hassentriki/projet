/**
 * @format
 * Entry point. The FCM background handler MUST be registered here, outside
 * of any React component, so it runs when the app is in background/quit state.
 */
import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

try {
  messaging().setBackgroundMessageHandler(async (remoteMessage) => {
    // Messages with a `notification` block are displayed by the Android system
    // automatically. Handle data-only messages here if the backend ever sends them.
    console.log('[FCM] background message', remoteMessage?.messageId, remoteMessage?.data);
  });
} catch (err) {
  // Allows running in mock mode before google-services.json is configured.
  console.warn('[FCM] background handler unavailable', err);
}

AppRegistry.registerComponent(appName, () => App);
