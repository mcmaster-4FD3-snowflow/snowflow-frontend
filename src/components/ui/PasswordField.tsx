import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { colors, sizes } from '@/theme';

import { TextField, type TextFieldProps } from './TextField';

type PasswordFieldProps = Omit<TextFieldProps, 'icon' | 'trailing' | 'secureTextEntry'>;

export function PasswordField(props: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      icon="lock"
      autoCapitalize="none"
      autoCorrect={false}
      secureTextEntry={!isVisible}
      {...props}
      trailing={
        <Pressable
          onPress={() => setIsVisible((visible) => !visible)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={isVisible ? 'Hide password' : 'Show password'}
        >
          <Feather name={isVisible ? 'eye' : 'eye-off'} size={sizes.icon} color={colors.icon} />
        </Pressable>
      }
    />
  );
}
