import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { colors, sizes, spacing, typography } from '@/theme';

import { isStopDone, type ActiveRoute } from '../types';
import type { ActiveRouteState } from '../useActiveRoute';
import { ConnectivityBadge } from './ConnectivityBadge';
import { RouteProgress } from './RouteProgress';

type RouteScreenLayoutProps = {
  title: string;
  state: ActiveRouteState;
  onRetry: () => void;
  showProgress?: boolean;
  /** Rendered once loaded; `route` is null when the driver has no active route. */
  children: (route: ActiveRoute | null) => ReactNode;
};

export function RouteScreenLayout({ title, state, onRetry, showProgress = true, children }: RouteScreenLayoutProps) {
  const route = state.status === 'success' ? state.route : null;
  const stops = route?.stops ?? [];
  const completed = stops.filter((stop) => isStopDone(stop.status)).length;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <View style={styles.inner}>
          <View style={styles.titleRow}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <ConnectivityBadge />
          </View>
          {route && showProgress ? (
            <View style={styles.progress}>
              <RouteProgress completed={completed} total={stops.length} />
            </View>
          ) : null}
        </View>
      </View>

      {state.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centered}>
          <EmptyState title="Something went wrong" body={state.message} />
          <View style={styles.retry}>
            <PrimaryButton label="Try again" onPress={onRetry} />
          </View>
        </View>
      ) : (
        children(route)
      )}
    </SafeAreaView>
  );
}

export function EmptyState({ title, body, fill = false }: { title: string; body: string; fill?: boolean }) {
  return (
    <View style={[styles.empty, fill && styles.fill]}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

export function ListSeparator() {
  return <View style={listStyles.separator} />;
}

export const listStyles = StyleSheet.create({
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: sizes.contentMaxWidth,
    alignSelf: 'center',
    padding: spacing.xxl,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: spacing.lg,
  },
  separator: {
    height: spacing.lg,
  },
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  inner: {
    width: '100%',
    maxWidth: sizes.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: typography.title,
  progress: {
    marginTop: spacing.xxl,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.huge,
  },
  fill: {
    flex: 1,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  emptyBody: {
    ...typography.body,
    marginTop: spacing.sm,
    textAlign: 'center',
    color: colors.textMuted,
  },
  retry: {
    marginTop: spacing.xxl,
    width: '100%',
    maxWidth: sizes.formMaxWidth,
  },
});
