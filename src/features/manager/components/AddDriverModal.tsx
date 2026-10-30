import { BaseModal } from '@/components/ui/BaseModal';
import { colors, radii, spacing } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

export type NewDriver = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  plowNumber: string | null;

};

type AddDriverModalProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit?: (driver: NewDriver) => void;
  plowOptions?: readonly string[];

};

export function AddDriverModal({ visible, onClose, onSubmit, plowOptions = [] }: AddDriverModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [plowNumber, setPlowNumber] = useState<string | null>(null);
  const [plowOpen, setPlowOpen] = useState(false);

  const resetForm = () => {
    setFirstName('');
    setLastName('');
    setPhone('');
    setEmail('');
    setPlowNumber(null);
    setPlowOpen(false);

  };

  const close = () => {
    resetForm();
    onClose();

  };

  const handleAdd = () => {
    const driver: NewDriver = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      plowNumber,
    };
    if (!driver.firstName || !driver.lastName || !driver.phone || !driver.email) {
      return;
    }
    onSubmit?.(driver);
    close();

  };

  const handleSelectPlow = (option: string) => {
    setPlowNumber(option);
    setPlowOpen(false);

  };

  return (
    <BaseModal visible={visible} title="Add New Driver" onClose={close}>
      <ScrollView style={styles.formScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.field}>
          <Text style={styles.label}>First Name</Text>
          <TextInput
            value={firstName}
            onChangeText={setFirstName}
            placeholder="First name"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            autoComplete="given-name"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Last Name</Text>
          <TextInput
            value={lastName}
            onChangeText={setLastName}
            placeholder="Last name"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            autoComplete="family-name"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Phone</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="555-555-5555"
            placeholderTextColor={colors.placeholder}
            keyboardType="phone-pad"
            autoComplete="tel"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="snowflow@example.com"
            placeholderTextColor={colors.placeholder}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Plow #</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: plowOpen }}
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
                  <Pressable key={option} style={styles.menuItem} onPress={() => handleSelectPlow(option)}>
                    <Text style={styles.menuItemText}>{option}</Text>
                  </Pressable>
                ))
              )}
            </View>
          ) : null}
        </View>

        <View style={styles.buttonStack}>
          <Pressable style={styles.addButton} onPress={handleAdd}>
            <Text style={styles.addButtonText}>Add Driver</Text>
          </Pressable>
          <Pressable style={styles.cancelButton} onPress={close}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        </View>
      </ScrollView>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  formScroll: {
    maxHeight: 560,
  },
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
  buttonStack: {
    gap: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  addButton: {
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: radii.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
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
});
