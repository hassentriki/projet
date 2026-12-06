import React, { useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../api';
import { REFRESH_MS } from '../config';
import { useAsync } from '../hooks/useAsync';
import { useTheme } from '../theme';
import { Card, EmptyView, ErrorView, Loading, Pill } from '../components/Common';
import type { RootStackParamList } from '../navigation/types';
import { formatHumidity, formatTemp, type Site } from '../shared';

export function DashboardScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const sites = useAsync(() => api.listSites(), [], REFRESH_MS);

  const summary = useMemo(() => {
    const list = sites.data ?? [];
    return {
      ok: list.filter((s) => s.status === 'OK').length,
      alert: list.filter((s) => s.status === 'ALERT').length,
      offline: list.filter((s) => s.status === 'OFFLINE').length,
    };
  }, [sites.data]);

  if (sites.loading && !sites.data) return <Loading />;
  if (sites.error && !sites.data) return <ErrorView message={sites.error} onRetry={sites.reload} />;

  const renderItem = ({ item }: { item: Site }) => (
    <Pressable onPress={() => nav.navigate('SiteDetails', { siteId: item.id, siteName: item.name })} accessibilityRole="button">
      <Card style={{ marginBottom: 10 }}>
        <View style={s.row}>
          <Text style={[s.name, { color: t.text }]}>{item.name}</Text>
          <Pill status={item.status} />
        </View>
        {item.description || item.address ? <Text style={{ color: t.muted, marginBottom: 8 }}>{item.description || item.address}</Text> : null}
        <View style={s.row}>
          <Text style={{ color: t.temp, fontSize: 20, fontWeight: '700' }}>🌡️ {item.lastMeasurement ? formatTemp(item.lastMeasurement.temperature) : '–'}</Text>
          <Text style={{ color: t.hum, fontSize: 20, fontWeight: '700' }}>💧 {item.lastMeasurement ? formatHumidity(item.lastMeasurement.humidity) : '–'}</Text>
        </View>
      </Card>
    </Pressable>
  );

  return (
    <FlatList
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ padding: 12, flexGrow: 1 }}
      data={sites.data ?? []}
      keyExtractor={(x) => x.id}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={sites.loading && !!sites.data} onRefresh={sites.reload} />}
      ListHeaderComponent={
        <View style={s.summary}>
          <Text style={{ color: t.ok, fontWeight: '700' }}>● {summary.ok} normal</Text>
          <Text style={{ color: t.danger, fontWeight: '700' }}>● {summary.alert} alert</Text>
          <Text style={{ color: t.muted, fontWeight: '700' }}>● {summary.offline} offline</Text>
        </View>
      }
      ListEmptyComponent={<EmptyView text="No monitoring sites." />}
    />
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  name: { fontSize: 17, fontWeight: '700', flexShrink: 1, marginRight: 8 },
  summary: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 10 },
});
