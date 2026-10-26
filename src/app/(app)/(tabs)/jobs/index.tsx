import { router } from 'expo-router';
import { FlatList, RefreshControl, Text } from 'react-native';

import {
  EmptyState,
  ListSeparator,
  listStyles,
  RouteScreenLayout,
} from '@/features/routes/components/RouteScreenLayout';
import { StopCard } from '@/features/routes/components/StopCard';
import { isStopDone } from '@/features/routes/types';
import { useActiveRoute } from '@/features/routes/useActiveRoute';
import { colors } from '@/theme';

export default function JobsScreen() {
  const { state, isRefreshing, refresh, retry } = useActiveRoute();

  return (
    <RouteScreenLayout title="Jobs" state={state} onRetry={retry}>
      {(route) => {
        const remaining = (route?.stops ?? []).filter((stop) => !isStopDone(stop.status));

        return (
          <FlatList
            data={remaining}
            keyExtractor={(stop) => stop.stop_id}
            renderItem={({ item }) => (
              <StopCard
                stop={item}
                onPress={() => router.push({ pathname: '/jobs/[stopId]', params: { stopId: item.stop_id } })}
              />
            )}
            ItemSeparatorComponent={ListSeparator}
            ListHeaderComponent={
              remaining.length > 0 ? <Text style={listStyles.sectionLabel}>Assigned Operations</Text> : undefined
            }
            ListEmptyComponent={
              <EmptyState
                fill
                title={route ? 'Route complete' : 'No route assigned'}
                body={
                  route
                    ? 'Every stop on this route is done. Nice work.'
                    : "You don't have an active route yet. Pull down to check again."
                }
              />
            }
            contentContainerStyle={listStyles.content}
            refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={colors.primary} />}
          />
        );
      }}
    </RouteScreenLayout>
  );
}
