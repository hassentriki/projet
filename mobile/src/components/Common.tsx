import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import type { Period, SiteStatus } from '../shared';
import { PERIODS } from '../shared';

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[s.card, { backgroundColor: t.surface, borderColor: t.border }, style]}>{children}</View>;
}

export function AppButton({
  title,
  onPress,
  kind = 'primary',
  disabled,
  loading,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
}) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.primary : 'transparent';
  const fg = kind === 'primary' ? t.primaryInk : kind === 'danger' ? t.danger : t.text;
  const border = kind === 'primary' ? t.primary : kind === 'danger' ? t.danger : t.border;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: border, opacity: disabled || loading ? 0.5 : pressed ? 0.8 : 1 }]}>
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Pill({ status }: { status: SiteStatus }) {
  const t = useTheme();
  const color = status === 'OK' ? t.ok : status === 'ALERT' ? t.danger : t.muted;
  const label = status === 'OK' ? 'Normal' : status === 'ALERT' ? 'Alert' : 'Offline';
  return (
    <View style={[s.pill, { backgroundColor: color + '26' }]}>
      <Text style={{ color, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function PeriodTabs({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const t = useTheme();
  return (
    <View style={[s.segmented, { borderColor: t.border, backgroundColor: t.surface }]}>
      {PERIODS.map((p) => {
        const active = p.value === value;
        return (
          <Pressable
            key={p.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(p.value)}
            style={[s.segment, active && { backgroundColor: t.primary }]}>
            <Text style={{ color: active ? t.primaryInk : t.text, fontWeight: '600' }}>{p.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function StatTile({ label, value, color }: { label: string; value: string; color: string }) {
  const t = useTheme();
  return (
    <View style={[s.tile, { backgroundColor: t.surface, borderColor: t.border, borderLeftColor: color }]}>
      <Text style={{ color: t.muted, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>{value}</Text>
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  const t = useTheme();
  return (
    <View style={s.center}>
      <ActivityIndicator color={t.primary} />
      {label ? <Text style={{ color: t.muted, marginTop: 8 }}>{label}</Text> : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useTheme();
  return (
    <View style={s.center}>
      <Text style={{ color: t.danger, textAlign: 'center', marginBottom: 12 }}>{message}</Text>
      {onRetry ? <AppButton title="Retry" kind="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

export function EmptyView({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View style={s.center}>
      <Text style={{ color: t.muted }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 14 },
  btn: { borderWidth: 1, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', minHeight: 46 },
  btnText: { fontSize: 16, fontWeight: '600' },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  segmented: { flexDirection: 'row', borderWidth: 1, borderRadius: 10, overflow: 'hidden' },
  segment: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  tile: { flex: 1, minWidth: '30%', borderWidth: 1, borderLeftWidth: 4, borderRadius: 10, padding: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
