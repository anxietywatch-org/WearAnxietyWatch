import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ErrorState, LoadingState } from '../ui/ScreenStates';
import type {
  AnxietyStatus,
  HeartRateStatus,
  PatientStatusSource,
} from './patientStatusMock';
import { usePatientStatus } from './usePatientStatus';

interface PatientStatusSummaryProps {
  source?: PatientStatusSource;
}

export function PatientStatusSummary({ source }: PatientStatusSummaryProps) {
  const { state, retry } = usePatientStatus(source);

  if (state.status === 'loading') {
    return <LoadingState text="Cargando estado actual" />;
  }

  if (state.status === 'error') {
    return <ErrorState message={state.message} onRetry={retry} />;
  }

  if (state.status === 'empty') {
    return null;
  }

  return (
    <View style={styles.container}>
      <HeartRateCard heartRate={state.data.heartRate} />
      <AnxietyCard anxiety={state.data.anxiety} />
    </View>
  );
}

export function HeartRateCard({ heartRate }: { heartRate: HeartRateStatus }) {
  const hasReading = typeof heartRate.bpm === 'number';

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Frecuencia cardiaca</Text>
      <Text style={styles.value}>{hasReading ? heartRate.bpm : '--'}</Text>
      <Text style={styles.unit}>{hasReading ? 'BPM' : 'Sin lectura'}</Text>
      {heartRate.measuredAtLabel ? (
        <Text style={styles.detail}>{heartRate.measuredAtLabel}</Text>
      ) : null}
    </View>
  );
}

export function AnxietyCard({ anxiety }: { anxiety: AnxietyStatus }) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>Nivel de ansiedad</Text>
      <Text style={styles.value}>{anxiety.levelLabel || 'No disponible'}</Text>
      {typeof anxiety.score === 'number' ? (
        <Text style={styles.unit}>{`Score ${anxiety.score.toFixed(2)}`}</Text>
      ) : (
        <Text style={styles.unit}>Sin clasificación</Text>
      )}
      {anxiety.updatedAtLabel ? (
        <Text style={styles.detail}>{anxiety.updatedAtLabel}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E0E9E5',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#29443B',
    shadowOpacity: 0.05,
    shadowRadius: 12,
  },
  label: {
    color: '#6F8F83',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  value: {
    color: '#1F332D',
    fontSize: 28,
    fontWeight: '700',
    marginTop: 8,
  },
  unit: {
    color: '#6F8F83',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  detail: {
    color: '#7D8E87',
    fontSize: 13,
    marginTop: 8,
  },
});
