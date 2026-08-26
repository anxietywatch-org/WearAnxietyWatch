import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppCard, LoadingSkeleton, SectionHeader, StatusBadge } from '../ui/components';
import { EmptyState, ErrorState } from '../ui/ScreenStates';
import { colors, radius, spacing } from '../ui/tokens';
import { PatientEventDetailScreen } from './PatientEventDetailScreen';
import type { PatientHistoryRecord, PatientHistorySource } from './patientHistorySource';
import { usePatientHistory } from './usePatientHistory';

interface PatientHistoryScreenProps {
  source?: PatientHistorySource;
}

export function PatientHistoryScreen({ source }: PatientHistoryScreenProps) {
  const { state, refresh, retry } = usePatientHistory(source);
  const [selectedRecord, setSelectedRecord] = useState<PatientHistoryRecord | null>(null);

  if (selectedRecord) {
    return (
      <PatientEventDetailScreen
        onBack={() => setSelectedRecord(null)}
        record={selectedRecord}
      />
    );
  }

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
          tintColor={colors.primary}
        />
      }
      style={styles.scrollScreen}
    >
      <ScreenHeader />
      {state.data.map(record => (
        <HistoryRecordCard key={record.id} onPress={() => setSelectedRecord(record)} record={record} />
      ))}
    </ScrollView>
  );
}

function ScreenHeader() {
  return <SectionHeader description="Revisa tus registros recientes y reconoce patrones con calma." eyebrow="PACIENTE" title="Historial" />;
}

function HistoryRecordCard({
  onPress,
  record,
}: {
  onPress: () => void;
  record: PatientHistoryRecord;
}) {
  return (
    <Pressable accessibilityLabel={`Abrir registro ${record.dateLabel}`} accessibilityRole="button" onPress={onPress}>
      <AppCard style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.date}>{record.dateLabel}</Text>
          <Text style={styles.time}>{record.timeLabel}</Text>
        </View>
        <StatusBadge label={record.intensityLabel} />
        <Text style={styles.detail}>Detonante: {record.triggerLabel}</Text>
        <Text style={styles.detail}>Duración: {record.durationLabel}</Text>
      </AppCard>
    </Pressable>
  );
}

function HistorySkeleton() {
  return (
    <View testID="history-loading-skeleton">
      <Text style={styles.loadingLabel}>Cargando historial</Text>
      {[1, 2, 3].map(item => (
        <View key={item} style={styles.skeletonCard}>
          <LoadingSkeleton width="42%" />
          <LoadingSkeleton height={16} width="74%" />
          <LoadingSkeleton width="58%" />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
    paddingHorizontal: spacing['2xl'],
    paddingVertical: spacing['3xl'],
  },
  scrollScreen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing['2xl'],
    paddingTop: spacing['3xl'],
    paddingBottom: spacing['3xl'],
  },
  loadingLabel: { color: colors.primary, fontSize: 13, fontWeight: '700', marginBottom: spacing.sm },
  skeletonCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: 10,
    marginBottom: spacing.md,
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderWidth: 1,
    marginBottom: spacing.md,
    padding: spacing.lg,
  },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  date: {
    color: colors.primaryDark,
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  time: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
    marginLeft: spacing.md,
  },
  detail: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
});
