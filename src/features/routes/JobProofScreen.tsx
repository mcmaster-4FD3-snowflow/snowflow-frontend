import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/ui/Banner';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { ApiError, apiPatchFormData } from '@/lib/api';
import { colors, radii, spacing } from '@/theme';

import { JobScreenLayout } from './components/JobScreenLayout';
import { createProofPhotoFormData, getProofPhotoMetadata } from './proofPhoto';

export default function JobProofScreen() {
  const { stopId } = useLocalSearchParams<{ stopId: string }>();
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const selectionRequest = useRef(0);
  const uploadPending = useRef(false);

  useFocusEffect(
    useCallback(() => {
      return () => {
        selectionRequest.current++;
        setPhoto(null);
        setError(null);
        setPicking(false);
      };
    }, [])
  );

  async function pickPhoto(source: 'camera' | 'library') {
    if (uploadPending.current || picking) return;
    const request = ++selectionRequest.current;
    setError(null);
    setPicking(true);
    try {
      if (source === 'camera' && Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (request !== selectionRequest.current) {
          return;
        }
        if (!permission.granted) {
          setError(
            'Camera access is required to take a photo. Allow it in your device settings, or choose a photo instead.'
          );
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.8,
        allowsMultipleSelection: false,
      };
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);
      if (request === selectionRequest.current && !result.canceled) {
        const selected = result.assets[0];
        getProofPhotoMetadata(selected, stopId);
        setPhoto(selected);
      }
    } catch (cause) {
      console.warn('Could not select cleanup photo:', cause);
      if (request === selectionRequest.current) {
        setError(cause instanceof Error ? cause.message : "Couldn't open the camera or photo library. Try again.");
      }
    } finally {
      if (request === selectionRequest.current) {
        setPicking(false);
      }
    }
  }

  async function completeStop() {
    if (!photo || picking || uploadPending.current) return;
    uploadPending.current = true;
    const request = selectionRequest.current;
    setError(null);
    setUploading(true);
    try {
      const body = await createProofPhotoFormData(photo, stopId, Platform.OS);
      await apiPatchFormData(`/driver/stops/${stopId}/done`, body);
      if (request === selectionRequest.current) router.dismissTo('/jobs');
    } catch (cause) {
      console.warn('PATCH /driver/stops/{stop_id}/done failed:', cause);
      if (request === selectionRequest.current) {
        setError(
          cause instanceof ApiError || (cause instanceof Error && !(cause instanceof TypeError))
            ? cause.message
            : "Couldn't upload proof. Check your connection and try again."
        );
      }
    } finally {
      uploadPending.current = false;
      setUploading(false);
    }
  }

  return (
    <JobScreenLayout proof>
      {() => (
        <>
          <View style={styles.divider} />
          {error ? <Banner tone="error" message={error} /> : null}
          <View style={styles.photoArea}>
            {photo ? (
              <>
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.preview}
                  contentFit="contain"
                  accessibilityLabel="Selected cleanup proof photo"
                />
                <Text style={styles.caption}>{photo.fileName || 'Cleanup photo'}</Text>
              </>
            ) : (
              <Pressable
                onPress={() => void pickPhoto('camera')}
                disabled={picking || uploading}
                accessibilityRole="button"
                accessibilityLabel="Take a cleanup photo"
                accessibilityState={{ disabled: picking || uploading, busy: picking }}
                style={({ pressed }) => [styles.camera, pressed && { opacity: 0.7 }]}
              >
                <MaterialCommunityIcons name="camera-outline" size={64} color={colors.primary} />
                <Text style={styles.cameraLabel}>Take photo</Text>
              </Pressable>
            )}
            <View style={styles.sources}>
              {photo ? (
                <Pressable
                  onPress={() => void pickPhoto('camera')}
                  disabled={picking || uploading}
                  accessibilityRole="button"
                  style={styles.sourceButton}
                >
                  <Text style={styles.sourceLabel}>Retake photo</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => void pickPhoto('library')}
                disabled={picking || uploading}
                accessibilityRole="button"
                style={styles.sourceButton}
              >
                <Text style={styles.sourceLabel}>
                  {picking ? 'Opening picker...' : photo ? 'Choose another photo' : 'Choose from library'}
                </Text>
              </Pressable>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.actions}>
            <View style={styles.action}>
              <PrimaryButton
                label="Upload and complete job"
                loading={uploading}
                disabled={!photo || picking}
                onPress={() => void completeStop()}
              />
            </View>
            <Pressable
              onPress={() => {
                if (!uploadPending.current) router.dismissTo({ pathname: '/jobs/[stopId]', params: { stopId } });
              }}
              disabled={uploading}
              accessibilityRole="button"
              style={({ pressed }) => [styles.cancel, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.cancelLabel}>Cancel</Text>
            </Pressable>
          </View>
        </>
      )}
    </JobScreenLayout>
  );
}

const styles = StyleSheet.create({
  divider: { height: 1, backgroundColor: colors.borderStrong },
  photoArea: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.xxl,
    minHeight: 300,
  },
  camera: {
    width: '100%',
    maxWidth: 240,
    aspectRatio: 1,
    borderRadius: radii.pill,
    borderWidth: 3,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  cameraLabel: { fontSize: 15, fontWeight: '700', color: colors.textMuted, textAlign: 'center' },
  preview: { width: '100%', height: 300, borderRadius: radii.lg, backgroundColor: colors.surfaceSubtle },
  caption: { fontSize: 14, color: colors.textMuted, lineHeight: 21 },
  sources: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md },
  sourceButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
  sourceLabel: { fontSize: 16, fontWeight: '700', color: colors.primary },
  actions: { flexDirection: 'row', gap: spacing.xxl },
  action: { flex: 1 },
  cancel: {
    flex: 1,
    minHeight: 56,
    backgroundColor: colors.border,
    borderWidth: 1,
    borderColor: colors.text,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelLabel: { fontSize: 17, fontWeight: '700', color: colors.text },
});
