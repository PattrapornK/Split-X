import { StyleSheet, View } from 'react-native';
import type { Household } from '../lib/data';
import { memberName } from '../lib/names';
import { Icon } from './Icon';
import { font, useColors } from './theme';
import { Avatar, Txt } from './ui';

interface Props {
  household: Household;
  uid: string;
  from: string;
  to: string;
  /** Says what the arrow means, e.g. "owes" or "paid". */
  verb: string;
}

/** Money between two people, readable as a sentence: Max, owes, You. */
export function Flow({ household, uid, from, to, verb }: Props) {
  const c = useColors();
  const person = (id: string) => (
    <View style={styles.person}>
      <Avatar household={household} uid={uid} id={id} size={64} ring="#FFFFFF" />
      <Txt color={c.onOrange} numberOfLines={1} style={{ fontFamily: font.semibold }}>
        {memberName(household, id, uid)}
      </Txt>
    </View>
  );
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${memberName(household, from, uid)} ${verb} ${memberName(household, to, uid)}`}
    >
      {person(from)}
      <View style={styles.arrow}>
        <Txt kind="small" color={c.onOrange} style={styles.verb}>
          {verb}
        </Txt>
        <View style={[styles.line, { backgroundColor: c.onOrange }]} />
        <View style={{ marginLeft: -16 }}>
          <Icon name="arrow" size={26} color={c.onOrange} />
        </View>
      </View>
      {person(to)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center' },
  person: { alignItems: 'center', width: 96, gap: 4 },
  arrow: { flex: 1, maxWidth: 110, height: 64, flexDirection: 'row', alignItems: 'center' },
  verb: { position: 'absolute', top: 6, left: 0, right: 0, textAlign: 'center', fontFamily: font.semibold },
  line: { flex: 1, height: 3, borderRadius: 2 },
});
