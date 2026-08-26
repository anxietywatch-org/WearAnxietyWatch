import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard, ListRow, SectionHeader, SecondaryButton, StatusBadge } from '../ui/components';
import { EmptyState, ErrorState, LoadingState } from '../ui/ScreenStates';
import { colors, spacing } from '../ui/tokens';
import type { CaregiverDataSource, CaregiverPatient } from './caregiverSource';
import { useCaregiverAlerts, useCaregiverEvents } from './useCaregiverData';

interface CaregiverPatientDetailScreenProps { patient: CaregiverPatient; source?: CaregiverDataSource; onBack: () => void }

export function CaregiverPatientDetailScreen({ onBack, patient, source }: CaregiverPatientDetailScreenProps) {
  const events = useCaregiverEvents(patient.id, source);
  const alerts = useCaregiverAlerts(source);
  if (events.state.status === 'loading' || alerts.state.status === 'loading') return <LoadingState text="Cargando detalle" />;
  if (events.state.status === 'error') return <ErrorState message={events.state.message} onRetry={events.retry} />;
  if (alerts.state.status === 'error') return <ErrorState message={alerts.state.message} onRetry={alerts.retry} />;
  const patientAlerts = alerts.state.status === 'content' ? alerts.state.data.filter(alert => alert.patientId === patient.id) : [];

  return (
    <View style={styles.screen}>
      <SecondaryButton accessibilityLabel="Volver a pacientes" onPress={onBack}>Volver</SecondaryButton>
      <SectionHeader eyebrow="PACIENTE" title={patient.displayName} />
        <AppCard>
          <ListRow label="BPM" value={patient.latestHeartRate === null ? 'Sin lectura' : String(patient.latestHeartRate)} />
          <ListRow label="Ansiedad" value={patient.anxietyStatus || 'No disponible'} />
          <ListRow label="Última actualización" value={patient.lastUpdateAt ? patient.lastUpdate ?? undefined : 'Estado desconocido'} />
      </AppCard>
      <AppCard style={styles.section}>
        <Text style={styles.sectionTitle}>Eventos recientes</Text>
        {events.state.status === 'empty' ? <EmptyState title="No hay eventos recientes." /> : events.state.data.map(event => (
          <View key={event.id} style={styles.row}>
            <View style={styles.copy}><Text style={styles.rowTitle}>{event.dateLabel} · {event.timeLabel}</Text><Text style={styles.rowDetail}>{event.anxietyStatus || 'Ansiedad no disponible'}</Text></View>
            <StatusBadge label={event.status} />
          </View>
        ))}
      </AppCard>
      <AppCard style={styles.section}>
        <Text style={styles.sectionTitle}>Alertas</Text>
        {patientAlerts.length ? patientAlerts.map(alert => <Text key={alert.id} style={styles.rowDetail}>{alert.title} · {alert.status}</Text>) : <Text style={styles.rowDetail}>No hay alertas para este paciente.</Text>}
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background, flex: 1, gap: spacing.md },
  section: { marginTop: spacing.md },
  sectionTitle: { color: colors.primaryDark, fontSize: 16, fontWeight: '700', marginBottom: spacing.sm },
  row: { alignItems: 'center', borderTopColor: colors.border, borderTopWidth: 1, flexDirection: 'row', paddingVertical: spacing.md },
  copy: { flex: 1 },
  rowTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  rowDetail: { color: colors.textSecondary, fontSize: 13, marginTop: spacing.xs },
});
