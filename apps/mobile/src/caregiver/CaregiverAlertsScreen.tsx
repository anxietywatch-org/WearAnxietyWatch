import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard, SectionHeader, StatusBadge } from '../ui/components';
import { EmptyState, ErrorState, LoadingState } from '../ui/ScreenStates';
import { colors, spacing } from '../ui/tokens';
import type { CaregiverAlert, CaregiverDataSource } from './caregiverSource';
import { CaregiverAlertDetailScreen } from './CaregiverAlertDetailScreen';
import { useCaregiverAlerts } from './useCaregiverData';

interface CaregiverAlertsScreenProps { source?: CaregiverDataSource }

export function CaregiverAlertsScreen({ source }: CaregiverAlertsScreenProps) {
  const { state, retry } = useCaregiverAlerts(source);
  const [selectedAlert, setSelectedAlert] = useState<CaregiverAlert | null>(null);
  if (selectedAlert) return <CaregiverAlertDetailScreen alert={selectedAlert} onBack={() => setSelectedAlert(null)} />;
  if (state.status === 'loading') return <LoadingState text="Cargando alertas" />;
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={retry} />;
  if (state.status === 'empty') return <EmptyState title="No hay alertas." message="Las alertas disponibles aparecerán aquí." />;

  return (
    <View style={styles.container}>
      <SectionHeader description="Revisa avisos recientes sin interpretarlos médicamente." eyebrow="CUIDADOR" title="Alertas" />
      {state.data.map(alert => (
        <AppCard key={alert.id} style={styles.card}>
          <Text accessibilityLabel={`Abrir alerta ${alert.id}`} accessibilityRole="button" onPress={() => setSelectedAlert(alert)} style={styles.title}>{alert.title}</Text>
          <Text style={styles.patient}>{alert.patientName}</Text>
          <View style={styles.footer}><Text style={styles.date}>{alert.occurredAt}</Text><StatusBadge label={alert.status} tone="warning" /></View>
        </AppCard>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  card: { marginBottom: spacing.md },
  title: { color: colors.primaryDark, fontSize: 17, fontWeight: '700' },
  patient: { color: colors.textSecondary, fontSize: 14, marginTop: spacing.xs },
  footer: { alignItems: 'center', borderTopColor: colors.border, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md, paddingTop: spacing.md },
  date: { color: colors.textSecondary, fontSize: 13 },
});
