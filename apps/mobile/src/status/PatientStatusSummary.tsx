import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard, MetricCard, PrimaryButton, SectionHeader, StatusBadge } from '../ui/components';
import { ErrorState, LoadingState } from '../ui/ScreenStates';
import { colors, spacing } from '../ui/tokens';
import {
  connectionLabel,
  freshnessLabel,
  getDataFreshness,
  relativeTimeLabel,
  syncLabel,
  type ConnectivityState,
} from '../connectivity/connectivity';
import type {
  AnxietyStatus,
  HeartRateStatus,
  PatientStatusSnapshot,
} from './patientStatusSource';
import type { PatientStatusSource } from './patientStatusSource';
import { usePatientStatus } from './usePatientStatus';

interface PatientStatusSummaryProps {
  source?: PatientStatusSource;
  onOpenHistory?: () => void;
}

export function PatientStatusSummary({ source, onOpenHistory }: PatientStatusSummaryProps) {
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

  return <PatientStatusContent onOpenHistory={onOpenHistory} snapshot={state.data} />;
}

function PatientStatusContent({
  onOpenHistory,
  snapshot,
}: {
  onOpenHistory?: () => void;
  snapshot: PatientStatusSnapshot;
}) {
  const lastReading = snapshot.heartRate.measuredAtLabel;
  const connectivity: ConnectivityState = snapshot.connectivity ?? {
    connection: 'unknown',
    device: 'unknown',
    sync: 'unknown',
  };
  const hasTimestamp = Boolean(snapshot.lastReadingAt);

  return (
    <View style={styles.container}>
      <SectionHeader
        description="Tus señales y estado emocional, siempre por separado."
        eyebrow="HOY"
        title="Hola, paciente"
      />
      <ConnectivityCard connectivity={connectivity} lastReadingAt={snapshot.lastReadingAt} lastReadingLabel={lastReading} />
      <HeartRateCard heartRate={snapshot.heartRate} showMeasuredAt={hasTimestamp} />
      <AnxietyCard anxiety={snapshot.anxiety} />
      {onOpenHistory ? (
        <PrimaryButton accessibilityLabel="Ver historial" onPress={() => onOpenHistory()}>
          Ver historial
        </PrimaryButton>
      ) : null}
    </View>
  );
}

function ConnectivityCard({
  connectivity,
  lastReadingAt,
  lastReadingLabel,
}: {
  connectivity: ConnectivityState;
  lastReadingAt?: string;
  lastReadingLabel?: string;
}) {
  const freshness = getDataFreshness(lastReadingAt);
  const lastReading = lastReadingAt ? lastReadingLabel || relativeTimeLabel(lastReadingAt) : 'Estado desconocido';

  return (
    <AppCard>
      <Text style={styles.sectionLabel}>Conectividad</Text>
      <StatusBadge label={connectionLabel(connectivity)} tone={connectivity.connection === 'online' ? 'success' : 'warning'} />
      <Text style={styles.monitoringDetail}>{`Última lectura: ${lastReading}`}</Text>
      <Text style={styles.monitoringDetail}>{freshnessLabel(freshness)}</Text>
      <Text style={styles.monitoringDetail}>{syncLabel(connectivity.sync)}</Text>
    </AppCard>
  );
}

export function HeartRateCard({ heartRate, showMeasuredAt = false }: { heartRate: HeartRateStatus; showMeasuredAt?: boolean }) {
  const hasReading = typeof heartRate.bpm === 'number';

  return (
    <MetricCard
      detail={showMeasuredAt ? heartRate.measuredAtLabel : undefined}
      label="Frecuencia cardiaca"
      unit={hasReading ? 'BPM' : 'Sin lectura'}
      value={hasReading ? heartRate.bpm ?? '--' : '--'}
    />
  );
}

export function AnxietyCard({ anxiety }: { anxiety: AnxietyStatus }) {
  return (
    <MetricCard
      detail={anxiety.updatedAtLabel}
      label="Nivel de ansiedad"
      unit={typeof anxiety.score === 'number' ? `Score ${anxiety.score.toFixed(2)}` : 'Sin clasificación'}
      value={anxiety.levelLabel || 'No disponible'}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  sectionLabel: { color: colors.primaryDark, fontSize: 15, fontWeight: '700', marginBottom: spacing.sm },
  monitoringDetail: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: spacing.sm },
  lastReading: { color: colors.textPrimary, fontSize: 17, fontWeight: '700' },
});
