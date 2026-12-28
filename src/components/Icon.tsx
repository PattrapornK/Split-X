import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import medium from 'expo-symbols/androidWeights/medium';
import type { ColorValue } from 'react-native';

type Name = Exclude<SymbolViewProps['name'], string>;

/** One name per idea, drawn with the phone's own icon set (SF Symbols or Material Symbols). */
const icons = {
  add: { ios: 'plus', android: 'add', web: 'add' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  arrow: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  back: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  forward: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  calendar: { ios: 'calendar', android: 'calendar_today', web: 'calendar_today' },
  drag: { ios: 'chevron.left.chevron.right', android: 'code', web: 'code' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  key: { ios: 'key', android: 'key', web: 'key' },
  receipt: { ios: 'list.bullet.rectangle', android: 'receipt_long', web: 'receipt_long' },
  Groceries: { ios: 'cart', android: 'shopping_cart', web: 'shopping_cart' },
  Rent: { ios: 'building.2', android: 'apartment', web: 'apartment' },
  Utilities: { ios: 'bolt', android: 'bolt', web: 'bolt' },
  'Eating out': { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  Transport: { ios: 'car', android: 'directions_car', web: 'directions_car' },
  Home: { ios: 'house', android: 'home', web: 'home' },
  Other: { ios: 'tag', android: 'sell', web: 'sell' },
} satisfies Record<string, Name>;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color: ColorValue }) {
  return (
    <SymbolView name={icons[name]} size={size} tintColor={color} weight={{ ios: 'semibold', android: medium }} />
  );
}

export function categoryIcon(category: string | null | undefined): IconName {
  return category && category in icons ? (category as IconName) : 'receipt';
}
