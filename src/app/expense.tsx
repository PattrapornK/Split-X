import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, Card, Chips, Field, colors, styles } from '../components/ui';
import { CATEGORIES, addExpense, deleteExpense, todayISO, updateExpense, type ExpenseInput } from '../lib/data';
import { formatMoney, parseAmount, toInputString } from '../lib/money';
import { memberName } from '../lib/names';
import { useSession } from '../lib/session';
import { equalSplit, isValidSplit, remaining, type Shares } from '../lib/split';

/** Add or edit an expense, split by exact amounts. */
export default function ExpenseScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { uid, household, expenses } = useSession();
  const existing = id ? expenses.find((e) => e.id === id) : undefined;

  if (!household || !uid) return null;
  if (existing?.kind === 'settlement') {
    return <SettlementDetails onDelete={() => confirmDelete(household.id, existing.id)} />;
  }
  return <ExpenseForm key={existing?.id ?? 'new'} />;
}

function confirmDelete(householdId: string, expenseId: string) {
  const run = () => {
    deleteExpense(householdId, expenseId).catch((e) => Alert.alert('Could not delete', String(e)));
    router.back();
  };
  if (Platform.OS === 'web') return run();
  Alert.alert('Delete this?', 'It will be removed for both of you.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: run },
  ]);
}

function SettlementDetails({ onDelete }: { onDelete: () => void }) {
  return (
    <View style={[styles.screen, styles.content]}>
      <Card>
        <Text style={styles.body}>This is a settle-up payment. To change it, delete it and record it again.</Text>
        <Button title="Delete payment" variant="danger" onPress={onDelete} />
      </Card>
    </View>
  );
}

function ExpenseForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { uid, household, expenses } = useSession();
  const existing = id ? expenses.find((e) => e.id === id) : undefined;
  const members = household!.memberIds;
  const money = (c: number) => formatMoney(c, household!.currency);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [amountText, setAmountText] = useState(existing ? toInputString(existing.amountCents) : '');
  const [paidBy, setPaidBy] = useState(existing?.paidBy ?? uid!);
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [category, setCategory] = useState<string | null>(existing?.category ?? null);
  const [shareTexts, setShareTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(members.map((m) => [m, existing ? toInputString(existing.shares[m] ?? 0) : ''])),
  );
  // Until someone types a share by hand, shares follow the total as an even split.
  const [sharesTouched, setSharesTouched] = useState(Boolean(existing));

  const amountCents = parseAmount(amountText);
  const shares: Shares | null = useMemo(() => {
    const out: Shares = {};
    for (const m of members) {
      const v = shareTexts[m]?.trim() ? parseAmount(shareTexts[m]) : 0;
      if (v === null) return null;
      out[m] = v;
    }
    return out;
  }, [shareTexts, members]);

  const left = amountCents !== null && shares ? remaining(amountCents, shares) : null;
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date));
  const canSave =
    title.trim().length > 0 && amountCents !== null && shares !== null && isValidSplit(amountCents, shares) && dateOk;

  function onAmountChange(t: string) {
    setAmountText(t);
    const cents = parseAmount(t);
    if (!sharesTouched && cents !== null) applyShares(equalSplit(cents, members));
  }

  function applyShares(s: Shares) {
    setShareTexts(Object.fromEntries(members.map((m) => [m, toInputString(s[m] ?? 0)])));
  }

  function onShareChange(member: string, t: string) {
    setSharesTouched(true);
    setShareTexts((prev) => ({ ...prev, [member]: t }));
  }

  /** Give whatever is left of the total to this person. */
  function giveRestTo(member: string) {
    if (amountCents === null || !shares) return;
    const others = members.filter((m) => m !== member).reduce((sum, m) => sum + shares[m], 0);
    setSharesTouched(true);
    setShareTexts((prev) => ({ ...prev, [member]: toInputString(Math.max(0, amountCents - others)) }));
  }

  function save() {
    if (!canSave || amountCents === null || !shares) return;
    const input: ExpenseInput = {
      kind: 'expense',
      title: title.trim(),
      amountCents,
      paidBy,
      shares,
      date,
      category,
    };
    const op = existing ? updateExpense(household!.id, existing.id, input) : addExpense(household!.id, uid!, input);
    op.catch((e) => Alert.alert('Could not save', String(e)));
    router.back();
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Field label="What was it?" value={title} onChangeText={setTitle} placeholder="e.g. Groceries at Big C" />
          <Field
            label="Total amount"
            value={amountText}
            onChangeText={onAmountChange}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
          <Text style={styles.label}>Paid by</Text>
          <Chips
            options={members.map((m) => ({ value: m, label: memberName(household!, m, uid) }))}
            value={paidBy}
            onChange={setPaidBy}
          />
          <Text style={styles.label}>Category (optional)</Text>
          <Chips
            options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            value={category}
            onChange={(c) => setCategory(c === category ? null : c)}
          />
        </Card>

        <Card>
          <View style={styles.row}>
            <Text style={styles.h2}>Who owes what</Text>
            <Pressable
              onPress={() => {
                if (amountCents !== null) applyShares(equalSplit(amountCents, members));
                setSharesTouched(false);
              }}
            >
              <Text style={{ color: colors.primary, fontWeight: '600' }}>Split equally</Text>
            </Pressable>
          </View>
          {members.map((m) => (
            <View key={m} style={[styles.row, { marginBottom: 10 }]}>
              <Text style={[styles.body, { flex: 1 }]}>{memberName(household!, m, uid)}</Text>
              <Pressable onPress={() => giveRestTo(m)} style={{ marginRight: 10 }}>
                <Text style={{ color: colors.primary }}>Rest</Text>
              </Pressable>
              <TextInput
                value={shareTexts[m]}
                onChangeText={(t) => onShareChange(m, t)}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.muted}
                style={[styles.input, { width: 120, textAlign: 'right' }]}
              />
            </View>
          ))}
          {left !== null && left !== 0 && (
            <Text style={{ color: colors.danger }}>
              {left > 0 ? `${money(left)} still to assign` : `${money(-left)} too much assigned`}
            </Text>
          )}
          {left === 0 && amountCents !== null && amountCents > 0 && (
            <Text style={{ color: colors.positive }}>Adds up to {money(amountCents)}</Text>
          )}
        </Card>

        <Button title={existing ? 'Save changes' : 'Add expense'} onPress={save} disabled={!canSave} />
        {existing && (
          <Button title="Delete expense" variant="danger" onPress={() => confirmDelete(household!.id, existing.id)} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
