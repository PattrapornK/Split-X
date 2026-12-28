import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fromISO, monthGrid } from '../lib/dates';
import { font, useColors } from './theme';
import { IconButton, Txt } from './ui';

/** A small month calendar. */
export function DatePicker({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const c = useColors();
  const [month, setMonth] = useState(() => {
    const d = fromISO(value);
    return new Date(d.getFullYear(), d.getMonth(), 1, 12);
  });
  const move = (by: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1, 12));

  return (
    <View style={[styles.box, { backgroundColor: c.surface }]}>
      <View style={styles.head}>
        <IconButton icon="back" label="Previous month" onPress={() => move(-1)} />
        <Txt style={{ fontFamily: font.semibold }}>
          {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </Txt>
        <IconButton icon="forward" label="Next month" onPress={() => move(1)} />
      </View>
      <View style={styles.grid}>
        {monthGrid(month.getFullYear(), month.getMonth()).map((iso, i) =>
          iso ? (
            <Pressable
              key={iso}
              accessibilityRole="button"
              accessibilityLabel={fromISO(iso).toLocaleDateString()}
              accessibilityState={{ selected: iso === value }}
              onPress={() => onChange(iso)}
              style={styles.cell}
            >
              <View style={[styles.day, iso === value && { backgroundColor: c.orange }]}>
                <Txt color={iso === value ? c.onOrange : c.text}>{Number(iso.slice(8))}</Txt>
              </View>
            </Pressable>
          ) : (
            <View key={i} style={styles.cell} />
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 20, padding: 10 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
