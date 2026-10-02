import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, typography } from '@/theme';

type BannerProps = {
  tone: 'error' | 'success';
  message: string;
};

const TONES = {
  error: {
    icon: 'alert-circle',
    color: colors.danger,
    backgroundColor: colors.dangerSurface,
    borderColor: colors.dangerBorder,
  },
  success: {
    icon: 'check-circle',
    color: colors.success,
    backgroundColor: colors.successSurface,
    borderColor: colors.successBorder,
  },
} as const;

export function Banner({ tone, message }: BannerProps) {
  const style = TONES[tone];

  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        {
          backgroundColor: style.backgroundColor,
          borderColor: style.borderColor,
        },
      ]}
    >
      <Feather name={style.icon} size={18} color={style.color} />
      <Text style={[styles.message, { color: style.color }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radii.md,
  },
  message: {
    ...typography.caption,
    flex: 1,
    fontWeight: '500',
  },
});
