import { colors, radii, shadows, spacing, typography } from '@/theme';
import type { Driver } from '@/types/database';
import { Feather } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDrivers } from '@/features/manager/useDrivers';
import { activeDriverRoutes, useManagerRoutes, type ManagerRoute } from '@/features/manager/useManagerRoutes';
import AssignedRouteMap from '@/features/routes/components/AssignedRouteMap';
import { decodeRoutePolyline, isValidCoordinate } from '@/features/routes/routeMap';
import type { ActiveRouteStop } from '@/features/routes/types';

const EMPTY_STOPS: ActiveRouteStop[] = [];

function driverName(driver: Driver): string {
  const first = driver.first_name?.trim() ?? '';
  const lastInitial = (driver.last_name?.trim() ?? '').charAt(0).toUpperCase();

  if (!first) {
    return lastInitial ? `${lastInitial}.` : 'Driver';
  }
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

function ActiveRouteMap({ route }: { route: ManagerRoute }) {
  const geometry = useMemo(() => {
    try {
      const depot = { latitude: route.start_latitude, longitude: route.start_longitude };
      if (!isValidCoordinate(depot)) {
        throw new Error('The assigned route contains invalid location coordinates.');
      }
      return { coordinates: decodeRoutePolyline(route.overview_polyline ?? ''), depot };
    } catch (error) {
      console.warn('Assigned route geometry is invalid:', error);
      return null;
    }
  }, [route]);

  if (!geometry) {
    return (
      <View style={styles.mapPlaceholder}>
        <Text style={styles.mapPlaceholderText}>The assigned route map is unavailable.</Text>
      </View>
    );
  }

  return (
    <AssignedRouteMap
      coordinates={geometry.coordinates}
      depot={geometry.depot}
      stops={EMPTY_STOPS}
      currentStopId={null}
    />
  );
}

export default function ManagerLiveMapScreen() {
  const insets = useSafeAreaInsets();
  const { state: driversState, retry: retryDrivers } = useDrivers();
  const { state: routesState, retry: retryRoutes } = useManagerRoutes();
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);

  const pending = driversState.status === 'loading' || routesState.status === 'loading';
  const errorMessage =
    driversState.status === 'error'
      ? driversState.message
      : routesState.status === 'error'
        ? routesState.message
        : null;

  const entries = useMemo(() => {
    if (driversState.status !== 'success' || routesState.status !== 'success') {
      return [];
    }
    return activeDriverRoutes(routesState.routes, driversState.drivers);
  }, [driversState, routesState]);

  const selected = entries.find((entry) => entry.driver.id === selectedDriverId) ?? entries[0] ?? null;

  const retry = () => {
    if (driversState.status === 'error') {
      retryDrivers();
    }
    if (routesState.status === 'error') {
      retryRoutes();
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Map</Text>
        <Pressable
          style={styles.notificationButton}
          hitSlop={8}
          onPress={() => console.log('Action handled: issue', 'notification_center')}
        >
          <Feather name="bell" size={22} color={colors.text} />
          <View style={styles.notificationDot} />
        </Pressable>
      </View>

      <View style={styles.headerDivider} />

      <View style={styles.mapViewport}>
        {pending ? (
          <View style={styles.mapPlaceholder}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : errorMessage ? (
          <View style={styles.mapPlaceholder}>
            <Feather name="map" size={40} color={colors.textMuted} />
            <Text style={styles.mapPlaceholderText}>{errorMessage}</Text>
          </View>
        ) : selected ? (
          <ActiveRouteMap key={selected.route.id} route={selected.route} />
        ) : (
          <View style={styles.mapPlaceholder}>
            <Feather name="map" size={40} color={colors.textMuted} />
            <Text style={styles.mapPlaceholderText}>No active routes.</Text>
          </View>
        )}
      </View>

      <View style={styles.bottomSheetContainer}>
        <View style={styles.dragHandle} />
        <Text style={styles.sheetTitle}>Driver List</Text>

        {pending ? (
          <ActivityIndicator color={colors.primary} style={styles.sheetStatus} />
        ) : errorMessage ? (
          <View style={styles.sheetStatus}>
            <Text style={styles.sheetStatusText}>{errorMessage}</Text>
            <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.sheetScroll} showsVerticalScrollIndicator={false}>
            {entries.length === 0 ? <Text style={styles.sheetStatusText}>No active routes.</Text> : null}
            {entries.map((entry) => {
              const isSelected = entry.driver.id === selected?.driver.id;
              const name = driverName(entry.driver);
              return (
                <Pressable
                  key={entry.driver.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Show route for ${name}`}
                  onPress={() => setSelectedDriverId(entry.driver.id)}
                  style={[styles.vehicleRow, isSelected && styles.vehicleRowSelected]}
                >
                  <View style={styles.vehicleDetails}>
                    <Text style={[styles.vehicleName, isSelected && styles.vehicleNameSelected]}>{name}</Text>
                    {entry.driver.truck_identifier ? (
                      <Text style={styles.vehicleMeta}>{entry.driver.truck_identifier}</Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  headerTitle: {
    ...typography.title,
    fontSize: 24,
  },
  headerDivider: {
    height: 1,
    backgroundColor: colors.border,
    width: '100%',
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  notificationDot: {
    position: 'absolute',
    top: 11,
    right: 13,
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.danger,
  },
  mapViewport: {
    flex: 1,
    position: 'relative',
    backgroundColor: colors.surfaceMuted,
    marginHorizontal: spacing.lg,
    borderRadius: radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  mapPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  mapPlaceholderText: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.md,
    maxWidth: 240,
    color: colors.textMuted,
  },
  bottomSheetContainer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: 220,
    ...shadows.card,
  },
  dragHandle: {
    width: 36,
    height: 4,
    backgroundColor: colors.borderStrong,
    borderRadius: radii.pill,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  sheetTitle: {
    ...typography.body,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.md,
  },
  sheetScroll: {
    gap: spacing.sm,
  },
  sheetStatus: {
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  sheetStatusText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  retry: {
    alignSelf: 'flex-start',
  },
  retryText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  vehicleRowSelected: {
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSubtle,
    borderBottomColor: 'transparent',
  },
  vehicleDetails: {
    flex: 1,
  },
  vehicleName: {
    ...typography.body,
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  vehicleNameSelected: {
    color: colors.primary,
  },
  vehicleMeta: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textMuted,
  },
});
