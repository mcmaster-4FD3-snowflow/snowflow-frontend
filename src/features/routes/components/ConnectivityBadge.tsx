import { useNetworkState } from 'expo-network';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '@/theme';

export function ConnectivityBadge() {
  const { isConnected, isInternetReachable } = useNetworkState();
  // Both fields are undefined until the first reading; assume online rather than flashing "Offline".
  const isOnline = isConnected !== false && isInternetReachable !== false;

  return (
    <View
      style={[styles.badge, isOnline ? styles.online : styles.offline]}
      accessibilityRole="text"
      accessibilityLabel={isOnline ? 'Online' : 'Offline'}
    >
      <View style={[styles.dot, { backgroundColor: isOnline ? colors.successDot : colors.danger }]} />
      <Text style={[styles.label, { color: isOnline ? colors.success : colors.danger }]}>
        {isOnline ? 'Online Mode' : 'Offline Mode'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
  },
  online: {
    backgroundColor: colors.successSurface,
  },
  offline: {
    backgroundColor: colors.dangerSurface,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
});
