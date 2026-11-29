import { useColorScheme } from 'react-native';

const light = {
  bg: '#FAF8F5',
  surface: '#FFFFFF',
  surface2: '#F3F0EC',
  fg: '#1C1917',
  fg2: '#292524',
  muted: '#57534E',
  line: '#E7E5E4',
  lineStrong: '#D6D3D1',
  accent: '#1F5E4A',
  onAccent: '#FFFFFF',
  accentSoft: '#E6F0EC',
  star: '#B45309',
  starOff: '#D6D3D1',
  warmSoft: '#FEF3E7',
  warmLine: '#F5D7B5',
  warmFg: '#9A3412',
  danger: '#B91C1C',
  bean: '#7A4E36',
  beanCrease: '#3B2419',
  splash: '#1F5E4A',
};

export type Palette = typeof light;

const dark: Palette = {
  bg: '#141210',
  surface: '#1D1A17',
  surface2: '#27231F',
  fg: '#F4F1EC',
  fg2: '#E7E2DC',
  muted: '#B0A89F',
  line: '#322D28',
  lineStrong: '#4A423B',
  accent: '#5FB896',
  onAccent: '#0E1F19',
  accentSoft: '#1C2E27',
  star: '#F59E0B',
  starOff: '#4A423B',
  warmSoft: '#2A1E14',
  warmLine: '#5A3A1E',
  warmFg: '#FDBA74',
  danger: '#F87171',
  bean: '#9A6A4E',
  beanCrease: '#2A1A12',
  splash: '#133A2E',
};

export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
