import { colors, typography } from '@/theme';
import { StyleSheet, Text, View } from 'react-native';

export function DriverHistoryView() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>This is History page</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  text: {
    ...typography.title,
    fontSize: 20,
  },
});