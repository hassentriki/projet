import { useColorScheme } from 'react-native';

const LIGHT = {
  bg: '#f4f6fa',
  surface: '#ffffff',
  text: '#1b2330',
  muted: '#667085',
  border: '#e3e8ef',
  primary: '#2563eb',
  primaryInk: '#ffffff',
  danger: '#d92d20',
  ok: '#12805c',
  temp: '#e8590c',
  hum: '#1971c2',
};

const DARK: typeof LIGHT = {
  bg: '#0f1520',
  surface: '#182030',
  text: '#e8edf5',
  muted: '#9aa6b8',
  border: '#2a3448',
  primary: '#4d8dff',
  primaryInk: '#0f1520',
  danger: '#ff6b5e',
  ok: '#3ccf9b',
  temp: '#ff922b',
  hum: '#5aa9ff',
};

export type Theme = typeof LIGHT;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? DARK : LIGHT;
}
