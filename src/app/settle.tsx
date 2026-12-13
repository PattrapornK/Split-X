import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text } from 'react-native';
import { Button, Card, Chips, Field, styles } from '../components/ui';
import { addExpense, todayISO } from '../lib/data';
import { formatMoney, parseAmount, toInputString } from '../lib/money';
import { memberName } from '../lib/names';
import { useSession } from '../lib/session';

/** Record a payment from one person to the other, which reduces what they owe. */
export default function SettleScreen() {
  const params = useLocalSearchParams<{ from?: string; to?: string; amount?: string }>();
  const { uid, household } = useSession();
  const members = household?.memberIds ?? [];

  const [from, setFrom] = useState(params.from ?? uid ?? '');
  const [to, setTo] = useState(params.to ?? members.find((m) => m !== uid) ?? '');
  const [amountText, setAmountText] = useState(params.amount ? toInputString(Number(params.amount)) : '');

  if (!household || !uid) return null;
  const amountCents = parseAmount(amountText);
  const canSave = amountCents !== null && amountCents > 0 && from !== to && Boolean(from && to);
  const options = members.map((m) => ({ value: m, label: memberName(household, m, uid) }));

  function save() {
    if (!canSave || amountCents === null) return;
    addExpense(household!.id, uid!, {
      kind: 'settlement',
      title: 'Settle up',
      amountCents,
      paidBy: from,
      shares: { [to]: amountCents },
      date: todayISO(),
      category: null,
    }).catch((e) => Alert.alert('Could not save', String(e)));
    router.back();
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Card>
        <Text style={styles.label}>Who paid</Text>
        <Chips options={options} value={from} onChange={setFrom} />
        <Text style={styles.label}>Paid to</Text>
        <Chips options={options} value={to} onChange={setTo} />
        <Field label="Amount" value={amountText} onChangeText={setAmountText} keyboardType="decimal-pad" />
        {canSave && (
          <Text style={styles.muted}>
            Records that {memberName(household, from, uid)} paid {memberName(household, to, uid)}{' '}
            {formatMoney(amountCents!, household.currency)}.
          </Text>
        )}
        <Button title="Record payment" onPress={save} disabled={!canSave} />
      </Card>
    </ScrollView>
  );
}
