import { BaseModal } from '@/components/ui/BaseModal';
import { ApiError, apiDelete } from '@/lib/api';
import { colors, radii, spacing, typography } from '@/theme';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type UpdateDriverResponse = {
  driver_id: string;
  message: string;
  status: string;
};

type DeleteDriverModalProps = {
  visible: boolean;
  driverId: string;
  driverName: string;
  onClose: () => void;
  onRemoved: () => void;
};

export function DeleteDriverModal({ visible, driverId, driverName, onClose, onRemoved }: DeleteDriverModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  function close() {
    if (pending.current) {
      return;
    }
    setError(null);
    onClose();
  }

  async function confirm() {
    if (pending.current) {
      return;
    }
    pending.current = true;
    setError(null);
    setSubmitting(true);
    try {
      const response = await apiDelete<UpdateDriverResponse>(`/manager/delete-driver/${driverId}`);
      if (response.status !== 'SUCCESS') {
        setError(response.message || "Couldn't remove this driver.");
        return;
      }
      setError(null);
      onRemoved();
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : "Couldn't remove this driver. Check your connection and try again."
      );
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return (
    <BaseModal visible={visible} title={`Delete Driver - ${driverName}`} onClose={close}>
      <Text style={styles.promptMessageText}>Are you sure you want to remove driver [{driverName}]?</Text>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <View style={styles.buttonStack}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: submitting }}
          disabled={submitting}
          style={({ pressed }) => [styles.confirmButton, pressed && styles.pressed]}
          onPress={() => {
            void confirm();
          }}
        >
          <Text style={styles.confirmBtnText}>{submitting ? 'Removing...' : 'Remove'}</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: submitting }}
          disabled={submitting}
          style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
          onPress={close}
        >
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </Pressable>
      </View>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  promptMessageText: {
    ...typography.body,
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  errorText: {
    ...typography.body,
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
    backgroundColor: colors.danger,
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
  pressed: {
    opacity: 0.7,
  },
});
