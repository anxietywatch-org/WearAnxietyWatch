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
    backgroundColor: '#14221F',
    borderColor: '#24423A',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  label: {
    color: '#89A39B',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  value: {
    color: '#E6F0EC',
    fontSize: 28,
    fontWeight: '700',
    marginTop: 8,
  },
  unit: {
    color: '#9FE0C8',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  detail: {
    color: '#AEBDB8',
    fontSize: 13,
    marginTop: 8,
  },
});
