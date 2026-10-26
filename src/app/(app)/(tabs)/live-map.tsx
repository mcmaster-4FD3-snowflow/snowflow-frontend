import { colors, radii, shadows, spacing, typography } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ManagerLiveMapScreen() {
  const insets = useSafeAreaInsets();

  const handleAction = (type: 'driver' | 'job' | 'issue', payload?: any) => {
    console.log(`Action handled: ${type}`, payload);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Map</Text>
        <Pressable 
          style={styles.notificationButton} 
          hitSlop={8}
          onPress={() => handleAction('issue', 'notification_center')}
        >
          <Feather name="bell" size={22} color={colors.text} />
          <View style={styles.notificationDot} />
        </Pressable>
      </View>

      <View style={styles.mapViewport}>
        {/* Placeholder map, real one added later when we have the actual map */}
        <View style={styles.mapPlaceholder}>
          <Feather name="map" size={40} color={colors.textMuted} />
          <Text style={styles.mapPlaceholderText}>
            Placeholder text.
          </Text>
        </View>

      <View style={styles.headerDivider} />

        <View style={styles.mapControlsContainer}>
          <Pressable style={styles.mapControlBtn}>
            <Feather name="plus" size={18} color={colors.text} />
          </Pressable>
          <Pressable style={styles.mapControlBtn}>
            <Feather name="minus" size={18} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <View style={styles.bottomSheetContainer}>
        <View style={styles.dragHandle} />
        <Text style={styles.sheetTitle}>Driver List</Text>
        
        <ScrollView contentContainerStyle={styles.sheetScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.vehicleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.vehicleName}>Marcus V. (Plow #4)</Text>
              <Text style={styles.vehicleDetails}>Current job: 842 Winter Alpine</Text>
            </View>
            <View>
              <Text style={styles.vehicleDetails}>3 of 6 jobs</Text>
            </View>
          </View>
          
          <View style={styles.vehicleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.vehicleName}>Sarah T. (Plow #2)</Text>
              <Text style={styles.vehicleDetails}>Current job: 57 Coxwell Ave</Text>
            </View>
            <View>
              <Text style={styles.vehicleDetails}>5 of 6 jobs</Text>
            </View>
          </View>

          <View style={styles.vehicleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.vehicleName}>Dave K. (Plow #7)</Text>
              <Text style={styles.vehicleDetails}>Current job: 123 Main St</Text>
            </View>
            <View>
              <Text style={styles.vehicleDetails}>1 of 3 jobs</Text>
            </View>
          </View>
        </ScrollView>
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
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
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
  mapControlsContainer: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md,
    gap: spacing.xs,
  },
  mapControlBtn: {
    width: 36,
    height: 36,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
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
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  vehicleName: {
    ...typography.body,
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  vehicleDetails: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textMuted,
  },
  statusDotGreen: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: '#34C759',
  },
});