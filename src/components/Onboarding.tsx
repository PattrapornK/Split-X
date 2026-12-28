import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createHousehold, joinHousehold } from '../lib/data';
import { currencySymbol } from '../lib/money';
import { Icon, type IconName } from './Icon';
import { useColors } from './theme';
import { Button, Chips, Field, Txt } from './ui';

type Mode = 'create' | 'join';

const CURRENCIES = ['THB', 'EUR', 'USD', 'GBP'];
const OTHER = 'other';

/** First run: create a household, or join your partner's with their invite code. */
export function Onboarding({ uid }: { uid: string }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('create');
  const [name, setName] = useState('');
  const [householdName, setHouseholdName] = useState('Our home');
  const [choice, setChoice] = useState('THB');
  const [otherCurrency, setOtherCurrency] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currency = choice === OTHER ? otherCurrency : choice;
  const canSubmit =
    name.trim().length > 0 &&
    (mode === 'create' ? householdName.trim().length > 0 && /^[A-Z]{3}$/.test(currency) : code.trim().length === 6);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      if (mode === 'create') await createHousehold(uid, name.trim(), householdName.trim(), currency);
      else await joinHousehold(uid, name.trim(), code);
      // The session listener picks up the new household and shows the home screen.
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const tile = (value: Mode, icon: IconName, label: string) => {
    const selected = mode === value;
    return (
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        onPress={() => {
          setMode(value);
          setError(null);
        }}
        style={[styles.tile, { backgroundColor: selected ? c.orange : c.surface }]}
      >
        <Icon name={icon} size={30} color={selected ? c.onOrange : c.muted} />
        <Txt kind="heading" color={selected ? c.onOrange : c.text}>
          {label}
        </Txt>
      </Pressable>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <Image source={require('../../assets/icon.png')} style={styles.logo} accessibilityIgnoresInvertColors />
          <Txt kind="title">Split-X</Txt>
        </View>

        <View style={styles.tiles}>
          {tile('create', 'Home', 'New home')}
          {tile('join', 'key', 'Join')}
        </View>

        <Field hint="Your name" value={name} onChangeText={setName} autoComplete="given-name" />
        {mode === 'create' ? (
          <>
            <Field hint="Home name" value={householdName} onChangeText={setHouseholdName} />
            <Chips
              options={[
                ...CURRENCIES.map((v) => ({ value: v, label: `${currencySymbol(v)} ${v}` })),
                { value: OTHER, label: 'Other' },
              ]}
              value={choice}
              onChange={setChoice}
            />
            {choice === OTHER && (
              <Field
                hint="Currency code, like JPY"
                value={otherCurrency}
                onChangeText={(t) => setOtherCurrency(t.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={3}
              />
            )}
          </>
        ) : (
          <Field
            hint="6-letter code"
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
          />
        )}
        {error && <Txt color={c.danger}>{error}</Txt>}
        <Button
          title={mode === 'create' ? 'Create home' : 'Join home'}
          onPress={submit}
          disabled={!canSubmit || busy}
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 12, width: '100%', maxWidth: 520, alignSelf: 'center' },
  brand: { alignItems: 'center', gap: 10, marginBottom: 20 },
  logo: { width: 84, height: 84, borderRadius: 20 },
  tiles: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  tile: { flex: 1, height: 112, borderRadius: 24, alignItems: 'center', justifyContent: 'center', gap: 6 },
});
