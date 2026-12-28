import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BalancePanel } from '../components/BalancePanel';
import { categoryIcon, Icon } from '../components/Icon';
import { Onboarding } from '../components/Onboarding';
import { font, useColors } from '../components/theme';
import { Avatar, Button, SplitBar, Txt, youFirst } from '../components/ui';
import { netBalances, suggestedTransfers } from '../lib/balance';
import { todayISO, type Expense, type Household } from '../lib/data';
import { dayLabel } from '../lib/dates';
import { formatMoney } from '../lib/money';
import { memberName } from '../lib/names';
import { useSession } from '../lib/session';

export default function Home() {
  const c = useColors();
  const { ready, error, uid, household, expenses } = useSession();

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <Icon name="warning" size={40} color={c.orange} />
        <Txt style={{ textAlign: 'center' }}>{error}</Txt>
      </View>
    );
  }
  if (!ready || !uid) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <ActivityIndicator color={c.orange} />
      </View>
    );
  }
  if (!household) return <Onboarding uid={uid} />;
  return <HouseholdHome household={household} uid={uid} expenses={expenses} />;
}

function HouseholdHome({ household, uid, expenses }: { household: Household; uid: string; expenses: Expense[] }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const transfers = useMemo(
    () => suggestedTransfers(netBalances(expenses, household.memberIds)),
    [expenses, household.memberIds],
  );
  // Expenses arrive newest first, so each day is already together.
  const days = useMemo(() => {
    const out: { date: string; data: Expense[] }[] = [];
    for (const e of expenses) {
      if (out[out.length - 1]?.date === e.date) out[out.length - 1].data.push(e);
      else out.push({ date: e.date, data: [e] });
    }
    return out;
  }, [expenses]);
  const today = todayISO();

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <SectionList
        sections={days}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 100 }]}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 8 }}>
            <View style={styles.header}>
              <Txt kind="title" numberOfLines={1} accessibilityRole="header" style={{ flex: 1 }}>
                {household.name}
              </Txt>
              <View style={{ flexDirection: 'row' }}>
                {youFirst(household.memberIds, uid).map((id, i) => (
                  <View key={id} style={{ marginLeft: i ? -8 : 0 }}>
                    <Avatar household={household} uid={uid} id={id} size={36} ring={c.bg} />
                  </View>
                ))}
              </View>
            </View>
            <BalancePanel household={household} uid={uid} transfers={transfers} />
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="receipt" size={36} color={c.muted} />
            <Txt color={c.muted}>Add your first expense</Txt>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Txt kind="small" color={c.muted} accessibilityRole="header" style={styles.day}>
            {dayLabel(section.date, today)}
          </Txt>
        )}
        renderItem={({ item }) => <Row item={item} household={household} uid={uid} />}
      />
      <View pointerEvents="box-none" style={[styles.addBar, { bottom: Math.max(insets.bottom, 16) + 4 }]}>
        <Button title="Add" icon="add" onPress={() => router.push('/expense')} style={styles.add} />
      </View>
    </View>
  );
}

function Row({ item, household, uid }: { item: Expense; household: Household; uid: string }) {
  const c = useColors();
  const money = (cents: number) => formatMoney(cents, household.currency);
  const payer = memberName(household, item.paidBy, uid);
  const settlement = item.kind === 'settlement';
  const receiver = Object.keys(item.shares)[0];
  const title = settlement
    ? `${payer} paid ${receiver === uid ? 'you' : memberName(household, receiver, uid)}`
    : item.title;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        settlement
          ? `${title}, ${money(item.amountCents)}`
          : `${title}, ${money(item.amountCents)}, paid by ${payer}, your share ${money(item.shares[uid] ?? 0)}`
      }
      onPress={() => router.push({ pathname: '/expense', params: { id: item.id } })}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
    >
      <View style={[styles.icon, { backgroundColor: c.surface }]}>
        <Icon name={settlement ? 'swap' : categoryIcon(item.category)} color={c.text} />
        <View style={styles.badge}>
          <Avatar household={household} uid={uid} id={item.paidBy} size={24} ring={c.bg} />
        </View>
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={styles.line}>
          <Txt numberOfLines={1} style={{ flex: 1 }}>
            {title}
          </Txt>
          <Txt style={{ fontFamily: font.semibold }}>{money(item.amountCents)}</Txt>
        </View>
        {!settlement && <SplitBar household={household} uid={uid} shares={item.shares} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  content: { paddingHorizontal: 20, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  day: { marginTop: 18, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 10 },
  icon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', right: -8, bottom: -6 },
  line: { flexDirection: 'row', gap: 12 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 56 },
  addBar: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  add: { minWidth: 148, minHeight: 58, borderRadius: 29, boxShadow: '0 6px 18px rgba(43, 20, 5, 0.28)' },
});
