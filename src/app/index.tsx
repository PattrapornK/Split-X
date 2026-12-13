import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, Share, Text, View } from 'react-native';
import { Onboarding } from '../components/Onboarding';
import { Button, Card, colors, styles } from '../components/ui';
import { netBalances, suggestedTransfers } from '../lib/balance';
import type { Expense, Household } from '../lib/data';
import { formatMoney } from '../lib/money';
import { memberName } from '../lib/names';
import { useSession } from '../lib/session';

export default function Home() {
  const { ready, error, uid, household, expenses } = useSession();

  if (error) {
    return (
      <View style={[styles.screen, styles.content]}>
        <Card>
          <Text style={styles.h2}>Something went wrong</Text>
          <Text style={styles.body}>{error}</Text>
        </Card>
      </View>
    );
  }
  if (!ready || !uid) {
    return (
      <View style={[styles.screen, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!household) return <Onboarding uid={uid} />;
  return <HouseholdHome household={household} uid={uid} expenses={expenses} />;
}

function HouseholdHome({ household, uid, expenses }: { household: Household; uid: string; expenses: Expense[] }) {
  const money = (c: number) => formatMoney(c, household.currency);
  const name = (id: string) => memberName(household, id, uid);
  const transfers = useMemo(
    () => suggestedTransfers(netBalances(expenses, household.memberIds)),
    [expenses, household.memberIds],
  );
  const waitingForPartner = household.memberIds.length < 2;

  return (
    <View style={styles.screen}>
      <FlatList
        data={expenses}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <Text style={styles.h1}>{household.name}</Text>

            {waitingForPartner && (
              <Card style={{ borderColor: colors.primary }}>
                <Text style={styles.h2}>Invite your partner</Text>
                <Text style={styles.body}>
                  Ask them to install Split-X, choose "Join with a code" and enter:
                </Text>
                <Text style={{ fontSize: 28, fontWeight: '700', letterSpacing: 4, marginVertical: 10 }}>
                  {household.inviteCode}
                </Text>
                <Button
                  title="Share code"
                  variant="secondary"
                  onPress={() =>
                    Share.share({ message: `Join our household on Split-X with code ${household.inviteCode}` })
                  }
                />
              </Card>
            )}

            <Card>
              <Text style={styles.h2}>Balance</Text>
              {transfers.length === 0 ? (
                <Text style={[styles.body, { color: colors.positive }]}>You're all settled up.</Text>
              ) : (
                transfers.map((t) => (
                  <View key={`${t.from}-${t.to}`} style={{ marginBottom: 6 }}>
                    <Text style={[styles.body, { fontSize: 17 }]}>
                      {name(t.from)} {t.from === uid ? 'owe' : 'owes'} {name(t.to)}{' '}
                      <Text style={{ fontWeight: '700', color: t.from === uid ? colors.negative : colors.positive }}>
                        {money(t.amountCents)}
                      </Text>
                    </Text>
                    <Button
                      title="Settle up"
                      variant="secondary"
                      onPress={() =>
                        router.push({
                          pathname: '/settle',
                          params: { from: t.from, to: t.to, amount: String(t.amountCents) },
                        })
                      }
                    />
                  </View>
                ))
              )}
            </Card>

            <Button title="+ Add expense" onPress={() => router.push('/expense')} />
            <Text style={[styles.h2, { marginTop: 22 }]}>History</Text>
            {expenses.length === 0 && <Text style={styles.muted}>No expenses yet.</Text>}
          </>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push({ pathname: '/expense', params: { id: item.id } })}>
            <Card style={{ paddingVertical: 12 }}>
              <View style={styles.row}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={[styles.body, { fontWeight: '600' }]}>
                    {item.kind === 'settlement' ? `${name(item.paidBy)} paid ${name(Object.keys(item.shares)[0])}` : item.title}
                  </Text>
                  <Text style={styles.muted}>
                    {item.date}
                    {item.category ? ` · ${item.category}` : ''}
                    {item.kind === 'expense' ? ` · paid by ${name(item.paidBy)}` : ' · settle up'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.body, { fontWeight: '600' }]}>{money(item.amountCents)}</Text>
                  {item.kind === 'expense' && (
                    <Text style={styles.muted}>your share {money(item.shares[uid] ?? 0)}</Text>
                  )}
                </View>
              </View>
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}
