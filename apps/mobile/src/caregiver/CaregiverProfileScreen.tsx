import React from 'react';
import { PatientProfileScreen } from '../profile/PatientProfileScreen';
import type { PatientProfileSource } from '../profile/patientProfileSource';

interface CaregiverProfileScreenProps { onUnlink: () => void; source?: PatientProfileSource }

export function CaregiverProfileScreen({ onUnlink, source }: CaregiverProfileScreenProps) {
  return (
    <PatientProfileScreen
      description="Datos locales disponibles para tu cuenta de cuidador."
      eyebrow="CUIDADOR"
      onUnlink={onUnlink}
      role="caregiver"
      source={source}
      title="Tu perfil"
    />
  );
}
