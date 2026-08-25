import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PatientHistoryScreen } from '../history/PatientHistoryScreen';
import { PatientProfileScreen } from '../profile/PatientProfileScreen';
import { PatientStatusSummary } from '../status/PatientStatusSummary';

type PatientScreen = 'summary' | 'history' | 'profile';

interface PatientExperienceProps {
  onBack: () => void;
}

export function PatientExperience({ onBack }: PatientExperienceProps) {
  const [screen, setScreen] = useState<PatientScreen>('summary');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Experiencia paciente</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={onBack}>
          <Text style={styles.back}>Volver</Text>
        </Pressable>
      </View>
      <View style={styles.tabs}>
        <Tab label="Resumen" selected={screen === 'summary'} onPress={() => setScreen('summary')} />
        <Tab label="Historial" selected={screen === 'history'} onPress={() => setScreen('history')} />
        <Tab label="Perfil" selected={screen === 'profile'} onPress={() => setScreen('profile')} />
      </View>
      {screen === 'summary' ? <PatientStatusSummary /> : null}
      {screen === 'history' ? <PatientHistoryScreen /> : null}
      {screen === 'profile' ? <PatientProfileScreen /> : null}
    </View>
  );
}

function Tab({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={`Abrir ${label}`}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.tab, selected && styles.selectedTab]}
    >
      <Text style={[styles.tabText, selected && styles.selectedTabText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0D1715',
    flex: 1,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    color: '#F2F7F5',
    fontSize: 22,
    fontWeight: '700',
  },
  back: {
    color: '#9FE0C8',
    fontSize: 14,
    fontWeight: '700',
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  tab: {
    borderColor: '#36584F',
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    padding: 10,
  },
  selectedTab: {
    backgroundColor: '#9FE0C8',
    borderColor: '#9FE0C8',
  },
  tabText: {
    color: '#C7D8D2',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  selectedTabText: {
    color: '#0D1715',
  },
});
