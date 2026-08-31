import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppCard, SectionHeader, StatusBadge } from '../ui/components';
import { EmptyState, ErrorState, LoadingState } from '../ui/ScreenStates';
import { colors, spacing } from '../ui/tokens';
import { freshnessLabel, getDataFreshness } from '../connectivity/connectivity';
import type { CaregiverDataSource, CaregiverPatient } from './caregiverSource';
import { CaregiverPatientDetailScreen } from './CaregiverPatientDetailScreen';
import { useCaregiverPatients } from './useCaregiverData';

interface CaregiverPatientsScreenProps { source?: CaregiverDataSource }

export function CaregiverPatientsScreen({ source }: CaregiverPatientsScreenProps) {
  const { state, refresh, retry } = useCaregiverPatients(source);
  const [selectedPatient, setSelectedPatient] = useState<CaregiverPatient | null>(null);
  if (selectedPatient) return <CaregiverPatientDetailScreen onBack={() => setSelectedPatient(null)} patient={selectedPatient} source={source} />;
  if (state.status === 'loading') return <LoadingState text="Cargando pacientes" />;
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={retry} />;
  if (state.status === 'empty') return <EmptyState title="No hay pacientes vinculados." message="Cuando exista una vinculación disponible, aparecerá aquí." />;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl onRefresh={refresh} refreshing={state.refreshing === true} tintColor={colors.primary} />}
    >
      <SectionHeader description="Personas vinculadas a tu espacio de cuidado." eyebrow="CUIDADOR" title="Pacientes" />
      {state.data.map(patient => <PatientCard key={patient.id} onPress={() => setSelectedPatient(patient)} patient={patient} />)}
    </ScrollView>
  );
}

function PatientCard({ onPress, patient }: { onPress: () => void; patient: CaregiverPatient }) {
  const freshness = patient.dataFreshness ?? getDataFreshness(patient.lastUpdateAt);
  return (
    <AppCard style={styles.card}>
      <Text accessibilityLabel={`Abrir paciente ${patient.displayName}`} accessibilityRole="button" onPress={onPress} style={styles.name}>{patient.displayName}</Text>
      <View style={styles.metrics}>
        <Metric label="BPM" value={patient.latestHeartRate === null ? 'Sin lectura' : String(patient.latestHeartRate)} />
        <Metric label="Ansiedad" value={patient.anxietyStatus || 'No disponible'} />
      </View>
      <View style={styles.footer}>
        <Text style={styles.update}>{patient.lastUpdateAt ? patient.lastUpdate || 'Estado desconocido' : 'Última lectura: estado desconocido'}</Text>
        <StatusBadge label={freshnessLabel(freshness)} tone={freshness === 'recent' ? 'success' : freshness === 'stale' ? 'warning' : 'neutral'} />
      </View>
    </AppCard>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing['3xl'] },
  card: { marginBottom: spacing.md },
  name: { color: colors.primaryDark, fontSize: 18, fontWeight: '700' },
  metrics: { flexDirection: 'row', gap: spacing['2xl'], marginTop: spacing.lg },
  metric: { flex: 1 },
  metricLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  metricValue: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginTop: spacing.xs },
  footer: { alignItems: 'center', borderTopColor: colors.border, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.lg, paddingTop: spacing.md },
  update: { color: colors.textSecondary, fontSize: 13 },
});
