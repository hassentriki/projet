import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api';
import { REFRESH_MS } from '../config';
import { useAsync } from '../hooks/useAsync';
import { useTheme } from '../theme';
import { AppButton, Card, ErrorView, Loading, PeriodTabs, Pill, StatTile } from '../components/Common';
import { LineChart } from '../components/LineChart';
import type { RootStackParamList } from '../navigation/types';
import { formatDateTime, formatHumidity, formatNumber, formatTemp, formatTick, type Period } from '../shared';

type Props = NativeStackScreenProps<RootStackParamList, 'SiteDetails'>;

export function SiteDetailsScreen({ route, navigation }: Props) {
  const { siteId } = route.params;
  const t = useTheme();
  const [period, setPeriod] = useState<Period>('24h');
  const [refreshing, setRefreshing] = useState(false);

  const site = useAsync(() => api.getSite(siteId), [siteId], REFRESH_MS);
  const stats = useAsync(() => api.getSiteStats(siteId, period), [siteId, period], REFRESH_MS);

  React.useEffect(() => {
    if (!site.loading && !stats.loading) setRefreshing(false);
  }, [site.loading, stats.loading]);

  if (site.error && !site.data) return <ErrorView message={site.error} onRetry={site.reload} />;
  if (!site.data) return <Loading />;

  const st = site.data;
  const sx = stats.data;
  const series = sx?.series ?? [];
  const first = series[0]?.timestamp;
  const last = series[series.length - 1]?.timestamp;

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ padding: 12, gap: 12 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            site.reload();
            stats.reload();
          }}
        />
      }>
      <Card>
        <View style={s.row}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', flexShrink: 1 }}>{st.name}</Text>
          <Pill status={st.status} />
        </View>
        {st.description || st.address ? <Text style={{ color: t.muted }}>{st.description || st.address}</Text> : null}
        <View style={[s.row, { marginTop: 12 }]}>
          <Text style={{ color: t.temp, fontSize: 24, fontWeight: '800' }}>🌡️ {st.lastMeasurement ? formatTemp(st.lastMeasurement.temperature) : '–'}</Text>
          <Text style={{ color: t.hum, fontSize: 24, fontWeight: '800' }}>💧 {st.lastMeasurement ? formatHumidity(st.lastMeasurement.humidity) : '–'}</Text>
        </View>
        {st.lastMeasurement ? <Text style={{ color: t.muted, fontSize: 12 }}>Updated {formatDateTime(st.lastMeasurement.timestamp)}</Text> : null}
        <View style={[s.meta, { borderTopColor: t.border }]}>
          <Text style={{ color: t.muted }}>
            GPS {st.latitude.toFixed(5)}, {st.longitude.toFixed(5)} · radius {st.toleranceRadiusM} m
          </Text>
          <Text style={{ color: t.muted }}>
            Thresholds: {formatNumber(st.tempMin, 0)}–{formatNumber(st.tempMax, 0)} °C · {formatNumber(st.humidityMin, 0)}–{formatNumber(st.humidityMax, 0)} %
          </Text>
        </View>
      </Card>

      <PeriodTabs value={period} onChange={setPeriod} />

      {stats.error && <ErrorView message={stats.error} onRetry={stats.reload} />}
      {stats.loading && !sx && <Loading />}

      {sx && (
        <>
          <View style={s.tiles}>
            <StatTile label="Temp min" value={formatTemp(sx.temperature.min)} color={t.temp} />
            <StatTile label="Temp avg" value={formatTemp(sx.temperature.avg)} color={t.temp} />
            <StatTile label="Temp max" value={formatTemp(sx.temperature.max)} color={t.temp} />
          </View>
          <View style={s.tiles}>
            <StatTile label="Hum min" value={formatHumidity(sx.humidity.min)} color={t.hum} />
            <StatTile label="Hum avg" value={formatHumidity(sx.humidity.avg)} color={t.hum} />
            <StatTile label="Hum max" value={formatHumidity(sx.humidity.max)} color={t.hum} />
          </View>

          <Card>
            <Text style={[s.chartTitle, { color: t.text }]}>Temperature (°C)</Text>
            <LineChart
              values={series.map((p) => p.temperature)}
              color={t.temp}
              unit="°"
              min={st.tempMin}
              max={st.tempMax}
              startLabel={first ? formatTick(first, period) : undefined}
              endLabel={last ? formatTick(last, period) : undefined}
            />
          </Card>
          <Card>
            <Text style={[s.chartTitle, { color: t.text }]}>Humidity (%)</Text>
            <LineChart
              values={series.map((p) => p.humidity)}
              color={t.hum}
              unit="%"
              min={st.humidityMin}
              max={st.humidityMax}
              startLabel={first ? formatTick(first, period) : undefined}
              endLabel={last ? formatTick(last, period) : undefined}
            />
          </Card>
        </>
      )}

      <AppButton title="Measurement history" kind="secondary" onPress={() => navigation.navigate('History', { siteId, siteName: st.name })} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meta: { marginTop: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, gap: 2 },
  tiles: { flexDirection: 'row', gap: 8 },
  chartTitle: { fontWeight: '700', marginBottom: 8 },
});
