import { BaseModal } from '@/components/ui/BaseModal';
import { ApiError, apiGet, apiPost } from '@/lib/api';
import { colors, radii, spacing } from '@/theme';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Customer, JobWithLocation, Location } from '@/types/database';

type AddJobModalProps = {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export function AddJobModal({ visible, onClose, onCreated }: AddJobModalProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [directoryError, setDirectoryError] = useState<string | null>(null);
  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>('existing');
  const [locationMode, setLocationMode] = useState<'existing' | 'new'>('existing');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const [customerMenuOpen, setCustomerMenuOpen] = useState(false);
  const [locationMenuOpen, setLocationMenuOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [siteName, setSiteName] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [unit, setUnit] = useState('');
  const [createdCustomerId, setCreatedCustomerId] = useState<string | null>(null);
  const [createdLocationId, setCreatedLocationId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void Promise.all([apiGet<Customer[]>('/manager/customers'), apiGet<Location[]>('/manager/locations')])
      .then(([nextCustomers, nextLocations]) => {
        if (!active) return;
        setCustomers(nextCustomers);
        setLocations(nextLocations);
        setCustomerMode((mode) => (nextCustomers.length === 0 ? 'new' : mode));
        setLocationMode((mode) => (nextLocations.length === 0 ? 'new' : mode));
      })
      .catch((cause: unknown) => {
        if (active) {
          setDirectoryError(cause instanceof ApiError ? cause.message : "Couldn't load customers and locations.");
        }
      })
      .finally(() => {
        if (active) setDirectoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible]);

  const selectedCustomer = customers.find((customer) => customer.id === selectedCustomerId);
  const availableLocations = locations.filter((location) => location.customer_id === selectedCustomerId);
  const selectedLocation = availableLocations.find((location) => location.id === selectedLocationId);

  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setSiteName('');
    setStreetAddress('');
    setPostalCode('');
    setUnit('');
    setCreatedCustomerId(null);
    setCreatedLocationId(null);
    setSelectedCustomerId(null);
    setSelectedLocationId(null);
    setCustomerMode('existing');
    setLocationMode('existing');
    setCustomerMenuOpen(false);
    setLocationMenuOpen(false);
    setError(null);
    setDirectoryError(null);
    setDirectoryLoading(true);

  };

  const close = () => {
    if (!saving) {
      setDirectoryError(null);
      setDirectoryLoading(true);
      onClose();
    }

  };

  const chooseCustomerMode = (mode: 'existing' | 'new') => {
    if (createdCustomerId || createdLocationId) return;
    setCustomerMode(mode);
    setSelectedCustomerId(null);
    setSelectedLocationId(null);
    setLocationMode(mode === 'new' ? 'new' : 'existing');
    setCustomerMenuOpen(false);
    setLocationMenuOpen(false);
  };

  const chooseLocationMode = (mode: 'existing' | 'new') => {
    if (createdLocationId) return;
    setLocationMode(mode);
    setSelectedLocationId(null);
    setLocationMenuOpen(false);
  };

  const handleAdd = async () => {
    const companyName = customerName.trim();
    const phone = customerPhone.trim();
    const address = [streetAddress.trim(), unit.trim() ? `Unit ${unit.trim()}` : '', postalCode.trim()]
      .filter(Boolean)
      .join(', ');
    setSaving(true);
    setError(null);
    try {
      let resolvedCustomerId = customerMode === 'new' ? createdCustomerId : selectedCustomerId;
      if (!resolvedCustomerId) {
        if (customerMode === 'existing') {
          setError('Select an existing customer or choose New customer.');
          return;
        }
        if (!companyName || !phone) {
          setError('Company name and customer phone are required.');
          return;
        }
        const customer = await apiPost<Customer>('/manager/customers', {
          company_name: companyName,
          phone,
        });
        resolvedCustomerId = customer.id;
        setCreatedCustomerId(resolvedCustomerId);
        setCustomers((current) => [...current.filter((item) => item.id !== customer.id), customer]);
        setCustomers((current) => [...current.filter((item) => item.id !== customer.id), customer]);
      }

      let resolvedLocationId = locationMode === 'new' ? createdLocationId : selectedLocationId;
      if (!resolvedLocationId) {
        if (locationMode === 'existing') {
          setError('Select a service location or choose New location.');
          return;
        }
        if (!siteName.trim() || !streetAddress.trim() || !postalCode.trim()) {
          setError('Location name, street address, and postal code are required.');
          return;
        }
        const location = await apiPost<Location>('/manager/locations', {
          customer_id: resolvedCustomerId,
          name: siteName.trim(),
          address,
        });
        resolvedLocationId = location.id;
        setCreatedLocationId(resolvedLocationId);
        setLocations((current) => [...current.filter((item) => item.id !== location.id), location]);
        setLocations((current) => [...current.filter((item) => item.id !== location.id), location]);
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
        {directoryLoading ? <ActivityIndicator color={colors.primary} style={styles.loading} /> : null}
        {directoryError ? <Text style={styles.error}>{directoryError} You can still create a new customer and location.</Text> : null}

        <View style={styles.field}>
          <Text style={styles.label}>Customer</Text>
          <View style={styles.modeRow}>
            <ModeButton
              label="Existing"
              selected={customerMode === 'existing'}
              disabled={saving || !!createdCustomerId || !!createdLocationId}
              onPress={() => chooseCustomerMode('existing')}
            />
            <ModeButton
              label="New"
              selected={customerMode === 'new'}
              disabled={saving || !!createdCustomerId || !!createdLocationId}
              onPress={() => chooseCustomerMode('new')}
            />
          </View>
          {customerMode === 'existing' ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: customerMenuOpen }}
                style={styles.select}
                disabled={saving || directoryLoading}
                onPress={() => setCustomerMenuOpen((open) => !open)}
              >
                <Text style={selectedCustomer ? styles.selectText : styles.placeholder}>
                  {selectedCustomer?.company_name ?? 'Select a customer'}
                </Text>
                <Text style={styles.chevron}>{customerMenuOpen ? '−' : '+'}</Text>
              </Pressable>
              {customerMenuOpen ? (
                <View style={styles.menu}>
                  {customers.length === 0 ? (
                    <Text style={styles.menuEmpty}>No customers found. Choose New.</Text>
                  ) : customers.map((customer) => (
                    <Pressable
                      key={customer.id}
                      style={styles.menuItem}
                      onPress={() => {
                        setSelectedCustomerId(customer.id);
                        setSelectedLocationId(null);
                        setCustomerMenuOpen(false);
                      }}
                    >
                      <Text style={styles.menuItemTitle}>{customer.company_name}</Text>
                      <Text style={styles.menuItemSubtitle}>{customer.phone}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </>
          ) : (
            <>
              <TextInput
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Company name"
                placeholderTextColor={colors.placeholder}
                editable={!saving && !createdCustomerId}
                autoCapitalize="words"
                style={styles.input}
              />
              <TextInput
                value={customerPhone}
                onChangeText={setCustomerPhone}
                placeholder="Customer phone"
                placeholderTextColor={colors.placeholder}
                editable={!saving && !createdCustomerId}
                keyboardType="phone-pad"
                autoComplete="tel"
                style={styles.input}
              />
            </>
          )}
        </View>

        {customerMode === 'existing' ? (
          <View style={styles.field}>
            <Text style={styles.label}>Service Location</Text>
            <View style={styles.modeRow}>
              <ModeButton
                label="Existing"
                selected={locationMode === 'existing'}
                disabled={saving || !selectedCustomerId || !!createdLocationId}
                onPress={() => chooseLocationMode('existing')}
              />
              <ModeButton
                label="New"
                selected={locationMode === 'new'}
                disabled={saving || !selectedCustomerId || !!createdLocationId}
                onPress={() => chooseLocationMode('new')}
              />
            </View>
            {locationMode === 'existing' ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: locationMenuOpen }}
                  style={styles.select}
                  disabled={saving || !selectedCustomerId || directoryLoading}
                  onPress={() => setLocationMenuOpen((open) => !open)}
                >
                  <Text style={selectedLocation ? styles.selectText : styles.placeholder} numberOfLines={1}>
                    {selectedLocation?.name ?? (selectedCustomerId ? 'Select a service location' : 'Select a customer first')}
                  </Text>
                  <Text style={styles.chevron}>{locationMenuOpen ? '−' : '+'}</Text>
                </Pressable>
                {locationMenuOpen ? (
                  <View style={styles.menu}>
                    {availableLocations.length === 0 ? (
                      <Text style={styles.menuEmpty}>No locations for this customer. Choose New.</Text>
                    ) : availableLocations.map((location) => (
                      <Pressable
                        key={location.id}
                        style={styles.menuItem}
                        onPress={() => {
                          setSelectedLocationId(location.id);
                          setLocationMenuOpen(false);
                        }}
                      >
                        <Text style={styles.menuItemTitle}>{location.name}</Text>
                        <Text style={styles.menuItemSubtitle}>{location.address}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </>
            ) : null}
            {locationMode === 'new' ? (
              <LocationFields
                siteName={siteName}
                streetAddress={streetAddress}
                postalCode={postalCode}
                unit={unit}
                onSiteNameChange={setSiteName}
                onStreetAddressChange={setStreetAddress}
                onPostalCodeChange={setPostalCode}
                onUnitChange={setUnit}
                editable={!saving && !createdLocationId}
              />
            ) : null}
          </View>
        ) : (
          <View style={styles.field}>
            <Text style={styles.label}>New Service Location</Text>
            <LocationFields
              siteName={siteName}
              streetAddress={streetAddress}
              postalCode={postalCode}
              unit={unit}
              onSiteNameChange={setSiteName}
              onStreetAddressChange={setStreetAddress}
              onPostalCodeChange={setPostalCode}
              onUnitChange={setUnit}
              editable={!saving && !createdLocationId}
            />
          </View>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.buttonStack}>
          <Pressable
            style={[styles.addButton, (saving || directoryLoading) && styles.disabledButton]}
            onPress={() => void handleAdd()}
            disabled={saving || directoryLoading}
          >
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
  loading: { marginVertical: spacing.md },
  modeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  modeButton: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  modeButtonSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeButtonDisabled: { opacity: 0.5 },
  modeButtonText: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
  modeButtonTextSelected: { color: colors.onPrimary },
  select: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
  },
  selectText: { flex: 1, fontSize: 16, color: colors.text },
  placeholder: { flex: 1, fontSize: 16, color: colors.placeholder },
  chevron: { marginLeft: spacing.md, fontSize: 18, fontWeight: '700', color: colors.textMuted },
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
  menuItemTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  menuItemSubtitle: { marginTop: 2, fontSize: 13, color: colors.textMuted },
  menuEmpty: { padding: spacing.lg, fontSize: 14, color: colors.textMuted },
  subField: { marginTop: spacing.sm },
  fieldHint: { marginBottom: spacing.xs, fontSize: 13, fontWeight: '600', color: colors.textMuted },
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

function ModeButton({
  label,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.modeButton, selected && styles.modeButtonSelected, disabled && styles.modeButtonDisabled]}
    >
      <Text style={[styles.modeButtonText, selected && styles.modeButtonTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function LocationFields({
  siteName,
  streetAddress,
  postalCode,
  unit,
  onSiteNameChange,
  onStreetAddressChange,
  onPostalCodeChange,
  onUnitChange,
  editable,
}: {
  siteName: string;
  streetAddress: string;
  postalCode: string;
  unit: string;
  onSiteNameChange: (value: string) => void;
  onStreetAddressChange: (value: string) => void;
  onPostalCodeChange: (value: string) => void;
  onUnitChange: (value: string) => void;
  editable: boolean;
}) {
  return (
    <>
      <View style={styles.subField}>
        <Text style={styles.fieldHint}>Location name</Text>
        <TextInput
          value={siteName}
          onChangeText={onSiteNameChange}
          placeholder="Main entrance, north lot..."
          placeholderTextColor={colors.placeholder}
          editable={editable}
          autoCapitalize="words"
          style={styles.input}
        />
      </View>
      <View style={styles.subField}>
        <Text style={styles.fieldHint}>Street address</Text>
        <TextInput
          value={streetAddress}
          onChangeText={onStreetAddressChange}
          placeholder="Street, city, province"
          placeholderTextColor={colors.placeholder}
          editable={editable}
          autoCapitalize="words"
          autoComplete="street-address"
          style={styles.input}
        />
      </View>
      <View style={styles.subField}>
        <Text style={styles.fieldHint}>Postal code</Text>
        <TextInput
          value={postalCode}
          onChangeText={onPostalCodeChange}
          placeholder="A1A 1A1"
          placeholderTextColor={colors.placeholder}
          editable={editable}
          autoCapitalize="characters"
          autoComplete="postal-code"
          style={styles.input}
        />
      </View>
      <View style={styles.subField}>
        <Text style={styles.fieldHint}>Unit (optional)</Text>
        <TextInput
          value={unit}
          onChangeText={onUnitChange}
          placeholder="Unit number"
          placeholderTextColor={colors.placeholder}
          editable={editable}
          style={styles.input}
        />
      </View>
    </>
  );
}
