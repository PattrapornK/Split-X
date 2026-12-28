import { router } from 'expo-router';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import type { Transfer } from '../lib/balance';
import type { Household } from '../lib/data';
import { formatMoney } from '../lib/money';
import { memberName } from '../lib/names';
import { Flow } from './Flow';
import { Icon } from './Icon';
import { font, useColors } from './theme';
import { Avatar, Button, Panel, Txt } from './ui';

interface Props {
  household: Household;
  uid: string;
  transfers: Transfer[];
}

function openSettle(t: Transfer) {
  router.push({ pathname: '/settle', params: { from: t.from, to: t.to, amount: String(t.amountCents) } });
}

/** Who owes whom, shown as money moving between people. */
export function BalancePanel({ household, uid, transfers }: Props) {
  const c = useColors();
  if (household.memberIds.length < 2) return <InvitePanel household={household} />;

  if (transfers.length === 0) {
    return (
      <Panel style={styles.settled}>
        <View style={[styles.tick, { backgroundColor: c.onOrange }]}>
          <Icon name="check" size={28} color="#FFFFFF" />
        </View>
        <Txt kind="title" color={c.onOrange}>
          All settled
        </Txt>
      </Panel>
    );
  }

  if (transfers.length === 1) {
    const [t] = transfers;
    return (
      <Panel style={{ gap: 12 }}>
        <Flow household={household} uid={uid} from={t.from} to={t.to} verb={t.from === uid ? 'owe' : 'owes'} />
        <Txt color={c.onOrange} numberOfLines={1} adjustsFontSizeToFit style={styles.amount}>
          {formatMoney(t.amountCents, household.currency)}
        </Txt>
        <Button title="Settle up" variant="ink" onPress={() => openSettle(t)} />
      </Panel>
    );
  }

  return (
    <Panel style={{ gap: 4 }}>
      {transfers.map((t) => {
        const label = `${memberName(household, t.from, uid)} ${t.from === uid ? 'owe' : 'owes'} ${memberName(household, t.to, uid)}`;
        const amount = formatMoney(t.amountCents, household.currency);
        return (
          <Pressable
            key={`${t.from}-${t.to}`}
            accessibilityRole="button"
            accessibilityLabel={`${label}, ${amount}. Settle up`}
            onPress={() => openSettle(t)}
            style={styles.row}
          >
            <Avatar household={household} uid={uid} id={t.from} ring="#FFFFFF" />
            <Icon name="arrow" color={c.onOrange} />
            <Avatar household={household} uid={uid} id={t.to} ring="#FFFFFF" />
            <Txt kind="heading" color={c.onOrange} style={{ flex: 1, textAlign: 'right' }}>
              {amount}
            </Txt>
            <Icon name="forward" size={18} color={c.onOrange} />
          </Pressable>
        );
      })}
    </Panel>
  );
}

function InvitePanel({ household }: { household: Household }) {
  const c = useColors();
  const code = household.inviteCode;
  return (
    <Panel style={{ gap: 16 }}>
      <Txt kind="title" color={c.onOrange}>
        Invite your partner
      </Txt>
      <View style={styles.code} accessible accessibilityLabel={`Invite code ${code.split('').join(' ')}`}>
        {code.split('').map((ch, i) => (
          <View key={i} style={styles.letter}>
            <Txt color={c.onOrange} allowFontScaling={false} style={styles.letterText}>
              {ch}
            </Txt>
          </View>
        ))}
      </View>
      <Button
        title="Share code"
        icon="share"
        variant="ink"
        onPress={() =>
          Share.share({ message: `Join our home on Split-X. Open the app, tap Join and enter this code: ${code}` })
        }
      />
    </Panel>
  );
}

const styles = StyleSheet.create({
  settled: { alignItems: 'center', gap: 10, paddingVertical: 32 },
  tick: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  amount: { fontSize: 56, lineHeight: 72, fontFamily: font.bold, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56 },
  code: { flexDirection: 'row', gap: 6 },
  letter: {
    flex: 1,
    height: 58,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontSize: 28, lineHeight: 40, fontFamily: font.bold },
});
