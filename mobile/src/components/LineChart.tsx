import React, { useState } from 'react';
import { Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme';

interface Props {
  values: number[];
  color: string;
  unit: string;
  /** Site thresholds, drawn as dashed red lines. */
  min?: number;
  max?: number;
  /** Labels for the first and last point of the x axis. */
  startLabel?: string;
  endLabel?: string;
  height?: number;
}

const PAD_L = 40;
const PAD_R = 8;
const PAD_T = 10;
const PAD_B = 6;

/** Minimal dependency-light line chart (react-native-svg only). */
export function LineChart({ values, color, unit, min, max, startLabel, endLabel, height = 170 }: Props) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  if (!values.length) return <View onLayout={onLayout} style={{ height }} />;

  const lo0 = Math.min(...values, min ?? Infinity);
  const hi0 = Math.max(...values, max ?? -Infinity);
  const margin = Math.max(1, (hi0 - lo0) * 0.1);
  const lo = lo0 - margin;
  const hi = hi0 + margin;

  const plotW = Math.max(0, width - PAD_L - PAD_R);
  const plotH = height - PAD_T - PAD_B;
  const x = (i: number) => PAD_L + (values.length === 1 ? plotW / 2 : (i / (values.length - 1)) * plotW);
  const y = (v: number) => PAD_T + (1 - (v - lo) / (hi - lo)) * plotH;

  const d = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');

  return (
    <View onLayout={onLayout}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {[lo0, (lo0 + hi0) / 2, hi0].map((v, i) => (
            <React.Fragment key={i}>
              <Line x1={PAD_L} x2={width - PAD_R} y1={y(v)} y2={y(v)} stroke={t.border} strokeWidth={1} />
              <SvgText x={PAD_L - 6} y={y(v) + 4} fontSize={10} fill={t.muted} textAnchor="end">
                {Math.round(v)}
                {unit}
              </SvgText>
            </React.Fragment>
          ))}
          {max !== undefined && <Line x1={PAD_L} x2={width - PAD_R} y1={y(max)} y2={y(max)} stroke={t.danger} strokeWidth={1.5} strokeDasharray="5 4" />}
          {min !== undefined && <Line x1={PAD_L} x2={width - PAD_R} y1={y(min)} y2={y(min)} stroke={t.danger} strokeWidth={1.5} strokeDasharray="5 4" />}
          <Path d={d} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      )}
      {(startLabel || endLabel) && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: PAD_L, paddingRight: PAD_R }}>
          <Text style={{ color: t.muted, fontSize: 11 }}>{startLabel}</Text>
          <Text style={{ color: t.muted, fontSize: 11 }}>{endLabel}</Text>
        </View>
      )}
    </View>
  );
}
