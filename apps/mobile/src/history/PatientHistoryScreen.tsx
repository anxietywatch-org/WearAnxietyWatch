import React from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { EmptyState, ErrorState, LoadingState } from '../ui/ScreenStates';
import type {
  PatientHistoryRecord,
  PatientHistorySource,
} from './patientHistoryMock';
import { usePatientHistory } from './usePatientHistory';

interface PatientHistoryScreenProps {
  source?: PatientHistorySource;
}

export function PatientHistoryScreen({ source }: PatientHistoryScreenProps) {
  const { state, refresh, retry } = usePatientHistory(source);

  if (state.status === 'loading') {
    return (
      <View style={styles.screen}>
        <ScreenHeader />
        <LoadingState text="Cargando historial" />
      </View>
    );
  }

  if (state.status === 'empty') {
    return (
      <View style={styles.screen}>
        <ScreenHeader />
        <EmptyState
          title="Aún no tienes registros."
          message="Cuando se registren episodios, aparecerán en esta sección."
        />
      </View>
    );
  }

  if (state.status === 'error') {
    return (
      <View style={styles.screen}>
        <ScreenHeader />
        <ErrorState message={state.message} onRetry={retry} />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          onRefresh={refresh}
          refreshing={state.refreshing === true}
          tintColor="#9FE0C8"
        />
      }
      style={styles.scrollScreen}
    >
      <ScreenHeader />
      {state.data.map(record => (
        <HistoryRecordCard key={record.id} record={record} />
      ))}
    </ScrollView>
  );
}

function ScreenHeader() {
  return (
    <View style={styles.header}>
      <Text style={styles.eyebrow}>PACIENTE</Text>
      <Text style={styles.title}>Historial</Text>
      <Text style={styles.subtitle}>
        Revisa tus registros recientes y reconoce patrones con calma.
      </Text>
    </View>
  );
}

function HistoryRecordCard({ record }: { record: PatientHistoryRecord }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.date}>{record.dateLabel}</Text>
        <Text style={styles.time}>{record.timeLabel}</Text>
      </View>
      <Text style={styles.intensity}>{record.intensityLabel}</Text>
      <Text style={styles.detail}>Detonante: {record.triggerLabel}</Text>
      <Text style={styles.detail}>Duración: {record.durationLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#0D1715',
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  scrollScreen: {
    backgroundColor: '#0D1715',
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 18,
  },
  eyebrow: {
    color: '#9FE0C8',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    color: '#F2F7F5',
    fontSize: 34,
    fontWeight: '700',
    marginTop: 8,
  },
  subtitle: {
    color: '#AEBDB8',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
  card: {
    backgroundColor: '#14221F',
    borderColor: '#24423A',
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 12,
    padding: 16,
  },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  date: {
    color: '#E6F0EC',
    fontSize: 16,
    fontWeight: '700',
  },
  time: {
    color: '#89A39B',
    fontSize: 13,
    fontWeight: '600',
  },
  intensity: {
    color: '#9FE0C8',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 12,
  },
  detail: {
    color: '#AEBDB8',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
});
