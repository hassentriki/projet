import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { useNotifications } from '../notifications/NotificationProvider';
import { useTheme } from '../theme';
import { AppButton, Card } from '../components/Common';
import { USE_MOCK } from '../config';
import { ROLE_LABELS } from '../shared';

const PUSH_TEXT = {
  idle: 'Not registered',
  denied: 'Permission denied – enable notifications in Android settings',
  registered: 'Registered ✔',
  error: 'Registration failed',
} as const;

export function AccountScreen() {
  const t = useTheme();
  const { user, logout } = useAuth();
  const { pushStatus, pushError, fcmToken, unregisterDevice } = useNotifications();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await unregisterDevice(); // must run while the JWT is still valid
      await logout();
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ padding: 12, gap: 12 }}>
      <Card>
        <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>{user?.name}</Text>
        <Text style={{ color: t.muted }}>{user?.email}</Text>
        <Text style={{ color: t.primary, fontWeight: '700', marginTop: 6 }}>{user ? ROLE_LABELS[user.role] : ''}</Text>
      </Card>

      <Card>
        <Text style={{ color: t.text, fontWeight: '700', marginBottom: 4 }}>Push notifications</Text>
        <Text style={{ color: pushStatus === 'registered' ? t.ok : pushStatus === 'idle' ? t.muted : t.danger }}>{PUSH_TEXT[pushStatus]}</Text>
        {pushError ? <Text style={{ color: t.muted, fontSize: 12, marginTop: 4 }}>{pushError}</Text> : null}
        {fcmToken ? (
          <View style={{ marginTop: 8 }}>
            <Text style={{ color: t.muted, fontSize: 11 }}>Device token (for testing in the Firebase console)</Text>
            <Text selectable style={{ color: t.text, fontSize: 11 }}>
              {fcmToken}
            </Text>
          </View>
        ) : null}
      </Card>

      <Card>
        <Text style={{ color: t.muted, fontSize: 12 }}>Data source: {USE_MOCK ? 'mock API (demo data)' : 'Backend API'}</Text>
      </Card>

      <AppButton title="Sign out" kind="danger" onPress={signOut} loading={busy} />
    </ScrollView>
  );
}
