import React from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/auth/AuthContext';
import { NotificationProvider } from './src/notifications/NotificationProvider';
import { RootNavigator } from './src/navigation/RootNavigator';
import { navigationRef } from './src/navigation/navigationRef';

export default function App() {
  const dark = useColorScheme() === 'dark';
  return (
    <SafeAreaProvider>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <AuthProvider>
        <NavigationContainer ref={navigationRef}>
          <NotificationProvider>
            <RootNavigator />
          </NotificationProvider>
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
