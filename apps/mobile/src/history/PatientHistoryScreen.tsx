import React from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { EmptyState, ErrorState } from '../ui/ScreenStates';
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
        <HistorySkeleton />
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

function HistorySkeleton() {
  return (
    <View testID="history-loading-skeleton">
      <Text style={styles.loadingLabel}>Cargando historial</Text>
      {[1, 2, 3].map(item => (
        <View key={item} style={styles.skeletonCard}>
          <View style={styles.skeletonShort} />
          <View style={styles.skeletonLong} />
          <View style={styles.skeletonMedium} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#F6F8F7',
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  scrollScreen: {
    backgroundColor: '#F6F8F7',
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
  loadingLabel: { color: '#6F8F83', fontSize: 13, fontWeight: '700', marginBottom: 10 },
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E0E9E5',
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    marginBottom: 12,
    padding: 16,
  },
  skeletonShort: { backgroundColor: '#E7EFEC', borderRadius: 6, height: 13, width: '42%' },
  skeletonLong: { backgroundColor: '#E7EFEC', borderRadius: 6, height: 16, width: '74%' },
  skeletonMedium: { backgroundColor: '#E7EFEC', borderRadius: 6, height: 13, width: '58%' },
  eyebrow: {
    color: '#6F8F83',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    color: '#1F332D',
    fontSize: 34,
    fontWeight: '700',
    marginTop: 8,
  },
  subtitle: {
    color: '#667A72',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E0E9E5',
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 12,
    padding: 16,
    shadowColor: '#29443B',
    shadowOpacity: 0.05,
    shadowRadius: 12,
  },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  date: {
    color: '#29443B',
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  time: {
    color: '#6F8F83',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 12,
  },
  intensity: {
    color: '#6F8F83',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 12,
  },
  detail: {
    color: '#667A72',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
});
