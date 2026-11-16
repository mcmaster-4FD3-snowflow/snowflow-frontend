import { BaseModal } from '@/components/ui/BaseModal';
import { ApiError, apiPatch } from '@/lib/api';
import { colors, radii, spacing } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

type UpdateDriverResponse = {
  driver_id: string;
  message: string;
  status: string;
};

type EditDriverModalProps = {
  visible: boolean;
  driverId: string;
  driverName: string;
  phoneNumber: string;
  truckIdentifier: string;
  plowOptions: readonly string[];
  onClose: () => void;
  onUpdated: () => void;
};

export function EditDriverModal({
  visible,
  driverId,
  driverName,
  phoneNumber,
  truckIdentifier,
  plowOptions,
  onClose,
  onUpdated,
}: EditDriverModalProps) {
  const [phone, setPhone] = useState(phoneNumber);
  const [plowNumber, setPlowNumber] = useState<string | null>(null);
  const [plowOpen, setPlowOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  const trimmedPhone = phone.trim();
  const phoneChanged = trimmedPhone.length > 0 && trimmedPhone !== phoneNumber.trim();
  const plowChanged = plowNumber !== null && plowNumber !== truckIdentifier;
  const canUpdate = phoneChanged || plowChanged;

  function resetForm() {
    setPhone(phoneNumber);
    setPlowNumber(null);
    setPlowOpen(false);
    setError(null);
  }

  function close() {
    if (pending.current) {
      return;
    }
    resetForm();
    onClose();
  }

  function selectPlow(option: string) {
    setPlowNumber(option);
    setPlowOpen(false);
  }

  async function confirm() {
    if (pending.current || !canUpdate) {
      return;
    }
    const body: { phone_number?: string; truck_identifier?: string } = {};
    if (phoneChanged) {
      body.phone_number = trimmedPhone;
    }
    if (plowChanged && plowNumber) {
      body.truck_identifier = plowNumber;
    }
    pending.current = true;
    setError(null);
    setSubmitting(true);
    try {
      const response = await apiPatch<UpdateDriverResponse>(`/manager/update-driver/${driverId}`, body);
      if (response.status !== 'SUCCESS') {
        setError(response.message || "Couldn't update this driver.");
        return;
      }
      resetForm();
      onUpdated();
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : "Couldn't update this driver. Check your connection and try again."
      );
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return (
    <BaseModal visible={visible} title={`Edit Driver Detail - ${driverName}`} onClose={close}>
      <View style={styles.field}>
        <Text style={styles.label}>Phone</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          placeholder="555-555-5555"
          placeholderTextColor={colors.placeholder}
          keyboardType="phone-pad"
          autoComplete="tel"
          editable={!submitting}
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Plow #</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: plowOpen, disabled: submitting }}
          disabled={submitting}
          style={styles.select}
          onPress={() => setPlowOpen((open) => !open)}
        >
          <Text style={plowNumber ? styles.selectValue : styles.placeholder}>
            {plowNumber ?? 'Assign a number to vehicle'}
          </Text>
          <View style={styles.chevron}>
            <Feather name={plowOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textMuted} />
          </View>
        </Pressable>
        {plowOpen ? (
          <View style={styles.menu}>
            {plowOptions.length === 0 ? (
              <Text style={styles.menuEmpty}>No vehicles to assign</Text>
            ) : (
              plowOptions.map((option) => (
                <Pressable key={option} style={styles.menuItem} onPress={() => selectPlow(option)}>
                  <Text style={styles.menuItemText}>{option}</Text>
                </Pressable>
              ))
            )}
          </View>
        ) : null}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <View style={styles.buttonStack}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canUpdate || submitting }}
          disabled={!canUpdate || submitting}
          style={({ pressed }) => [
            styles.confirmButton,
            !canUpdate && styles.confirmButtonDisabled,
            pressed && canUpdate && styles.pressed,
          ]}
          onPress={() => {
            void confirm();
          }}
        >
          <Text style={styles.confirmButtonText}>{submitting ? 'Updating...' : 'Update Driver'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: submitting }}
          disabled={submitting}
          style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
          onPress={close}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </Pressable>
      </View>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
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
  select: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
  },
  selectValue: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },
  placeholder: {
    flex: 1,
    fontSize: 16,
    color: colors.placeholder,
  },
  chevron: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menu: {
    marginTop: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  menuItem: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  menuItemText: {
    fontSize: 16,
    color: colors.text,
  },
  menuEmpty: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
    color: colors.textMuted,
  },
  errorText: {
    color: colors.danger,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  buttonStack: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  confirmButton: {
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: radii.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: colors.primaryDisabled,
  },
  confirmButtonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  cancelButton: {
    backgroundColor: colors.surfaceSubtle,
    height: 48,
    borderRadius: radii.pill,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  cancelButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
});
