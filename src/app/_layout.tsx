import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Platform } from 'react-native';

import { SplashScreenController } from '@/components/SplashScreenController';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { useManagerWebPush } from '@/features/push/useManagerWebPush';
import { useAuthDeepLinks } from '@/lib/authLinking';
import { DisplayModeProvider } from '@/theme/DisplayModeProvider';
import { colors } from '@/theme';
import LogBox from '@expo/log-box/LogBox';

if (__DEV__ && Platform.OS === 'web') {
  LogBox.ignoreLogs([/^The action 'ROUTE_NAMES_CHANGED' with payload .* was not handled by any navigator\./]);
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <DisplayModeProvider>
          <AuthProvider>
            <SplashScreenController />
            <ManagerWebPushController />
            <RootNavigator />
          </AuthProvider>
        </DisplayModeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function ManagerWebPushController() {
  useManagerWebPush();
  return null;
}

function RootNavigator() {
  const { session, isLoading } = useAuth();
  useAuthDeepLinks();

  // Preserve deep-linked job screens while the persisted session is restored.
  if (isLoading) {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>

      <Stack.Protected guard={!session}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="forgot-password" />
      </Stack.Protected>

      {/* Reachable in both states: a recovery link signs the user in first. */}
      <Stack.Screen name="reset-password" />
    </Stack>
  );
}
