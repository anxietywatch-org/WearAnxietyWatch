import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '../ui/tokens';
import { AppHeader, NavigationTabs, SecondaryButton } from '../ui/components';
import { CaregiverAlertsScreen } from './CaregiverAlertsScreen';
import { CaregiverDashboardScreen } from './CaregiverDashboardScreen';
import type { CaregiverDataSource } from './caregiverSource';
import { CaregiverPatientsScreen } from './CaregiverPatientsScreen';
import { CaregiverProfileScreen } from './CaregiverProfileScreen';

export type CaregiverDestination = 'summary' | 'patients' | 'alerts' | 'profile';

export const caregiverDestinations = [
  { key: 'summary', label: 'Resumen' },
  { key: 'patients', label: 'Pacientes' },
  { key: 'alerts', label: 'Alertas' },
  { key: 'profile', label: 'Perfil' },
];

interface CaregiverExperienceProps {
  onExit: () => void;
  source?: CaregiverDataSource;
}

export function CaregiverExperience({ onExit, source }: CaregiverExperienceProps) {
  const [destination, setDestination] = useState<CaregiverDestination>('summary');

  return (
    <View style={styles.screen}>
      <AppHeader
        action={<SecondaryButton accessibilityLabel="Desvincular" onPress={onExit}>Desvincular</SecondaryButton>}
        eyebrow="EXPERIENCIA CUIDADOR"
        title="Tu red de cuidado"
      />
      <NavigationTabs
        destinations={caregiverDestinations}
        onSelect={key => setDestination(key as CaregiverDestination)}
        selectedKey={destination}
      />
      {destination === 'summary' ? <CaregiverDashboardScreen onOpenAlerts={() => setDestination('alerts')} onOpenPatients={() => setDestination('patients')} source={source} /> : null}
      {destination === 'patients' ? <CaregiverPatientsScreen source={source} /> : null}
      {destination === 'alerts' ? <CaregiverAlertsScreen source={source} /> : null}
      {destination === 'profile' ? <CaregiverProfileScreen onUnlink={onExit} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background, flex: 1, padding: spacing['2xl'] },
});
