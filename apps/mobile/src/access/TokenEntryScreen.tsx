import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  isTokenShapeValid,
  normalizeToken,
  tokenAccessMockSource,
  type TokenAccessResult,
  type TokenAccessSource,
} from './tokenAccess';

interface TokenEntryScreenProps {
  onSuccess: (result: TokenAccessResult) => void;
  source?: TokenAccessSource;
}

type EntryStatus = 'idle' | 'loading' | 'error' | 'success';

export function TokenEntryScreen({ onSuccess, source = tokenAccessMockSource }: TokenEntryScreenProps) {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<EntryStatus>('idle');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<TokenAccessResult | null>(null);

  useEffect(() => {
    if (status !== 'success' || !result) return undefined;
    const timer = setTimeout(() => onSuccess(result), 350);
    return () => clearTimeout(timer);
  }, [onSuccess, result, status]);

  async function handleContinue() {
    const normalized = normalizeToken(code);
    if (!normalized) {
      setStatus('error');
      setMessage('Escribe tu token de vinculación para continuar.');
      return;
    }
    if (!isTokenShapeValid(normalized)) {
      setStatus('error');
      setMessage('Usa el formato AW-XXXX-XXXX-XXXX.');
      return;
    }

    setStatus('loading');
    setMessage('');
    try {
      const access = await source.validateToken(normalized);
      setResult(access);
      setStatus('success');
    } catch (reason) {
      setStatus('error');
      setMessage(reason instanceof Error ? reason.message : 'No pudimos validar el token.');
    }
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

        <View style={styles.card}>
          <Text style={styles.label}>Token de vinculación</Text>
          <TextInput
            autoCapitalize="characters"
            autoCorrect={false}
            editable={status !== 'loading'}
            onChangeText={value => {
              setCode(value.toUpperCase());
              if (status !== 'idle') setStatus('idle');
            }}
            onSubmitEditing={() => void handleContinue()}
            placeholder="AW-XXXX-XXXX-XXXX"
            placeholderTextColor="#9AA9A3"
            returnKeyType="done"
            style={styles.input}
            value={code}
          />
          {status === 'error' ? <Text style={styles.error}>{message}</Text> : null}
          {status === 'success' ? (
            <Text style={styles.success}>Token reconocido. Preparando tu experiencia…</Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continuar"
            disabled={status === 'loading' || status === 'success'}
            onPress={() => void handleContinue()}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          >
            {status === 'loading' ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Continuar</Text>
            )}
          </Pressable>
        </View>

        <Text style={styles.helper}>
          Tu token es una llave visual de acceso. No compartas este código.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: {
    backgroundColor: '#F6F8F7',
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  keyboardAvoidingView: { flex: 1 },
  brandMark: {
    alignItems: 'center',
    backgroundColor: '#DDE9E4',
    borderRadius: 18,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  brandMarkText: { color: '#6F8F83', fontSize: 28, fontWeight: '800' },
  brand: { color: '#29443B', fontSize: 20, fontWeight: '700', marginTop: 14 },
  eyebrow: {
    color: '#6F8F83',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 42,
  },
  title: { color: '#1F332D', fontSize: 34, fontWeight: '700', lineHeight: 41, marginTop: 10 },
  description: { color: '#667A72', fontSize: 16, lineHeight: 24, marginTop: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E0E9E5',
    borderRadius: 22,
    borderWidth: 1,
    marginTop: 28,
    padding: 20,
    shadowColor: '#29443B',
    shadowOpacity: 0.06,
    shadowRadius: 18,
  },
  label: { color: '#38564B', fontSize: 13, fontWeight: '700' },
  input: {
    borderColor: '#C9D9D2',
    borderRadius: 14,
    borderWidth: 1,
    color: '#1F332D',
    fontSize: 16,
    letterSpacing: 1,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  error: { color: '#B04E4E', fontSize: 13, lineHeight: 19, marginTop: 10 },
  success: { color: '#4A7A67', fontSize: 13, lineHeight: 19, marginTop: 10 },
  button: {
    alignItems: 'center',
    backgroundColor: '#6F8F83',
    borderRadius: 14,
    marginTop: 18,
    minHeight: 52,
    justifyContent: 'center',
  },
  buttonPressed: { opacity: 0.78 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  helper: { color: '#84958E', fontSize: 12, lineHeight: 18, marginTop: 18 },
});
