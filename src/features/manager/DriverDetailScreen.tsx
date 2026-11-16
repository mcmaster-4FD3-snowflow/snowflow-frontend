import { colors, radii, spacing } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DeleteDriverModal } from '@/features/manager/components/DeleteDriverModal';
import { EditDriverModal } from '@/features/manager/components/EditDriverModal';
import { driverListName } from '@/features/manager/DriversListScreen';
import { useDrivers } from '@/features/manager/useDrivers';

function routeParam(value: string | string[] | undefined): string | null {
  if (typeof value === 'string') {
    return value;
  }
  return Array.isArray(value) ? (value[0] ?? null) : null;
}

export default function DriverDetailScreen() {
  const insets = useSafeAreaInsets();
  const { driverId } = useLocalSearchParams<{ driverId: string }>();
  const id = routeParam(driverId);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const { state, retry, reload } = useDrivers();
  const driver = state.status === 'success' ? (state.drivers.find((item) => item.id === id) ?? null) : null;
  const plowOptions =
    state.status === 'success'
      ? [
          ...new Set(state.drivers.map((item) => item.truck_identifier.trim()).filter((value) => value.length > 0)),
        ].sort((a, b) => a.localeCompare(b))
      : [];

  function leaveDetail() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/drivers-list');
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Drivers - {driver ? driverListName(driver) : 'Driver'}
        </Text>
        <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to drivers" hitSlop={8} onPress={leaveDetail}>
            <Feather name="arrow-left" size={22} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete driver"
            hitSlop={8}
            disabled={!driver}
            onPress={() => setDeleteVisible(true)}
          >
            <Feather name="trash-2" size={22} color={colors.danger} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit driver"
            hitSlop={8}
            disabled={!driver}
            onPress={() => setEditVisible(true)}
          >
            <Feather name="edit-2" size={22} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      {state.status === 'loading' ? <Text style={styles.statusText}>Loading driver...</Text> : null}
      {state.status === 'error' ? (
        <View style={styles.status}>
          <Text style={styles.statusText}>{state.message}</Text>
          <Pressable accessibilityRole="button" onPress={retry}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      {state.status === 'success' && !driver ? (
        <Text style={styles.statusText}>This driver is no longer on your list.</Text>
      ) : null}

      {driver ? (
        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Field label="First Name" value={driver.first_name ?? ''} />
          <Field label="Last Name" value={driver.last_name ?? ''} />
          <Field label="Phone" value={driver.phone_number} />
          <Field label="Email Address" value={driver.email ?? ''} />
          <Field label="Plow #" value={driver.truck_identifier} />
        </ScrollView>
      ) : null}

      {driver ? (
        <DeleteDriverModal
          visible={deleteVisible}
          driverId={driver.id}
          driverName={driverListName(driver)}
          onClose={() => setDeleteVisible(false)}
          onRemoved={() => {
            setDeleteVisible(false);
            leaveDetail();
          }}
        />
      ) : null}

      {driver ? (
        <EditDriverModal
          key={`${driver.phone_number}:${driver.truck_identifier}`}
          visible={editVisible}
          driverId={driver.id}
          driverName={driverListName(driver)}
          phoneNumber={driver.phone_number}
          truckIdentifier={driver.truck_identifier}
          plowOptions={plowOptions}
          onClose={() => setEditVisible(false)}
          onUpdated={() => {
            setEditVisible(false);
            reload();
          }}
        />
      ) : null}
    </View>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput editable={false} pointerEvents="none" value={value} style={styles.input} />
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  headerTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  form: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  field: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  status: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  statusText: {
    paddingHorizontal: spacing.lg,
    fontSize: 15,
    color: colors.textMuted,
  },
  retryText: {
    paddingHorizontal: spacing.lg,
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
});
