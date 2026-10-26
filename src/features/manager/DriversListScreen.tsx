import { colors, radii, spacing, typography } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddDriverModal } from '@/features/manager/components/AddDriverModal';
import { DriverListCard } from '@/features/manager/components/DriverListCard';
import { driverCounts, useDrivers } from '@/features/manager/useDrivers';
import { isDriverActive, type Driver } from '@/types/database';

type DriverFilter = 'all' | 'active' | 'inactive';

type NumberedDriver = {
  driver: Driver;
  number: number;
};

function namePart(value: string | null): string {
  return value?.trim() ?? '';

}

function driverListName(driver: Driver): string {
  const first = namePart(driver.first_name);
  const lastInitial = namePart(driver.last_name).charAt(0).toUpperCase();

  if (!first) {
    return lastInitial ? `${lastInitial}.` : 'Driver';

  }

  return lastInitial ? `${first} ${lastInitial}.` : first;

}

function compareDrivers(a: Driver, b: Driver): number {
  const byFirst = namePart(a.first_name).localeCompare(namePart(b.first_name));

  if (byFirst !== 0) {
    return byFirst;

  }

  return namePart(a.last_name).localeCompare(namePart(b.last_name));

}

function matchesQuery(driver: Driver, query: string): boolean {
  const needle = query.trim().toLowerCase();

  if (!needle) {
    return true;

  }

  return `${namePart(driver.first_name)} ${namePart(driver.last_name)}`.toLowerCase().includes(needle);
}

export default function DriversListScreen() {
  const insets = useSafeAreaInsets();
  const { state, retry } = useDrivers();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DriverFilter>('all');
  const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);

  const numbered = useMemo<NumberedDriver[]>(() => {
    if (state.status !== 'success') {
      return [];

    }
    return [...state.drivers].sort(compareDrivers).map((driver, index) => ({ driver, number: index + 1 }));
  }, [state]);

  const counts = useMemo(() => driverCounts(numbered.map((item) => item.driver)), [numbered]);

  const visible = useMemo(
    () =>
      numbered.filter((item) => {
        if (filter === 'active' && !isDriverActive(item.driver)) {
          return false;

        }
        if (filter === 'inactive' && isDriverActive(item.driver)) {
          return false;

        }
        return matchesQuery(item.driver, query);
      }),
    [numbered, filter, query]
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Drivers</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add driver"
          hitSlop={8}
          onPress={() => setIsAddDriverOpen(true)}
        >
          <Feather name="plus" size={28} color={colors.primary} />
        </Pressable>
      </View>

      <View style={styles.search}>
        <Feather name="search" size={18} color={colors.icon} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search by name..."
          placeholderTextColor={colors.placeholder}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.searchInput}
        />
      </View>

      {state.status === 'success' ? (
        <View style={styles.filters}>
          <FilterChip label={`All (${counts.total})`} selected={filter === 'all'} onPress={() => setFilter('all')} />
          <FilterChip
            label={`Active (${counts.active})`}
            selected={filter === 'active'}
            onPress={() => setFilter('active')}
          />
          <FilterChip
            label={`Inactive (${counts.inactive})`}
            selected={filter === 'inactive'}
            onPress={() => setFilter('inactive')}
          />
        </View>
      ) : null}

      {state.status === 'loading' ? (
        <ActivityIndicator size="small" color={colors.primary} style={styles.status} />
      ) : null}

      {state.status === 'error' ? (
        <View style={styles.status}>
          <Text style={styles.statusText}>{state.message}</Text>
          <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {state.status === 'success' ? (
        <FlatList
          data={visible}
          keyExtractor={(item) => item.driver.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={ListSeparator}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={styles.statusText}>
              {numbered.length === 0 ? 'No drivers yet.' : 'No drivers match that search.'}
            </Text>
          }
          renderItem={({ item }) => (
            <DriverListCard number={item.number} name={driverListName(item.driver)} phone={item.driver.phone_number} />
          )}
        />
      ) : null}

      <AddDriverModal visible={isAddDriverOpen} onClose={() => setIsAddDriverOpen(false)} />
    </View>
  );
}

function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipSelected : styles.chipIdle]}
    >
      <Text style={[styles.chipText, selected ? styles.chipTextSelected : styles.chipTextIdle]}>{label}</Text>
    </Pressable>
  );
}

function ListSeparator() {
  return <View style={styles.separator} />;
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
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    ...typography.title,
    fontSize: 28,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSubtle,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipIdle: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chipTextSelected: {
    color: colors.onPrimary,
  },
  chipTextIdle: {
    color: colors.textSecondary,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  separator: {
    height: spacing.md,
  },
  status: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },
  statusText: {
    fontSize: 15,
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
});
