import { StyleSheet, TextInput, View } from 'react-native';
import { currencySymbol } from '../lib/money';
import { font, useColors } from './theme';
import { Txt } from './ui';

/** The big amount at the top of a form. */
export function AmountInput({
  value,
  onChangeText,
  currency,
  color,
  autoFocus,
}: {
  value: string;
  onChangeText: (t: string) => void;
  currency: string;
  color?: string;
  autoFocus?: boolean;
}) {
  const c = useColors();
  const fg = color ?? c.text;
  // Long amounts get smaller so they always fit on one line.
  const size = value.length > 9 ? 34 : value.length > 6 ? 44 : 56;
  return (
    <View style={styles.row}>
      <Txt color={fg} style={{ fontSize: size * 0.6, lineHeight: 72, fontFamily: font.semibold }}>
        {currencySymbol(currency)}
      </Txt>
      <TextInput
        accessibilityLabel="Amount"
        value={value}
        onChangeText={onChangeText}
        autoFocus={autoFocus}
        keyboardType="decimal-pad"
        placeholder="0"
        placeholderTextColor={color ? fg : c.muted}
        selectionColor={fg}
        maxLength={12}
        style={[
          styles.input,
          // Sized to its text, so the symbol and number stay centred together.
          { color: fg, fontSize: size, width: Math.max(1, value.length) * size * 0.6 + 8 },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  input: { height: 80, padding: 0, fontFamily: font.bold },
});
