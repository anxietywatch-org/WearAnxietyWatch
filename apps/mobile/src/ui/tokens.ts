import type { TextStyle, ViewStyle } from 'react-native';

export const colors = {
  primary: '#6F8F83',
  primaryDark: '#4F6E63',
  background: '#F6F8F7',
  surface: '#FFFFFF',
  border: '#E3E8E5',
  textPrimary: '#1F2A27',
  textSecondary: '#6E7C76',
  success: '#7BAE8A',
  warning: '#E8C979',
  danger: '#D97A7A',
  primarySoft: '#DDE9E4',
  skeleton: '#E7EFEC',
  inputBorder: '#C9D9D2',
  muted: '#84958E',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
} as const;

export const radius = {
  sm: 6,
  md: 12,
  lg: 14,
  xl: 18,
  '2xl': 22,
  pill: 999,
} as const;

export const typography: Record<string, TextStyle> = {
  eyebrow: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 34,
    fontWeight: '700',
  },
  body: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
  },
  label: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
};

export const elevation: Record<string, ViewStyle> = {
  card: {
    elevation: 2,
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { height: 4, width: 0 },
  },
};
