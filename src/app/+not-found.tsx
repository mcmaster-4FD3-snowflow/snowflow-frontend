import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme';

export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Page not found</Text>
      <Text style={styles.body}>The screen you were looking for doesn&apos;t exist.</Text>
      <Link href="/" asChild>
        <Pressable hitSlop={8} accessibilityRole="link">
          <Text style={styles.link}>Go to the home screen</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xxl,
    backgroundColor: colors.background,
  },
  title: typography.title,
  body: {
    ...typography.body,
    textAlign: 'center',
  },
  link: typography.link,
});
