import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard, ListRow, SectionHeader, SecondaryButton, StatusBadge } from '../ui/components';
import { colors, spacing } from '../ui/tokens';
import type { CaregiverAlert } from './caregiverSource';

interface CaregiverAlertDetailScreenProps { alert: CaregiverAlert; onBack: () => void }

export function CaregiverAlertDetailScreen({ alert, onBack }: CaregiverAlertDetailScreenProps) {
  return (
    <View style={styles.screen}>
      <SecondaryButton accessibilityLabel="Volver a alertas" onPress={onBack}>Volver</SecondaryButton>
      <SectionHeader eyebrow="ALERTA" title={alert.title} />
      <AppCard>
        <StatusBadge label={alert.status} tone="warning" />
        <ListRow label="Paciente" value={alert.patientName} />
        <ListRow label="Fecha" value={alert.occurredAt} />
        <Text style={styles.detail}>{alert.detail}</Text>
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background, flex: 1, gap: spacing.md },
  detail: { color: colors.textSecondary, fontSize: 14, lineHeight: 21, marginTop: spacing.lg },
});
