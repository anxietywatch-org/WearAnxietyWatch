import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppCard, ListRow, SectionHeader, SecondaryButton, StatusBadge } from '../ui/components';
import { colors, spacing } from '../ui/tokens';
import type { PatientHistoryRecord } from './patientHistorySource';

interface PatientEventDetailScreenProps {
  record: PatientHistoryRecord;
  onBack: () => void;
}

export function PatientEventDetailScreen({ record, onBack }: PatientEventDetailScreenProps) {
  return (
    <View style={styles.screen}>
      <View style={styles.backRow}>
        <SecondaryButton accessibilityLabel="Volver al historial" onPress={onBack}>
          Volver
        </SecondaryButton>
      </View>
      <SectionHeader eyebrow="HISTORIAL" title="Detalle del registro" />
      <AppCard>
        <StatusBadge label={record.intensityLabel} />
        <ListRow label="Fecha" value={record.dateLabel} />
        <ListRow label="Hora" value={record.timeLabel} />
        <ListRow label="Detonante" value={record.triggerLabel} />
        <ListRow label="Duración" value={record.durationLabel} />
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background, flex: 1 },
  backRow: { alignItems: 'flex-start', marginBottom: spacing.lg },
});
