import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { AmountInput } from '../components/AmountInput';
import { Flow } from '../components/Flow';
import { useColors } from '../components/theme';
import { Button, IconButton, Panel, PeoplePicker, Txt } from '../components/ui';
import { addExpense, todayISO } from '../lib/data';
import { parseAmount, toInputString } from '../lib/money';
import { useSession } from '../lib/session';

/** Record a payment from one person to the other, which reduces what they owe. */
export default function SettleScreen() {
  const c = useColors();
  const params = useLocalSearchParams<{ from?: string; to?: string; amount?: string }>();
  const { uid, household } = useSession();
  const members = household?.memberIds ?? [];

  const [from, setFrom] = useState(params.from ?? uid ?? '');
  const [to, setTo] = useState(params.to ?? members.find((m) => m !== uid) ?? '');
  const [amountText, setAmountText] = useState(params.amount ? toInputString(Number(params.amount)) : '');

  if (!household || !uid) return null;
  const amountCents = parseAmount(amountText);
  const canSave = amountCents !== null && amountCents > 0 && from !== to && Boolean(from && to);

  function swap() {
    setFrom(to);
    setTo(from);
  }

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
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 16, width: '100%', maxWidth: 520, alignSelf: 'center' }}
        keyboardShouldPersistTaps="handled"
      >
        <Panel style={{ gap: 8 }}>
          <Flow household={household} uid={uid} from={from} to={to} verb="paid" />
          <AmountInput
            value={amountText}
            onChangeText={setAmountText}
            currency={household.currency}
            color={c.onOrange}
          />
          <View style={{ alignItems: 'center' }}>
            <IconButton icon="swap" label="Swap who paid" onPress={swap} color={c.onOrange} background="rgba(255, 255, 255, 0.3)" />
          </View>
        </Panel>
        {members.length > 2 && (
          <>
            <Txt color={c.muted}>From</Txt>
            <PeoplePicker household={household} uid={uid} value={from} onChange={setFrom} label="From" />
            <Txt color={c.muted}>To</Txt>
            <PeoplePicker household={household} uid={uid} value={to} onChange={setTo} label="To" />
          </>
        )}
        <Button title="Mark as paid" icon="check" onPress={save} disabled={!canSave} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
