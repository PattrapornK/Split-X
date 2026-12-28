import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AmountInput } from '../components/AmountInput';
import { DatePicker } from '../components/DatePicker';
import { Flow } from '../components/Flow';
import { categoryIcon, Icon } from '../components/Icon';
import { SplitEditor } from '../components/SplitEditor';
import { font, useColors } from '../components/theme';
import { Button, Field, Panel, PeoplePicker, Txt } from '../components/ui';
import {
  CATEGORIES,
  addExpense,
  deleteExpense,
  todayISO,
  updateExpense,
  type Expense,
  type ExpenseInput,
} from '../lib/data';
import { dayLabel } from '../lib/dates';
import { formatMoney, parseAmount, toInputString } from '../lib/money';
import { useSession } from '../lib/session';
import { equalSplit, isValidSplit, remaining, type Shares } from '../lib/split';

/** Add or edit an expense, split by exact amounts. */
export default function ExpenseScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { uid, household, expenses } = useSession();
  const existing = id ? expenses.find((e) => e.id === id) : undefined;

  if (!household || !uid) return null;
  if (existing?.kind === 'settlement') return <SettlementDetails payment={existing} />;
  return <ExpenseForm key={existing?.id ?? 'new'} />;
}

function confirmDelete(householdId: string, expenseId: string) {
  const run = () => {
    deleteExpense(householdId, expenseId).catch((e) => Alert.alert('Could not delete', String(e)));
    router.back();
  };
  if (Platform.OS === 'web') return run();
  Alert.alert('Delete this for everyone?', undefined, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: run },
  ]);
}

function SettlementDetails({ payment }: { payment: Expense }) {
  const c = useColors();
  const { uid, household } = useSession();
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.content}>
      <Panel style={{ gap: 12 }}>
        <Flow
          household={household!}
          uid={uid!}
          from={payment.paidBy}
          to={Object.keys(payment.shares)[0]}
          verb="paid"
        />
        <Txt color={c.onOrange} numberOfLines={1} adjustsFontSizeToFit style={styles.paid}>
          {formatMoney(payment.amountCents, household!.currency)}
        </Txt>
        <Txt color={c.onOrange} style={{ textAlign: 'center' }}>
          {dayLabel(payment.date, todayISO())}
        </Txt>
      </Panel>
      <Button title="Delete payment" variant="danger" onPress={() => confirmDelete(household!.id, payment.id)} />
    </ScrollView>
  );
}

function ExpenseForm() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { uid, household, expenses } = useSession();
  const existing = id ? expenses.find((e) => e.id === id) : undefined;
  const members = household!.memberIds;
  const money = (cents: number) => formatMoney(cents, household!.currency);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [amountText, setAmountText] = useState(existing ? toInputString(existing.amountCents) : '');
  const [paidBy, setPaidBy] = useState(existing?.paidBy ?? uid!);
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [pickingDate, setPickingDate] = useState(false);
  const [category, setCategory] = useState<string | null>(existing?.category ?? null);
  const [shareTexts, setShareTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(members.map((m) => [m, existing ? toInputString(existing.shares[m] ?? 0) : ''])),
  );
  // Until someone changes the split by hand, shares follow the total as an even split.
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
  // A category on its own is enough: "Groceries" becomes the title.
  const finalTitle = title.trim() || category || '';
  const canSave = finalTitle.length > 0 && amountCents !== null && shares !== null && isValidSplit(amountCents, shares);

  function onAmountChange(t: string) {
    setAmountText(t);
    const cents = parseAmount(t);
    if (sharesTouched && members.length > 1) return;
    if (cents !== null) applyShares(equalSplit(cents, members));
    else if (!t.trim()) setShareTexts(Object.fromEntries(members.map((m) => [m, ''])));
  }

  function applyShares(s: Shares) {
    setShareTexts(Object.fromEntries(members.map((m) => [m, toInputString(s[m] ?? 0)])));
  }

  function onShareChange(member: string, t: string) {
    setSharesTouched(true);
    const typed = t.trim() ? parseAmount(t) : 0;
    const next: Record<string, string> = { ...shareTexts, [member]: t };
    // With two people, the other one always gets what is left.
    if (members.length === 2 && amountCents !== null && typed !== null) {
      const other = members.find((m) => m !== member)!;
      next[other] = toInputString(Math.max(0, amountCents - typed));
    }
    setShareTexts(next);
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
    const input: ExpenseInput = { kind: 'expense', title: finalTitle, amountCents, paidBy, shares, date, category };
    const op = existing ? updateExpense(household!.id, existing.id, input) : addExpense(household!.id, uid!, input);
    op.catch((e) => Alert.alert('Could not save', String(e)));
    router.back();
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AmountInput
          value={amountText}
          onChangeText={onAmountChange}
          currency={household!.currency}
          autoFocus={!existing}
        />

        <View style={styles.categories}>
          {CATEGORIES.map((cat) => {
            const selected = cat === category;
            return (
              <Pressable
                key={cat}
                accessibilityRole="button"
                accessibilityLabel={cat}
                accessibilityState={{ selected }}
                onPress={() => setCategory(selected ? null : cat)}
                style={[styles.category, { backgroundColor: selected ? c.orange : c.surface }]}
              >
                <Icon name={categoryIcon(cat)} color={selected ? c.onOrange : c.text} />
              </Pressable>
            );
          })}
        </View>
        <Field hint={category ?? 'What for?'} value={title} onChangeText={setTitle} />

        <View style={styles.between}>
          <Txt kind="heading">Paid by</Txt>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Date, ${dayLabel(date, todayISO())}`}
            onPress={() => setPickingDate((v) => !v)}
            style={[styles.pill, { backgroundColor: c.surface }]}
          >
            <Icon name="calendar" size={18} color={c.text} />
            <Txt>{dayLabel(date, todayISO())}</Txt>
          </Pressable>
        </View>
        <PeoplePicker household={household!} uid={uid!} value={paidBy} onChange={setPaidBy} label="Paid by" />
        {pickingDate && (
          <DatePicker
            value={date}
            onChange={(d) => {
              setDate(d);
              setPickingDate(false);
            }}
          />
        )}

        {members.length > 1 && (
          <>
            <View style={styles.between}>
              <Txt kind="heading">Split</Txt>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (amountCents !== null) applyShares(equalSplit(amountCents, members));
                  setSharesTouched(false);
                }}
                style={[styles.pill, { backgroundColor: c.surface }]}
              >
                <Txt>{members.length === 2 ? '50/50' : 'Equal'}</Txt>
              </Pressable>
            </View>
            <SplitEditor
              household={household!}
              uid={uid!}
              totalCents={amountCents}
              shares={shares}
              shareTexts={shareTexts}
              onShareText={onShareChange}
              onShares={(s) => {
                setSharesTouched(true);
                applyShares(s);
              }}
              onRest={giveRestTo}
            />
            {left !== null && left !== 0 && (
              <Txt color={c.danger} accessibilityLiveRegion="polite">
                {left > 0 ? `${money(left)} left to split` : `${money(-left)} too much`}
              </Txt>
            )}
          </>
        )}

        <Button title="Save" onPress={save} disabled={!canSave} style={{ marginTop: 8 }} />
        {existing && (
          <Button title="Delete" variant="danger" onPress={() => confirmDelete(household!.id, existing.id)} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingTop: 0, paddingBottom: 40, gap: 14, width: '100%', maxWidth: 520, alignSelf: 'center' },
  categories: { flexDirection: 'row', gap: 6 },
  category: { flex: 1, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 22 },
  paid: { fontSize: 52, lineHeight: 68, fontFamily: font.bold, textAlign: 'center' },
});
