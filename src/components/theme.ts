import {
  Anuphan_400Regular,
  Anuphan_500Medium,
  Anuphan_600SemiBold,
  Anuphan_700Bold,
} from '@expo-google-fonts/anuphan';
import { useColorScheme } from 'react-native';
import type { Household } from '../lib/data';

const orange = '#FF7A1A';
const ink = '#2B1405'; // text on orange; white on orange is too hard to read

const light = {
  bg: '#FFFFFF',
  surface: '#F4F2F1',
  text: '#1F1713',
  muted: '#6F6560',
  line: '#E2DDDA',
  orange,
  onOrange: ink,
  orangeText: '#B54400', // orange that is dark enough for small text on white
  danger: '#B3261E',
  people: ['#6D2E5B', '#0F6B5C', '#2C4FA3', '#7A5A00', '#A3243B'],
  onPeople: '#FFFFFF',
};

export type Colors = typeof light;

const dark: Colors = {
  bg: '#14100E',
  surface: '#241E1A',
  text: '#F7F1ED',
  muted: '#AFA39B',
  line: '#3B322C',
  orange,
  onOrange: ink,
  orangeText: '#FF9A52',
  danger: '#FF8A80',
  people: ['#DDA0CB', '#6CC9B6', '#93B1F5', '#E0BC4E', '#F08A9B'],
  onPeople: '#1F1713',
};

/** Colours for the phone's current light or dark setting. */
export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

// Anuphan covers both Thai and Latin, so names in either script look the same.
export const fontFiles = { Anuphan_400Regular, Anuphan_500Medium, Anuphan_600SemiBold, Anuphan_700Bold };
export const font = {
  regular: 'Anuphan_400Regular',
  medium: 'Anuphan_500Medium',
  semibold: 'Anuphan_600SemiBold',
  bold: 'Anuphan_700Bold',
};

/** You are always orange on your own phone. Everyone else keeps one colour of their own. */
export function personColors(h: Household, id: string, uid: string, c: Colors): { fill: string; on: string } {
  if (id === uid) return { fill: c.orange, on: c.onOrange };
  const i = h.memberIds.filter((m) => m !== uid).indexOf(id);
  return { fill: c.people[Math.max(0, i) % c.people.length], on: c.onPeople };
}
