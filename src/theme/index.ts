import { DynamicColorIOS, Platform, PlatformColor, type ColorValue, type TextStyle, type ViewStyle } from 'react-native';

export const colorPalettes = {
  light: {
    background: '#F7F8FA',
    surface: '#FFFFFF',
    surfaceMuted: '#F9FAFB',
    surfaceSubtle: '#F3F4F6',
    primary: '#6246F5',
    primaryPressed: '#5134E8',
    primaryDisabled: '#BDB2FA',
    onPrimary: '#FFFFFF',
    accent: '#2563EB',
    accentPressed: '#1D4ED8',
    text: '#111827',
    textSecondary: '#374151',
    textMuted: '#6B7280',
    placeholder: '#9CA3AF',
    icon: '#9CA3AF',
    label: '#1F2937',
    border: '#E5E7EB',
    borderStrong: '#D1D5DB',
    danger: '#DC2626',
    dangerSurface: '#FEF2F2',
    dangerBorder: '#FECACA',
    success: '#047857',
    successSurface: '#ECFDF5',
    successBorder: '#A7F3D0',
    successDot: '#10B981',
    brandNavy: '#152B5E',
  },
  dark: {
    background: '#101116',
    surface: '#191A21',
    surfaceMuted: '#20212A',
    surfaceSubtle: '#272833',
    primary: '#8E80FF',
    primaryPressed: '#A99EFF',
    primaryDisabled: '#514A7A',
    onPrimary: '#FFFFFF',
    accent: '#8AB4F8',
    accentPressed: '#A8C7FA',
    text: '#F3F4F6',
    textSecondary: '#D1D5DB',
    textMuted: '#A1A1AA',
    placeholder: '#9CA3AF',
    icon: '#A1A1AA',
    label: '#E5E7EB',
    border: '#383943',
    borderStrong: '#4B4D58',
    danger: '#F87171',
    dangerSurface: '#3A1D22',
    dangerBorder: '#7F343B',
    success: '#34D399',
    successSurface: '#14332A',
    successBorder: '#22634F',
    successDot: '#34D399',
    brandNavy: '#AFC5FF',
  },
} as const;

type ColorToken = keyof typeof colorPalettes.light;
type ThemeColorValue = Exclude<ColorValue, null | number>;

const androidSystemColors: Partial<Record<ColorToken, string>> = {
  background: '?attr/colorBackground',
  surface: '?attr/colorBackground',
  surfaceMuted: '?attr/colorBackground',
  surfaceSubtle: '?attr/colorBackground',
  text: '?attr/textColorPrimary',
  textSecondary: '?attr/textColorSecondary',
  textMuted: '?attr/textColorSecondary',
  placeholder: '?attr/textColorHint',
  icon: '?attr/textColorSecondary',
  label: '?attr/textColorPrimary',
  border: '?attr/colorControlHighlight',
  borderStrong: '?attr/colorControlHighlight',
};

function colorValue(token: ColorToken): ThemeColorValue {
  const light = colorPalettes.light[token];
  const dark = colorPalettes.dark[token];
  if (Platform.OS === 'ios') {
    return DynamicColorIOS({ light, dark }) as ThemeColorValue;
  }
  if (Platform.OS === 'android') {
    const systemColor = androidSystemColors[token];
    return systemColor ? PlatformColor(systemColor) : light;
  }
  const cssToken = token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  return `var(--snowflow-${cssToken})`;
}

export const colors = Object.fromEntries(
  (Object.keys(colorPalettes.light) as ColorToken[]).map((token) => [token, colorValue(token)])
) as { [Token in ColorToken]: ThemeColorValue };

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;

export const sizes = {
  /** Shared height for inputs and primary buttons so the form reads as one rhythm. */
  control: 56,
  icon: 22,
  logoMark: 112,
  /** Caps form width so the web build does not stretch edge to edge. */
  formMaxWidth: 420,
  contentMaxWidth: 720,
} as const;

export const typography = {
  title: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.text,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: colors.textMuted,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.label,
  },
  input: {
    fontSize: 16,
    fontWeight: '400',
    color: colors.text,
  },
  button: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.onPrimary,
  },
  body: {
    fontSize: 15,
    fontWeight: '400',
    color: colors.textSecondary,
  },
  link: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accent,
  },
  caption: {
    fontSize: 13,
    fontWeight: '400',
    color: colors.textMuted,
  },
} satisfies Record<string, TextStyle>;

export const shadows = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#0F172A',
      shadowOpacity: 0.08,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
    },
    android: { elevation: 3 },
    default: { boxShadow: '0 6px 16px rgba(15, 23, 42, 0.08)' },
  })!,
  button: Platform.select<ViewStyle>({
    ios: {
      shadowColor: colors.primary,
      shadowOpacity: 0.25,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
    },
    android: { elevation: 4 },
    default: { boxShadow: '0 6px 12px rgba(98, 70, 245, 0.25)' },
  })!,
} as const;

export const theme = {
  colors,
  spacing,
  radii,
  sizes,
  typography,
  shadows,
} as const;
