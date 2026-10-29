import { BaseModal } from '@/components/ui/BaseModal';
import { ApiError, apiPost } from '@/lib/api';
import { colors, radii, spacing } from '@/theme';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Customer, JobWithLocation, Location } from '@/types/database';

type AddJobModalProps = {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export function AddJobModal({ visible, onClose, onCreated }: AddJobModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [siteName, setSiteName] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [unit, setUnit] = useState('');
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [locationId, setLocationId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setSiteName('');
    setStreetAddress('');
    setPostalCode('');
    setUnit('');
    setCustomerId(null);
    setLocationId(null);
    setError(null);

  };

  const close = () => {
    if (!saving) onClose();

  };

  const handleAdd = async () => {
    const companyName = customerName.trim();
    const phone = customerPhone.trim();
    const address = [streetAddress.trim(), unit.trim() ? `Unit ${unit.trim()}` : '', postalCode.trim()]
      .filter(Boolean)
      .join(', ');
    if (!companyName || !phone || !siteName.trim() || !streetAddress.trim() || !postalCode.trim()) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      let resolvedCustomerId = customerId;
      if (!resolvedCustomerId) {
        const customer = await apiPost<Customer>('/manager/customers', {
          company_name: companyName,
          phone,
        });
        resolvedCustomerId = customer.id;
        setCustomerId(resolvedCustomerId);
      }

      let resolvedLocationId = locationId;
      if (!resolvedLocationId) {
        const location = await apiPost<Location>('/manager/locations', {
          customer_id: resolvedCustomerId,
          name: siteName.trim(),
          address,
        });
        resolvedLocationId = location.id;
        setLocationId(resolvedLocationId);
      }

      await apiPost<JobWithLocation[]>('/manager/jobs', {
        jobs: [{ location_id: resolvedLocationId }],
      });
      onCreated();
      resetForm();
      onClose();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Couldn't add this job. Check your connection and try again.");
    } finally {
      setSaving(false);
    }

  };

  return (
    <BaseModal visible={visible} title="Add New Job" onClose={close}>
      <ScrollView style={styles.formScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.field}>
          <Text style={styles.label}>Company Name</Text>
          <TextInput
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="Business or organization"
            placeholderTextColor={colors.placeholder}
            editable={!saving && !customerId}
            autoCapitalize="words"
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
            editable={!saving && !customerId}
            keyboardType="phone-pad"
            autoComplete="tel"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Service Location Name</Text>
          <TextInput
            value={siteName}
            onChangeText={setSiteName}
            placeholder="Main entrance, north lot..."
            placeholderTextColor={colors.placeholder}
            editable={!saving && !locationId}
            autoCapitalize="words"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Street Address</Text>
          <TextInput
            value={streetAddress}
            onChangeText={setStreetAddress}
            placeholder="Street, city, province"
            placeholderTextColor={colors.placeholder}
            editable={!saving && !locationId}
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
            editable={!saving && !locationId}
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
            editable={!saving && !locationId}
            style={styles.input}
          />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.buttonStack}>
          <Pressable style={[styles.addButton, saving && styles.disabledButton]} onPress={() => void handleAdd()} disabled={saving}>
            <Text style={styles.addButtonText}>{saving ? 'Adding...' : 'Add Job'}</Text>
          </Pressable>
          <Pressable style={styles.cancelButton} onPress={close} disabled={saving}>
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
  error: { marginBottom: spacing.md, color: colors.danger, fontSize: 14, lineHeight: 20 },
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
  disabledButton: { opacity: 0.6 },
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
