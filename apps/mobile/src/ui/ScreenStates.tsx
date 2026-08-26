import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { PrimaryButton } from './components';
import { colors, radius, spacing } from './tokens';

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'content'; data: T; refreshing?: boolean }
  | { status: 'empty' }
  | { status: 'error'; message: string };

interface StateContainerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

function StateContainer({ children, style, testID }: StateContainerProps) {
  return (
    <View style={[styles.container, style]} testID={testID}>
      {children}
    </View>
  );
}

interface LoadingStateProps {
  text?: string;
  style?: StyleProp<ViewStyle>;
}

export function LoadingState({ text = 'Cargando...', style }: LoadingStateProps) {
  return (
    <StateContainer style={style} testID="loading-state">
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={styles.message}>{text}</Text>
    </StateContainer>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function ErrorState({
  message,
  onRetry,
  retryLabel = 'Reintentar',
  style,
}: ErrorStateProps) {
  return (
    <StateContainer style={style} testID="error-state">
      <Text accessibilityRole="alert" style={styles.errorTitle}>
        No pudimos cargar esta información
      </Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <PrimaryButton accessibilityLabel={retryLabel} onPress={onRetry} style={styles.retryButton}>
          {retryLabel}
        </PrimaryButton>
      ) : null}
    </StateContainer>
  );
}

interface EmptyStateProps {
  title: string;
  message?: string;
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({ title, message, style }: EmptyStateProps) {
  return (
    <StateContainer style={style} testID="empty-state">
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </StateContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  message: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  errorTitle: {
    color: colors.danger,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyTitle: {
    color: colors.primaryDark,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.lg,
  },
});
