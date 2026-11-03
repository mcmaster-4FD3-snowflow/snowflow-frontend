import { Stack } from 'expo-router';

import { PushNotificationsProvider } from '@/features/notifications/PushNotificationsProvider';
import { colors } from '@/theme';

export default function AppLayout() {
  return (
    <PushNotificationsProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </PushNotificationsProvider>
  );
}
