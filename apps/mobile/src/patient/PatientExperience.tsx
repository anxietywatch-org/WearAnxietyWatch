import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { PatientHistoryScreen } from '../history/PatientHistoryScreen';
import { PatientProfileScreen } from '../profile/PatientProfileScreen';
import { PatientStatusSummary } from '../status/PatientStatusSummary';
import { AppHeader, NavigationTabs, SecondaryButton } from '../ui/components';
import { colors, spacing } from '../ui/tokens';

type PatientDestination = 'summary' | 'history' | 'profile';

const patientDestinations = [
  { key: 'summary', label: 'Resumen' },
  { key: 'history', label: 'Historial' },
  { key: 'profile', label: 'Perfil' },
];

interface PatientExperienceProps {
  onBack: () => void;
}

export function PatientExperience({ onBack }: PatientExperienceProps) {
  const [destination, setDestination] = useState<PatientDestination>('summary');

  return (
    <View style={styles.container}>
      <AppHeader
        action={<SecondaryButton accessibilityLabel="Desvincular" onPress={onBack}>Desvincular</SecondaryButton>}
        eyebrow="ANXIETYWATCH"
        title="Tu bienestar"
      />
      <NavigationTabs
        destinations={patientDestinations}
        onSelect={key => setDestination(key as PatientDestination)}
        selectedKey={destination}
      />
      {destination === 'summary' ? <PatientStatusSummary onOpenHistory={() => setDestination('history')} /> : null}
      {destination === 'history' ? <PatientHistoryScreen /> : null}
      {destination === 'profile' ? <PatientProfileScreen onUnlink={onBack} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
    padding: spacing.xl,
  },
});
