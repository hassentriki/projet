import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { useNotifications } from '../notifications/NotificationProvider';
import { usePaged } from '../hooks/usePaged';
import { useTheme } from '../theme';
import { AppButton, Card, EmptyView, ErrorView } from '../components/Common';
import type { RootStackParamList } from '../navigation/types';
import { directionLabel, formatDateTime, formatNumber, type Alert } from '../shared';

export function AlertsScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { can } = useAuth();
  const { refreshUnread } = useNotifications();
  const canAck = can('alerts:ack');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const list = usePaged<Alert>((page) => api.listAlerts({ unreadOnly, page, pageSize: 20 }), [unreadOnly]);

  async function markRead(a: Alert) {
    if (a.read || !canAck) return;
    list.patchItem((x) => x.id === a.id, { read: true }); // optimistic
    try {
      await api.markAlertRead(a.id);
      refreshUnread();
    } catch (e) {
      list.patchItem((x) => x.id === a.id, { read: false });
      setActionError(e instanceof Error ? e.message : 'Could not mark as read');
    }
  }

  async function markAll() {
    setActionError(null);
    try {
      await api.markAllAlertsRead();
      list.refresh();
      refreshUnread();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Action failed');
    }
  }

  const chip = (label: string, active: boolean, onPress: () => void) => (
    <Pressable onPress={onPress} style={[s.chip, { borderColor: active ? t.primary : t.border, backgroundColor: active ? t.primary : t.surface }]}>
      <Text style={{ color: active ? t.primaryInk : t.text, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={s.toolbar}>
        {chip('All', !unreadOnly, () => setUnreadOnly(false))}
        {chip('Unread', unreadOnly, () => setUnreadOnly(true))}
        <View style={{ flex: 1 }} />
        {canAck && <AppButton title="Mark all read" kind="secondary" onPress={markAll} />}
      </View>
      {actionError ? <Text style={{ color: t.danger, paddingHorizontal: 12 }}>{actionError}</Text> : null}

      {list.error && !list.items.length ? (
        <ErrorView message={list.error} onRetry={list.refresh} />
      ) : (
        <FlatList
          data={list.items}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{ padding: 12, flexGrow: 1 }}
          onEndReached={list.loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} />}
          ListEmptyComponent={list.loading ? <ActivityIndicator color={t.primary} style={{ marginTop: 32 }} /> : <EmptyView text="No alerts 🎉" />}
          ListFooterComponent={list.loading && list.items.length ? <ActivityIndicator color={t.primary} style={{ margin: 12 }} /> : null}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                markRead(item);
                nav.navigate('SiteDetails', { siteId: item.siteId, siteName: item.siteName });
              }}>
              <Card style={{ marginBottom: 10, opacity: item.read ? 0.65 : 1, borderLeftWidth: 4, borderLeftColor: item.read ? t.border : t.danger }}>
                <View style={s.row}>
                  <Text style={{ color: t.text, fontWeight: '700', flexShrink: 1 }}>{item.siteName}</Text>
                  {!item.read && <Text style={{ color: t.danger, fontWeight: '700', fontSize: 12 }}>NEW</Text>}
                </View>
                <Text style={{ color: t.text, marginTop: 4 }}>
                  {item.metric === 'TEMPERATURE' ? '🌡️ Temperature' : '💧 Humidity'}:{' '}
                  <Text style={{ color: t.danger, fontWeight: '700' }}>
                    {formatNumber(item.measuredValue)} {item.unit}
                  </Text>
                </Text>
                <Text style={{ color: t.muted }}>
                  {directionLabel(item.direction)} ({formatNumber(item.thresholdValue)} {item.unit})
                </Text>
                <Text style={{ color: t.muted, fontSize: 12, marginTop: 4 }}>{formatDateTime(item.timestamp)}</Text>
              </Card>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
