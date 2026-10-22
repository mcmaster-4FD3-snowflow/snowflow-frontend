import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing, typography } from '@/theme';

type PhotoViewerProps = {
  url: string | null;
  onClose: () => void;
};

export function PhotoViewer({ url, onClose }: PhotoViewerProps) {
  return (
    <Modal visible={url !== null} transparent animationType="fade" onRequestClose={onClose}>
      {/* Keyed so loading/error state resets for each photo. */}
      {url ? <PhotoViewerContent key={url} url={url} onClose={onClose} /> : null}
    </Modal>
  );
}

function PhotoViewerContent({ url, onClose }: { url: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close image" />

      <Image
        source={{ uri: url }}
        style={styles.image}
        contentFit="contain"
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        accessibilityLabel="Proof of completion photo"
      />

      {status === 'loading' ? <ActivityIndicator style={styles.overlay} color={colors.onPrimary} size="large" /> : null}
      {status === 'error' ? (
        <Text style={[styles.overlay, styles.error]}>This image couldn&apos;t be loaded.</Text>
      ) : null}

      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close"
        hitSlop={12}
        style={[styles.close, { top: insets.top + spacing.lg }]}
      >
        <Feather name="x" size={24} color={colors.onPrimary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.92)',
  },
  image: {
    width: '100%',
    height: '80%',
  },
  overlay: {
    position: 'absolute',
  },
  error: {
    ...typography.body,
    color: colors.onPrimary,
  },
  close: {
    position: 'absolute',
    right: spacing.lg,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
});
