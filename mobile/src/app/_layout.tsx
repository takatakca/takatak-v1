// Root: fonts, splash, session, optional biometric lock, and the signed-in / signed-out stacks.
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Montserrat_700Bold, Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat';
import { SessionProvider, useSession } from '../lib/session';
import { LanguageProvider, useLanguage } from '../lib/language';
import { LockGate } from '../components/LockGate';
import { colors, fonts } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Navigator() {
  const { ready, signedIn } = useSession();
  const { ready: languageReady, t } = useLanguage();
  useEffect(() => { if (ready && languageReady) SplashScreen.hideAsync().catch(() => undefined); }, [ready, languageReady]);
  if (!ready || !languageReady) return null;
  return (
    <LockGate active={signedIn}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.canvas },
          headerShadowVisible: false,
          headerTintColor: colors.ink,
          headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
          <Stack.Screen name="sign-in" options={{ title: '' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="invoices" options={{ title: t('Factures', 'Invoices') }} />
          <Stack.Screen name="leads" options={{ title: t('Demandes reçues', 'Enquiries') }} />
          <Stack.Screen name="web" options={{ title: t('Sites et domaines', 'Websites and domains') }} />
          <Stack.Screen name="team" options={{ title: t('Équipe', 'Team') }} />
          <Stack.Screen name="workspaces" options={{ title: t('Entreprises', 'Businesses'), presentation: 'modal' }} />
        </Stack.Protected>
      </Stack>
    </LockGate>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Montserrat_700Bold, Montserrat_800ExtraBold });
  if (!loaded) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <SafeAreaProvider>
        <LanguageProvider>
          <SessionProvider>
            <StatusBar style="light" />
            <Navigator />
          </SessionProvider>
        </LanguageProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
