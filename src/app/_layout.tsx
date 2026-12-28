import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { font, fontFiles, useColors } from '../components/theme';
import { IconButton } from '../components/ui';
import { SessionProvider } from '../lib/session';

export default function RootLayout() {
  const c = useColors();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: { ...base.colors, primary: c.orangeText, background: c.bg, card: c.bg, text: c.text, border: c.line },
      }}
    >
      <SessionProvider>
        <StatusBar style="auto" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: c.bg },
            headerTitleStyle: { fontFamily: font.semibold, color: c.text },
            headerTitleAlign: 'center',
            headerShadowVisible: false,
            contentStyle: { backgroundColor: c.bg },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="expense" options={{ title: '', presentation: 'modal', headerLeft: CloseButton }} />
          <Stack.Screen name="settle" options={{ title: 'Settle up', presentation: 'modal', headerLeft: CloseButton }} />
        </Stack>
      </SessionProvider>
    </ThemeProvider>
  );
}

function CloseButton() {
  // On the web a screen can be opened directly, with nothing behind it to go back to.
  return <IconButton icon="close" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;
}
