import { BaseModal } from '@/components/ui/BaseModal';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, radii, spacing, typography } from '@/theme';
import {
    Pressable,
    StyleSheet,
    Text,
    View
} from 'react-native';

type ManagerLogoutModalProps = {
  visible: boolean;
  onClose: () => void;
};

export function ManagerLogoutModal({ visible, onClose }: ManagerLogoutModalProps) {
  const { signOut } = useAuth();

  const handleLogoutConfirm = async () => {
    onClose();
    await signOut();
  };

return (
    <BaseModal visible={visible} title="Logout" onClose={onClose} contentHeight={280}>
      <Text style={styles.promptMessageText}>
        Are you sure you want to log out?
      </Text>

      <View style={styles.buttonStack}>
        <Pressable style={styles.confirmButton} onPress={handleLogoutConfirm}>
          <Text style={styles.confirmBtnText}>Log Out</Text>
        </Pressable>

        <Pressable style={styles.cancelButton} onPress={onClose}>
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
  buttonStack: {
    width: '100%',
    gap: spacing.sm,
  },
  confirmButton: {
    backgroundColor: '#6C5CE7',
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
    backgroundColor: '#EAEAEF',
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
