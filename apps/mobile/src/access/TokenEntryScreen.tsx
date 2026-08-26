import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppCard, PrimaryButton } from '../ui/components';
import { colors, radius, spacing } from '../ui/tokens';
import type { TokenAccessResult, TokenAccessSource } from './tokenAccessSource';
import { useTokenAccess } from './useTokenAccess';

interface TokenEntryScreenProps {
  onSuccess: (result: TokenAccessResult) => void;
  source?: TokenAccessSource;
}

export function TokenEntryScreen({ onSuccess, source }: TokenEntryScreenProps) {
  const [code, setCode] = useState('');
  const { isTokenShapeValid, reset, state, validate } = useTokenAccess(source);

  useEffect(() => {
    if (state.status !== 'success') return undefined;
    const timer = setTimeout(() => onSuccess(state.result), 350);
    return () => clearTimeout(timer);
  }, [onSuccess, state]);

  async function handleContinue() {
    await validate(code);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardAvoidingView}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>A</Text>
        </View>
        <Text style={styles.brand}>AnxietyWatch</Text>
        <Text style={styles.eyebrow}>CUIDADO CONECTADO</Text>
        <Text style={styles.title}>Bienvenido a tu espacio de calma.</Text>
        <Text style={styles.description}>
          Introduce el token que te compartieron para abrir la experiencia de paciente o cuidador.
        </Text>

        <AppCard style={styles.card}>
          <Text style={styles.label}>Token de vinculación</Text>
          <TextInput
            autoCapitalize="characters"
            autoCorrect={false}
              editable={state.status !== 'loading' && state.status !== 'success'}
              onChangeText={value => {
                setCode(value.trim().toUpperCase());
                if (state.status !== 'idle') reset();
              }}
            onSubmitEditing={() => void handleContinue()}
            placeholder="AW-XXXX-XXXX-XXXX"
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            style={styles.input}
            value={code}
          />
            {state.status === 'invalid' ? <Text style={styles.error}>{state.message}</Text> : null}
          {state.status === 'success' ? (
            <Text style={styles.success}>Token reconocido. Preparando tu experiencia…</Text>
          ) : null}
          <PrimaryButton
            accessibilityLabel="Continuar"
              disabled={!isTokenShapeValid(code) || state.status === 'success'}
             loading={state.status === 'loading'}
            onPress={() => void handleContinue()}
            style={styles.button}
          >
            Continuar
          </PrimaryButton>
        </AppCard>

        <Text style={styles.formatHelp}>Formato: AW-XXXX-XXXX-XXXX</Text>
        <Text style={styles.helper}>Tu token es una llave visual de acceso. No compartas este código.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: {
    backgroundColor: colors.background,
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing['2xl'],
  },
  keyboardAvoidingView: { flex: 1 },
  brandMark: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.xl,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  brandMarkText: { color: colors.primary, fontSize: 28, fontWeight: '800' },
  brand: { color: colors.primaryDark, fontSize: 20, fontWeight: '700', marginTop: spacing.md },
  eyebrow: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: spacing['3xl'],
  },
  title: { color: colors.textPrimary, fontSize: 34, fontWeight: '700', lineHeight: 41, marginTop: spacing.sm },
  description: { color: colors.textSecondary, fontSize: 16, lineHeight: 24, marginTop: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius['2xl'],
    borderWidth: 1,
    marginTop: spacing['2xl'],
    padding: spacing.xl,
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.06,
    shadowRadius: 18,
  },
  label: { color: colors.primaryDark, fontSize: 13, fontWeight: '700' },
  input: {
    borderColor: colors.inputBorder,
    borderRadius: radius.lg,
    borderWidth: 1,
    color: colors.textPrimary,
    fontSize: 16,
    letterSpacing: 1,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  error: { color: colors.danger, fontSize: 13, lineHeight: 19, marginTop: spacing.sm },
  success: { color: colors.success, fontSize: 13, lineHeight: 19, marginTop: spacing.sm },
  formatHelp: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: spacing.lg },
  button: {
    marginTop: spacing.lg,
  },
  helper: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: spacing.lg },
});
