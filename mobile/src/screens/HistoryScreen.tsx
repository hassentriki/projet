import React, { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api';
import { usePaged } from '../hooks/usePaged';
import { useAsync } from '../hooks/useAsync';
import { useTheme } from '../theme';
import { EmptyView, ErrorView, PeriodTabs } from '../components/Common';
import type { RootStackParamList } from '../navigation/types';
import { formatDateTime, formatHumidity, formatTemp, type Measurement, type Period } from '../shared';

type Props = NativeStackScreenProps<RootStackParamList, 'History'>;

export function HistoryScreen({ route }: Props) {
  const { siteId } = route.params;
  const t = useTheme();
  const [period, setPeriod] = useState<Period>('24h');

  const site = useAsync(() => api.getSite(siteId), [siteId]);
  const list = usePaged<Measurement>((page) => api.getMeasurements(siteId, { period, page, pageSize: 30 }), [siteId, period]);

  const tempBad = (m: Measurement) => !!site.data && (m.temperature > site.data.tempMax || m.temperature < site.data.tempMin);
  const humBad = (m: Measurement) => !!site.data && (m.humidity > site.data.humidityMax || m.humidity < site.data.humidityMin);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ padding: 12 }}>
        <PeriodTabs value={period} onChange={setPeriod} />
        <Text style={{ color: t.muted, marginTop: 8 }}>{list.total} measurements</Text>
      </View>

      {list.error && !list.items.length ? (
        <ErrorView message={list.error} onRetry={list.refresh} />
      ) : (
        <FlatList
          data={list.items}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 16, flexGrow: 1 }}
          onEndReached={list.loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} />}
          ListEmptyComponent={list.loading ? <ActivityIndicator color={t.primary} style={{ marginTop: 32 }} /> : <EmptyView text="No measurements in this period." />}
          ListFooterComponent={list.loading && list.items.length ? <ActivityIndicator color={t.primary} style={{ margin: 12 }} /> : null}
          renderItem={({ item }) => (
            <View style={[s.row, { borderBottomColor: t.border }]}>
              <Text style={{ color: t.muted, flex: 1.4 }}>{formatDateTime(item.timestamp)}</Text>
              <Text style={[s.val, { color: tempBad(item) ? t.danger : t.text }]}>{formatTemp(item.temperature)}</Text>
              <Text style={[s.val, { color: humBad(item) ? t.danger : t.text }]}>{formatHumidity(item.humidity)}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  val: { flex: 1, textAlign: 'right', fontWeight: '600' },
});
