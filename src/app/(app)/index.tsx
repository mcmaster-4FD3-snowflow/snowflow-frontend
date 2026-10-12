import { useAuth } from '@/features/auth/AuthProvider';
import { colors } from '@/theme';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

export default function AppHomeSwitchboard() {
  const { profile, isProfileLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isProfileLoading) return;

    //Force manager view for testing
    router.replace('/(manager)' as any);

    //Update these later when authentication roles are set for users
    //if (profile?.role === 'manager') {
      //router.replace('/(manager)' as any);
    //} else if (profile?.role === 'driver') {
      //router.replace('/(driver)' as any);
    //}
  }, [profile, isProfileLoading]);

  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );

}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
