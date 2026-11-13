import { BaseModal } from '@/components/ui/BaseModal';
import { ApiError, apiPost } from '@/lib/api';
import { colors, radii, spacing, typography } from '@/theme';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

const DEPOT = { depot_latitude: 43.2609, depot_longitude: -79.9192 };

type DispatchRunResponse = {
  status: string;
  routes_generated: number;
};

type DispatchModalProps = {
  visible: boolean;
  onClose: () => void;
  onDispatched: () => void;
};

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Session expired.';
    }
    return error.message || "Couldn't dispatch.";
  }
  return "Can't reach the server.";
}

export function DispatchModal({ visible, onClose, onDispatched }: DispatchModalProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setSaving(false);
    setError(null);
    setResult(null);
  }, [visible]);

  const dispatch = async () => {
    setSaving(true);
    setError(null);
    try {
      const response = await apiPost<DispatchRunResponse>('/manager/dispatch/run', DEPOT);
      const count = response.routes_generated;
      setResult(count === 1 ? 'Dispatched 1 route.' : `Dispatched ${count} routes.`);
      onDispatched();
    } catch (cause: unknown) {
      setError(describeError(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseModal visible={visible} title="Dispatch" onClose={onClose}>
      <Text style={styles.promptMessageText}>
        {result ?? 'Run optimizer and dispatch for all open jobs?'}
      </Text>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <View style={styles.buttonStack}>
        {result ? (
          <Pressable style={styles.confirmButton} onPress={onClose}>
            <Text style={styles.confirmBtnText}>Yes</Text>
          </Pressable>
        ) : (
          <>
            <Pressable style={styles.confirmButton} disabled={saving} onPress={() => void dispatch()}>
              {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.confirmBtnText}>Dispatch</Text>}
            </Pressable>
            <Pressable style={styles.cancelButton} disabled={saving} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
          </>
        )}
      </View>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  promptMessageText: {
    ...typography.body,
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  errorText: {
    ...typography.body,
    fontSize: 14,
    color: colors.danger,
    textAlign: 'center',
    marginTop: -spacing.md,
    marginBottom: spacing.lg,
  },
  buttonStack: {
    width: '100%',
    gap: spacing.sm,
  },
  confirmButton: {
    backgroundColor: colors.primary,
    height: 46,
    borderRadius: radii.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  cancelButton: {
    backgroundColor: colors.surfaceSubtle,
    height: 46,
    borderRadius: radii.pill,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  cancelBtnText: {
    color: colors.text,
    fontWeight: '700',
  },
});
