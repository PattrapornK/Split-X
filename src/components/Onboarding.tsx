import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { createHousehold, joinHousehold } from '../lib/data';
import { Button, Card, Chips, Field, colors, styles } from './ui';

type Mode = 'create' | 'join';

/** First run: create a household, or join your partner's with their invite code. */
export function Onboarding({ uid }: { uid: string }) {
  const [mode, setMode] = useState<Mode>('create');
  const [name, setName] = useState('');
  const [householdName, setHouseholdName] = useState('Our home');
  const [currency, setCurrency] = useState('THB');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.h1}>Welcome to Split-X</Text>
        <Text style={[styles.muted, { marginBottom: 16 }]}>
          Share household costs with your partner. One of you creates the household, the other joins with the code.
        </Text>
        <Chips<Mode>
          options={[
            { value: 'create', label: 'Create household' },
            { value: 'join', label: 'Join with a code' },
          ]}
          value={mode}
          onChange={setMode}
        />
        <Card>
          <Field label="Your name" value={name} onChangeText={setName} placeholder="e.g. Pat" />
          {mode === 'create' ? (
            <>
              <Field label="Household name" value={householdName} onChangeText={setHouseholdName} />
              <Field
                label="Currency (3-letter code)"
                value={currency}
                onChangeText={(t) => setCurrency(t.toUpperCase())}
                autoCapitalize="characters"
                maxLength={3}
              />
            </>
          ) : (
            <Field
              label="Invite code"
              value={code}
              onChangeText={(t) => setCode(t.toUpperCase())}
              autoCapitalize="characters"
              maxLength={6}
              placeholder="6 letters"
            />
          )}
          {error && <Text style={{ color: colors.danger, marginBottom: 8 }}>{error}</Text>}
          <Button
            title={busy ? 'Please wait…' : mode === 'create' ? 'Create household' : 'Join household'}
            onPress={submit}
            disabled={!canSubmit || busy}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
