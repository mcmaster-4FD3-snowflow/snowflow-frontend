import { Feather } from '@expo/vector-icons';
import { useState, type ReactNode, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { colors, radii, sizes, spacing, typography } from '@/theme';

export type TextFieldProps = TextInputProps & {
  icon: keyof typeof Feather.glyphMap;
  trailing?: ReactNode;
  hasError?: boolean;
  ref?: Ref<TextInputInstance>;
};

export function TextField({ icon, trailing, hasError = false, style, onFocus, onBlur, ...inputProps }: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);

  const handleFocus: NonNullable<TextInputProps['onFocus']> = (event) => {
    setIsFocused(true);
    onFocus?.(event);
  };

  const handleBlur: NonNullable<TextInputProps['onBlur']> = (event) => {
    setIsFocused(false);
    onBlur?.(event);
  };

  const borderColor = hasError ? colors.danger : isFocused ? colors.primary : colors.border;

  return (
    <View style={[styles.container, { borderColor }]}>
      <Feather
        name={icon}
        size={sizes.icon}
        color={hasError ? colors.danger : isFocused ? colors.primary : colors.icon}
      />
      <TextInput
        placeholderTextColor={colors.placeholder}
        style={[styles.input, style]}
        onFocus={handleFocus}
        onBlur={handleBlur}
        {...inputProps}
      />
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.control,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  input: {
    ...typography.input,
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  trailing: {
    justifyContent: 'center',
  },
});
