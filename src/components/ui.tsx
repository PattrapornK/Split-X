import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import type { Household } from '../lib/data';
import { memberName } from '../lib/names';
import type { Shares } from '../lib/split';
import { Icon, type IconName } from './Icon';
import { font, personColors, useColors } from './theme';

const sizes = {
  title: { fontSize: 28, lineHeight: 38, fontFamily: font.bold },
  heading: { fontSize: 18, lineHeight: 26, fontFamily: font.semibold },
  body: { fontSize: 16, lineHeight: 24, fontFamily: font.medium },
  small: { fontSize: 14, lineHeight: 20, fontFamily: font.medium },
};

export function Txt({
  kind = 'body',
  color,
  style,
  ...props
}: TextProps & { kind?: keyof typeof sizes; color?: string }) {
  const c = useColors();
  return <Text {...props} style={[sizes[kind], { color: color ?? c.text }, style]} />;
}

export function Button({
  title,
  icon,
  onPress,
  variant = 'primary',
  disabled,
  style,
}: {
  title: string;
  icon?: IconName;
  onPress: () => void;
  /** `ink` sits on an orange panel; `danger` is a quiet text button. */
  variant?: 'primary' | 'ink' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const look = {
    primary: { bg: c.orange, fg: c.onOrange },
    ink: { bg: c.onOrange, fg: '#FFFFFF' },
    danger: { bg: 'transparent', fg: c.danger },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: disabled ? c.surface : look.bg, opacity: pressed ? 0.75 : 1 },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={20} color={disabled ? c.muted : look.fg} />}
      <Text style={[sizes.heading, { color: disabled ? c.muted : look.fg }]}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color,
  background,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  background?: string;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { backgroundColor: background ?? 'transparent', opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <Icon name={icon} size={20} color={color ?? c.text} />
    </Pressable>
  );
}

/** A text box. The hint inside it is the only label, so it is also read out by screen readers. */
export function Field({ hint, style, ...props }: TextInputProps & { hint: string }) {
  const c = useColors();
  return (
    <TextInput
      accessibilityLabel={hint}
      placeholder={hint}
      placeholderTextColor={c.muted}
      selectionColor={c.orange}
      {...props}
      style={[styles.field, { backgroundColor: c.surface, color: c.text }, style]}
    />
  );
}

/** Pill buttons where exactly one is selected. */
export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const c = useColors();
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(o.value)}
            style={[styles.chip, { backgroundColor: selected ? c.orange : c.surface }]}
          >
            <Txt color={selected ? c.onOrange : c.text}>{o.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

interface PersonProps {
  household: Household;
  uid: string;
  id: string;
}

/** A person as a coloured circle with their initial. */
export function Avatar({ household, uid, id, size = 40, ring }: PersonProps & { size?: number; ring?: string }) {
  const c = useColors();
  const { fill, on } = personColors(household, id, uid, c);
  // Array.from keeps accented letters and emoji in one piece.
  const initial = Array.from(household.members[id]?.name.trim() ?? '')[0] ?? '?';
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: fill,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? Math.max(2, size / 18) : 0,
        borderColor: ring,
      }}
    >
      <Text
        allowFontScaling={false}
        style={{ color: on, fontFamily: font.bold, fontSize: size * 0.44, lineHeight: size * 0.64 }}
      >
        {initial.toUpperCase()}
      </Text>
    </View>
  );
}

/** Tap a person to choose them. */
export function PeoplePicker({
  household,
  uid,
  value,
  onChange,
  label,
}: {
  household: Household;
  uid: string;
  value: string;
  onChange: (id: string) => void;
  label: string;
}) {
  const c = useColors();
  return (
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {household.memberIds.map((id) => {
        const selected = id === value;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityLabel={memberName(household, id, uid)}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(id)}
            style={[
              styles.person,
              { backgroundColor: selected ? c.surface : 'transparent', borderColor: selected ? c.text : c.line },
            ]}
          >
            <Avatar household={household} uid={uid} id={id} size={32} />
            <Txt color={selected ? c.text : c.muted}>{memberName(household, id, uid)}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Who carries how much of a cost, as one bar in each person's colour. You are always first. */
export function SplitBar({
  household,
  uid,
  shares,
  height = 6,
}: {
  household: Household;
  uid: string;
  shares: Shares;
  height?: number;
}) {
  const c = useColors();
  const parts = youFirst(household.memberIds, uid).filter((id) => (shares[id] ?? 0) > 0);
  return (
    <View style={{ flexDirection: 'row', gap: 2, height, borderRadius: height / 2, overflow: 'hidden' }}>
      {parts.length === 0 && <View style={{ flex: 1, backgroundColor: c.line }} />}
      {parts.map((id) => (
        <View key={id} style={{ flex: shares[id], backgroundColor: personColors(household, id, uid, c).fill }} />
      ))}
    </View>
  );
}

export function youFirst(memberIds: string[], uid: string): string[] {
  return [...memberIds].sort((a, b) => Number(b === uid) - Number(a === uid));
}

/** The orange block that holds the one thing that matters most on a screen. */
export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[styles.panel, { backgroundColor: c.orange }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 54,
    paddingHorizontal: 24,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  field: { minHeight: 54, borderRadius: 16, paddingHorizontal: 16, fontSize: 17, fontFamily: font.medium },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center' },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 5,
    paddingRight: 14,
    borderRadius: 24,
    borderWidth: 1.5,
  },
  panel: { borderRadius: 28, padding: 20 },
});
