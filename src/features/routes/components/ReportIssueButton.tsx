import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ApiError, apiPost } from '@/lib/api';
import { colors, radii, sizes, spacing } from '@/theme';

type ReportIssueResponse = {
  status: string;
  message: string;
};

export function ReportIssueButton({ jobId }: { jobId: string }) {
  const [visible, setVisible] = useState(false);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const submissionPending = useRef(false);

  async function submit() {
    if (submissionPending.current || !reason.trim() || !details.trim()) return;
    submissionPending.current = true;
    setError(null);
    setSubmitting(true);
    try {
      const response = await apiPost<ReportIssueResponse>('/driver/report-issue', {
        job_id: jobId,
        reason: reason.trim(),
        additional_details: details.trim(),
      });
      if (response.status !== 'SUCCESS') {
        setError(response.message || "Couldn't submit the report. Please try again.");
        return;
      }
      setSuccess(response.message || 'Issue successfully reported');
      setReason('');
      setDetails('');
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : "Couldn't submit the report. Check your connection and try again."
      );
    } finally {
      submissionPending.current = false;
      setSubmitting(false);
    }
  }

  function close() {
    if (submissionPending.current) return;
    setVisible(false);
    setError(null);
    setSuccess(null);
  }

  return (
    <>
      <Pressable
        onPress={() => setVisible(true)}
        accessibilityRole="button"
        accessibilityLabel="Report an issue"
        style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.label}>Report An Issue</Text>
        <MaterialCommunityIcons name="alert-circle" size={28} color={colors.primary} />
      </Pressable>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.backdrop}>
          <View style={styles.card} accessibilityViewIsModal>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              <Text style={styles.title} accessibilityRole="header">
                {success ? 'Issue reported' : 'Report an issue'}
              </Text>
              {success ? (
                <>
                  <Text accessibilityLiveRegion="polite" style={styles.message}>
                    {success}
                  </Text>
                  <PrimaryButton label="Done" onPress={close} />
                </>
              ) : (
                <>
                  <TextInput
                    value={reason}
                    onChangeText={setReason}
                    accessibilityLabel="Reason"
                    placeholder="Reason"
                    placeholderTextColor={colors.placeholder}
                    style={styles.input}
                    editable={!submitting}
                  />
                  <TextInput
                    value={details}
                    onChangeText={setDetails}
                    accessibilityLabel="Additional details"
                    placeholder="Additional details"
                    placeholderTextColor={colors.placeholder}
                    style={[styles.input, styles.details]}
                    multiline
                    textAlignVertical="top"
                    editable={!submitting}
                  />
                  {error ? (
                    <Text accessibilityRole="alert" style={styles.error}>
                      {error}
                    </Text>
                  ) : null}
                  <PrimaryButton
                    label="Submit report"
                    onPress={() => void submit()}
                    loading={submitting}
                    disabled={!reason.trim() || !details.trim()}
                  />
                  <Pressable onPress={close} disabled={submitting} style={styles.cancel}>
                    <Text style={styles.cancelLabel}>Cancel</Text>
                  </Pressable>
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 56,
  },
  label: { fontSize: 20, fontWeight: '800', color: colors.text },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  card: {
    width: '100%',
    maxWidth: sizes.formMaxWidth,
    maxHeight: '100%',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  content: {
    padding: spacing.xxl,
    gap: spacing.xl,
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.text,
  },
  details: { minHeight: 112, paddingTop: spacing.md },
  message: { fontSize: 16, color: colors.text },
  error: { fontSize: 14, color: colors.danger },
  cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  cancelLabel: { fontSize: 16, fontWeight: '700', color: colors.textMuted },
});
