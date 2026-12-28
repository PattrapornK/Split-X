import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { Household } from '../lib/data';
import { formatMoney } from '../lib/money';
import { memberName } from '../lib/names';
import { splitAt, type Shares } from '../lib/split';
import { Icon } from './Icon';
import { font, personColors, useColors } from './theme';
import { Avatar, SplitBar, Txt, youFirst } from './ui';

const HANDLE = 44;

interface Props {
  household: Household;
  uid: string;
  totalCents: number | null;
  /** null while one of the amounts can't be read as a number. */
  shares: Shares | null;
  shareTexts: Record<string, string>;
  onShareText: (id: string, text: string) => void;
  onShares: (s: Shares) => void;
  onRest: (id: string) => void;
}

/** Set who pays how much: drag the bar (two people), or type exact amounts. */
export function SplitEditor(props: Props) {
  const { household, uid, totalCents, shares, shareTexts, onShareText, onRest } = props;
  const c = useColors();
  const ids = youFirst(household.memberIds, uid);
  const two = ids.length === 2;

  return (
    <View style={{ gap: 14 }}>
      {two ? (
        <DragBar {...props} ids={ids} />
      ) : (
        <SplitBar household={household} uid={uid} shares={shares ?? {}} height={20} />
      )}
      <View style={two ? styles.sideBySide : { gap: 8 }}>
        {ids.map((id) => {
          const name = memberName(household, id, uid);
          return (
            <View key={id} style={[styles.person, two && { flex: 1 }, { backgroundColor: c.surface }]}>
              <Avatar household={household} uid={uid} id={id} size={36} />
              {!two && (
                <Txt numberOfLines={1} style={{ flex: 1 }}>
                  {name}
                </Txt>
              )}
              {!two && totalCents !== null && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Give the rest to ${name}`}
                  hitSlop={10}
                  onPress={() => onRest(id)}
                >
                  <Txt color={c.orangeText}>Rest</Txt>
                </Pressable>
              )}
              <TextInput
                accessibilityLabel={`${name}, share`}
                value={shareTexts[id]}
                onChangeText={(t) => onShareText(id, t)}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={c.muted}
                selectionColor={c.orange}
                style={[styles.input, two ? { flex: 1 } : { width: 100 }, { color: c.text }]}
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}

function DragBar({ household, uid, totalCents, shares, onShares, ids }: Props & { ids: string[] }) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const [first, second] = ids;
  const total = totalCents ?? 0;
  const enabled = total > 0;
  const sum = shares ? shares[first] + shares[second] : 0;
  const fraction = shares && sum > 0 ? shares[first] / sum : 0.5;

  function setFraction(f: number) {
    if (!enabled) return;
    const mine = splitAt(total, f);
    onShares({ [first]: mine, [second]: total - mine });
  }

  // Where the drag began: x within the bar, and x on the screen.
  const start = useRef({ x: 0, pageX: 0 });
  function moveTo(x: number) {
    if (width > HANDLE) setFraction((x - HANDLE / 2) / (width - HANDLE));
  }

  const left = fraction * Math.max(0, width - HANDLE);
  const a = personColors(household, first, uid, c);
  const b = personColors(household, second, uid, c);
  const money = (id: string) => formatMoney(shares?.[id] ?? 0, household.currency);

  return (
    <View
      onStartShouldSetResponder={() => enabled}
      onMoveShouldSetResponder={() => enabled}
      onResponderTerminationRequest={() => false} // don't let the page scroll take over mid-drag
      onResponderGrant={({ nativeEvent: e }) => {
        start.current = { x: e.locationX, pageX: e.pageX };
        moveTo(e.locationX);
      }}
      onResponderMove={({ nativeEvent: e }) => moveTo(start.current.x + e.pageX - start.current.pageX)}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Split"
      accessibilityValue={{
        text: `${memberName(household, first, uid)} ${money(first)}, ${memberName(household, second, uid)} ${money(second)}`,
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => setFraction(fraction + (e.nativeEvent.actionName === 'increment' ? 0.05 : -0.05))}
      style={styles.track}
    >
      {/* Children ignore touches, so touch positions are always measured from the track. */}
      <View pointerEvents="none" style={[styles.fill, { backgroundColor: enabled ? b.fill : c.line }]}>
        <View style={{ width: left + HANDLE / 2, backgroundColor: enabled ? a.fill : c.line }} />
      </View>
      <View pointerEvents="none" style={[styles.handle, { left, backgroundColor: c.bg, borderColor: c.text }]}>
        <Icon name="drag" size={18} color={enabled ? c.text : c.muted} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: HANDLE, justifyContent: 'center' },
  fill: { height: 28, borderRadius: 14, overflow: 'hidden', flexDirection: 'row' },
  handle: {
    position: 'absolute',
    width: HANDLE,
    height: HANDLE,
    borderRadius: HANDLE / 2,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideBySide: { flexDirection: 'row', gap: 10 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 10, minHeight: 56 },
  input: { minWidth: 0, height: 56, fontSize: 19, fontFamily: font.semibold, textAlign: 'right', paddingRight: 6 },
});
