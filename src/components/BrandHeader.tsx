import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { sizes, spacing, typography } from '@/theme';

const logo = require<number>('../../assets/images/logo-mark.png');

type BrandHeaderProps = {
  subtitle: string;
};

export function BrandHeader({ subtitle }: BrandHeaderProps) {
  return (
    <View style={styles.container}>
      <Image source={logo} style={styles.logo} contentFit="contain" />
      <Text style={styles.title}>SnowFlow</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  logo: {
    width: sizes.logoMark,
    height: sizes.logoMark,
  },
  title: {
    ...typography.title,
    marginTop: spacing.xxl,
  },
  subtitle: {
    ...typography.subtitle,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
});
