import { BaseModal } from '@/components/ui/BaseModal';
import { colors, radii, spacing } from '@/theme';
import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

export type NewJob = {
  customerName: string;
  customerPhone: string;
  streetAddress: string;
  postalCode: string;
  unit: string;
  driverName: string | null;
};

type AddJobModalProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit?: (job: NewJob) => void;
  driverOptions?: readonly string[];

};

export function AddJobModal({ visible, onClose, onSubmit, driverOptions = [] }: AddJobModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [unit, setUnit] = useState('');
  const [driverName, setDriverName] = useState<string | null>(null);
  const [driverOpen, setDriverOpen] = useState(false);

  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setStreetAddress('');
    setPostalCode('');
    setUnit('');
    setDriverName(null);
    setDriverOpen(false);

  };

  const close = () => {
    resetForm();
    onClose();

  };

  const handleAdd = () => {
    const job: NewJob = {
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      streetAddress: streetAddress.trim(),
      postalCode: postalCode.trim(),
      unit: unit.trim(),
      driverName,
    };
    if (!job.customerName || !job.customerPhone || !job.streetAddress || !job.postalCode) {
      return;
    }
    onSubmit?.(job);
    close();

  };

  const handleSelectDriver = (option: string) => {
    setDriverName(option);
    setDriverOpen(false);

  };

  return (
    <BaseModal visible={visible} title="Add New Job" onClose={close}>
      <ScrollView style={styles.formScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.field}>
          <Text style={styles.label}>Customer Name</Text>
          <TextInput
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="Individual or business name"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            autoComplete="name"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Customer Phone</Text>
          <TextInput
            value={customerPhone}
            onChangeText={setCustomerPhone}
            placeholder="555-555-5555"
            placeholderTextColor={colors.placeholder}
            keyboardType="phone-pad"
            autoComplete="tel"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Street Address</Text>
          <TextInput
            value={streetAddress}
            onChangeText={setStreetAddress}
            placeholder="Customer street name"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            autoComplete="street-address"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Postal Code</Text>
          <TextInput
            value={postalCode}
            onChangeText={setPostalCode}
            placeholder="A1A 1A1"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="characters"
            autoComplete="postal-code"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Unit</Text>
          <TextInput
            value={unit}
            onChangeText={setUnit}
            placeholder="Unit number"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Assign Driver (optional)</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: driverOpen }}
            style={styles.select}
            onPress={() => setDriverOpen((open) => !open)}
          >
            <Text style={driverName ? styles.selectValue : styles.placeholder}>{driverName ?? 'Select a driver'}</Text>
            <View style={styles.chevron}>
              <Feather name={driverOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textMuted} />
            </View>
          </Pressable>
          {driverOpen ? (
            <View style={styles.menu}>
              {driverOptions.length === 0 ? (
                <Text style={styles.menuEmpty}>No drivers to assign</Text>
              ) : (
                driverOptions.map((option) => (
                  <Pressable key={option} style={styles.menuItem} onPress={() => handleSelectDriver(option)}>
                    <Text style={styles.menuItemText}>{option}</Text>
                  </Pressable>
                ))
              )}
            </View>
          ) : null}
        </View>

        <View style={styles.buttonStack}>
          <Pressable style={styles.addButton} onPress={handleAdd}>
            <Text style={styles.addButtonText}>Add Job</Text>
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
    backgroundColor: '#EEEAFE',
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
    backgroundColor: '#EAEAEF',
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
