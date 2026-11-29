import { BaseModal } from '@/components/ui/BaseModal';
import { colors, radii, spacing, typography } from '@/theme';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export const SUPPORT_EMAIL = 'support@snowflow.com';
export const SUPPORT_PHONE = '(905) 555-0199';

type SupportModalProps = {
  visible: boolean;
  onClose: () => void;
};

export function SupportModal({ visible, onClose }: SupportModalProps) {
  return (
    <BaseModal visible={visible} title="Support" onClose={onClose}>
      <View style={styles.details}>
        <View style={styles.row}>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{SUPPORT_EMAIL}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Phone</Text>
          <Text style={styles.value}>{SUPPORT_PHONE}</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        style={styles.okButton}
        onPress={onClose}
      >
        <Text style={styles.okButtonText}>OK</Text>
      </Pressable>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  details: {
    width: '100%',
    gap: spacing.lg,
    marginBottom: spacing.xl,
  },
  row: {
    gap: spacing.xs,
  },
  label: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textMuted,
    textAlign: 'center',
  },
  value: {
    ...typography.body,
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  okButton: {
    backgroundColor: colors.primary,
    height: 46,
    borderRadius: radii.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  okButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
