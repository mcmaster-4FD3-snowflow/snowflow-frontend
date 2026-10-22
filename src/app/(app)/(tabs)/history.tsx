import { useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';

import { CompletedStopCard } from '@/features/routes/components/CompletedStopCard';
import { PhotoViewer } from '@/features/routes/components/PhotoViewer';
import {
  EmptyState,
  ListSeparator,
  listStyles,
  RouteScreenLayout,
} from '@/features/routes/components/RouteScreenLayout';
import { isStopDone, type ActiveRouteStop } from '@/features/routes/types';
import { useActiveRoute } from '@/features/routes/useActiveRoute';
import { formatDate } from '@/lib/format';
import { colors, spacing } from '@/theme';

type Section = { title: string; data: ActiveRouteStop[] };

function groupByCompletionDate(stops: ActiveRouteStop[]): Section[] {
  const sections = new Map<string, ActiveRouteStop[]>();
  for (const stop of stops) {
    // Skipped stops have no completion time, so they share an undated section.
    const title = stop.completed_at ? `Completed [${formatDate(new Date(stop.completed_at))}]` : 'Completed';
    sections.set(title, [...(sections.get(title) ?? []), stop]);
  }
  return Array.from(sections, ([title, data]) => ({ title, data }));
}

export default function HistoryScreen() {
  const { state, isRefreshing, refresh, retry } = useActiveRoute();
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  return (
    <RouteScreenLayout title="History" state={state} onRetry={retry}>
      {(route) => {
        const done = (route?.stops ?? []).filter((stop) => isStopDone(stop.status));

        return (
          <>
            <SectionList
              sections={groupByCompletionDate(done)}
              keyExtractor={(stop) => stop.stop_id}
              renderItem={({ item }) => <CompletedStopCard stop={item} onViewImage={setPhotoUrl} />}
              renderSectionHeader={({ section }) => <Text style={listStyles.sectionLabel}>{section.title}</Text>}
              renderSectionFooter={() => <View style={styles.sectionGap} />}
              ItemSeparatorComponent={ListSeparator}
              stickySectionHeadersEnabled={false}
              ListEmptyComponent={
                <EmptyState
                  fill
                  title="Nothing completed yet"
                  body={
                    route
                      ? 'Stops you finish on this route will show up here.'
                      : "You don't have an active route yet. Pull down to check again."
                  }
                />
              }
              contentContainerStyle={listStyles.content}
              refreshControl={
                <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={colors.primary} />
              }
            />
            <PhotoViewer url={photoUrl} onClose={() => setPhotoUrl(null)} />
          </>
        );
      }}
    </RouteScreenLayout>
  );
}

const styles = StyleSheet.create({
  sectionGap: {
    height: spacing.xxl,
  },
});
