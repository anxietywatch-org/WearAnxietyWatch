import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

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
      <ActivityIndicator color="#9FE0C8" size="large" />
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
        <Pressable
          accessibilityLabel={retryLabel}
          accessibilityRole="button"
          onPress={onRetry}
          style={({ pressed }) => [
            styles.retryButton,
            pressed && styles.retryButtonPressed,
          ]}
        >
          <Text style={styles.retryButtonText}>{retryLabel}</Text>
        </Pressable>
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
    backgroundColor: '#12211E',
    borderColor: '#25453D',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 24,
  },
  message: {
    color: '#AEBDB8',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
    textAlign: 'center',
  },
  errorTitle: {
    color: '#FF9D9D',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyTitle: {
    color: '#E8F7F2',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#9FE0C8',
    borderRadius: 14,
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  retryButtonPressed: {
    opacity: 0.7,
  },
  retryButtonText: {
    color: '#0D1715',
    fontSize: 15,
    fontWeight: '700',
  },
});
