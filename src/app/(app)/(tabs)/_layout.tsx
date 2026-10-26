import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/features/auth/AuthProvider';
import { colors } from '@/theme';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

function tabIcon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return (
      <MaterialCommunityIcons
        name={name}
        size={size}
        color={typeof color === 'number' ? undefined : (color ?? undefined)}
      />
    );
  };
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const bottomPadding = Math.max(insets.bottom, 8);

  const { profile, isProfileLoading } = useAuth();
  const role = profile?.role;
  const isDriver = !isProfileLoading && role === 'driver';
  const isManager = !isProfileLoading && role === 'manager';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelPosition: 'below-icon',
        tabBarLabel: ({ color, children }) => (
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.label, { color }]}>
            {children}
          </Text>
        ),
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 60 + Math.max(0, fontScale - 1) * 18 + bottomPadding,
          paddingTop: 4,
          paddingBottom: bottomPadding,
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Protected guard={isDriver}>
        <Tabs.Screen name="index" options={{ title: 'Overview', tabBarIcon: tabIcon('map-outline') }} />
        <Tabs.Screen name="jobs" options={{ title: 'Jobs', tabBarIcon: tabIcon('briefcase-outline') }} />
        <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: tabIcon('history') }} />
        <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: tabIcon('dots-horizontal') }} />
      </Tabs.Protected>
      <Tabs.Protected guard={isManager}>
        <Tabs.Screen name="dashboard" options={{ title: 'Overview', tabBarIcon: tabIcon('view-dashboard-outline') }} />
        <Tabs.Screen name="live-map" options={{ title: 'Live Map', tabBarIcon: tabIcon('map-outline') }} />
        <Tabs.Screen name="drivers-list" options={{ title: 'Drivers', tabBarIcon: tabIcon('account-group-outline') }} />
        <Tabs.Screen name="jobs-list" options={{ title: 'Jobs', tabBarIcon: tabIcon('briefcase-outline') }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('dots-horizontal') }} />
      </Tabs.Protected>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    textAlign: 'center',
    maxWidth: '100%',
  },
});
