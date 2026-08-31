import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard, SectionHeader, StatusBadge } from '../ui/components';
import { EmptyState, ErrorState, LoadingState } from '../ui/ScreenStates';
import { colors, spacing } from '../ui/tokens';
import { freshnessLabel, getDataFreshness } from '../connectivity/connectivity';
import type { CaregiverDataSource, CaregiverPatient } from './caregiverSource';
import { useCaregiverDashboard } from './useCaregiverData';

interface CaregiverDashboardScreenProps {
  source?: CaregiverDataSource;
  onOpenPatients: () => void;
  onOpenAlerts: () => void;
}

export function CaregiverDashboardScreen({ source, onOpenAlerts, onOpenPatients }: CaregiverDashboardScreenProps) {
  const { state, retry } = useCaregiverDashboard(source);

  if (state.status === 'loading') return <LoadingState text="Cargando resumen del cuidado" />;
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={retry} />;
  if (state.status === 'empty') return <EmptyState title="Aún no hay información disponible." />;

  const { alerts, patients } = state.data;
  return (
    <View style={styles.container}>
      <SectionHeader
        description="Una vista breve de las personas vinculadas a tu cuidado."
        eyebrow="HOY"
        title="Buenos días"
      />
      <View style={styles.summaryGrid}>
        <SummaryCard label="Pacientes vinculados" value={patients.length} />
        <SummaryCard label="Alertas recientes" value={alerts.length} />
      </View>
      <AppCard>
        <Text style={styles.cardTitle}>Pacientes recientes</Text>
        {patients.slice(0, 3).map(patient => <PatientSummaryRow key={patient.id} patient={patient} />)}
        <Text accessibilityRole="button" onPress={onOpenPatients} style={styles.link}>Ver pacientes</Text>
      </AppCard>
      <AppCard>
        <Text style={styles.cardTitle}>Alertas recientes</Text>
        {alerts.length ? alerts.slice(0, 3).map(alert => (
          <View key={alert.id} style={styles.alertRow}>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{alert.patientName}</Text>
              <Text style={styles.rowDetail}>{alert.title}</Text>
            </View>
            <StatusBadge label={alert.status} tone="warning" />
          </View>
        )) : <Text style={styles.emptyText}>No hay alertas recientes.</Text>}
        <Text accessibilityRole="button" onPress={onOpenAlerts} style={styles.link}>Ver alertas</Text>
      </AppCard>
    </View>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return <AppCard style={styles.summaryCard}><Text style={styles.summaryValue}>{value}</Text><Text style={styles.summaryLabel}>{label}</Text></AppCard>;
}

function PatientSummaryRow({ patient }: { patient: CaregiverPatient }) {
  const freshness = patient.dataFreshness ?? getDataFreshness(patient.lastUpdateAt);
  return (
    <View style={styles.patientRow}>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{patient.displayName}</Text>
        <Text style={styles.rowDetail}>{patient.lastUpdateAt ? patient.lastUpdate || 'Estado desconocido' : 'Última lectura: estado desconocido'}</Text>
      </View>
      <StatusBadge label={freshnessLabel(freshness)} tone={freshness === 'recent' ? 'success' : freshness === 'stale' ? 'warning' : 'neutral'} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  summaryGrid: { flexDirection: 'row', gap: spacing.md },
  summaryCard: { flex: 1 },
  summaryValue: { color: colors.textPrimary, fontSize: 28, fontWeight: '700' },
  summaryLabel: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, marginTop: spacing.xs },
  cardTitle: { color: colors.primaryDark, fontSize: 17, fontWeight: '700', marginBottom: spacing.sm },
  patientRow: { alignItems: 'center', borderTopColor: colors.border, borderTopWidth: 1, flexDirection: 'row', paddingVertical: spacing.md },
  alertRow: { alignItems: 'center', borderTopColor: colors.border, borderTopWidth: 1, flexDirection: 'row', paddingVertical: spacing.md },
  rowCopy: { flex: 1, flexShrink: 1 },
  rowTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  rowDetail: { color: colors.textSecondary, fontSize: 13, marginTop: spacing.xs },
  link: { color: colors.primary, fontSize: 14, fontWeight: '700', paddingTop: spacing.sm },
  emptyText: { color: colors.textSecondary, fontSize: 14 },
});
