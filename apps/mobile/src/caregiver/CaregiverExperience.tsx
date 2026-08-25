import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface CaregiverExperienceProps {
  onExit: () => void;
}

export function CaregiverExperience({ onExit }: CaregiverExperienceProps) {
  return (
    <View style={styles.screen}>
      <View style={styles.mark}>
        <Text style={styles.markText}>A</Text>
      </View>
      <Text style={styles.eyebrow}>EXPERIENCIA CUIDADOR</Text>
      <Text style={styles.title}>Estamos preparando tu espacio.</Text>
      <Text style={styles.description}>
        El token fue reconocido como cuidador. La experiencia visual del cuidador queda pendiente de integración.
      </Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Punto de entrada listo</Text>
        <Text style={styles.cardText}>
          Esta pantalla es solo el placeholder de routing. No conecta backend ni inventa contratos de rol.
        </Text>
      </View>
      <Pressable accessibilityRole="button" onPress={onExit} style={styles.button}>
        <Text style={styles.buttonText}>Usar otro token</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#F6F8F7', flex: 1, padding: 24 },
  mark: {
    alignItems: 'center',
    backgroundColor: '#DDE9E4',
    borderRadius: 18,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  markText: { color: '#6F8F83', fontSize: 28, fontWeight: '800' },
  eyebrow: { color: '#6F8F83', fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginTop: 42 },
  title: { color: '#1F332D', fontSize: 32, fontWeight: '700', lineHeight: 39, marginTop: 10 },
  description: { color: '#667A72', fontSize: 16, lineHeight: 24, marginTop: 14 },
  card: { backgroundColor: '#FFFFFF', borderColor: '#E0E9E5', borderRadius: 22, borderWidth: 1, marginTop: 28, padding: 20 },
  cardTitle: { color: '#29443B', fontSize: 18, fontWeight: '700' },
  cardText: { color: '#667A72', fontSize: 14, lineHeight: 21, marginTop: 8 },
  button: { alignItems: 'center', backgroundColor: '#6F8F83', borderRadius: 14, marginTop: 18, padding: 16 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
