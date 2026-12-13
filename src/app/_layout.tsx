import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../components/ui';
import { SessionProvider } from '../lib/session';

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Split-X' }} />
        <Stack.Screen name="expense" options={{ title: 'Expense', presentation: 'modal' }} />
        <Stack.Screen name="settle" options={{ title: 'Settle up', presentation: 'modal' }} />
      </Stack>
    </SessionProvider>
  );
}
