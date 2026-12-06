import React from 'react';
import { Text } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../auth/AuthContext';
import { useNotifications } from '../notifications/NotificationProvider';
import { useTheme } from '../theme';
import { Loading } from '../components/Common';
import type { RootStackParamList, TabParamList } from './types';
import { LoginScreen } from '../screens/LoginScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { SiteDetailsScreen } from '../screens/SiteDetailsScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { AlertsScreen } from '../screens/AlertsScreen';
import { AccountScreen } from '../screens/AccountScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function Tabs() {
  const t = useTheme();
  const { unreadCount } = useNotifications();
  const icon = (emoji: string) => () => <Text style={{ fontSize: 18 }}>{emoji}</Text>;
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: t.primary,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.border },
        headerStyle: { backgroundColor: t.surface },
        headerTitleStyle: { color: t.text },
      }}>
      <Tab.Screen name="Sites" component={DashboardScreen} options={{ title: 'Sites', tabBarIcon: icon('📍') }} />
      <Tab.Screen
        name="Alerts"
        component={AlertsScreen}
        options={{
          title: 'Alerts',
          tabBarIcon: icon('🔔'),
          tabBarBadge: unreadCount > 0 ? (unreadCount > 99 ? '99+' : unreadCount) : undefined,
        }}
      />
      <Tab.Screen name="Account" component={AccountScreen} options={{ title: 'Account', tabBarIcon: icon('👤') }} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { user, loading } = useAuth();
  const t = useTheme();
  if (loading) return <Loading label="Loading…" />;

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: t.surface },
        headerTitleStyle: { color: t.text },
        headerTintColor: t.primary,
      }}>
      {user ? (
        <>
          <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <Stack.Screen name="SiteDetails" component={SiteDetailsScreen} options={({ route }) => ({ title: route.params.siteName ?? 'Site details' })} />
          <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'Measurement history' }} />
        </>
      ) : (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      )}
    </Stack.Navigator>
  );
}
