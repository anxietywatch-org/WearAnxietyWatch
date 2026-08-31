import type { PatientProfileData, PatientProfileSource } from './patientProfileSource';

export function createPatientProfileMockSource(
  profile: PatientProfileData | null = {
    fullName: 'Ana Paciente',
    email: 'ana@example.com',
    planId: 'free',
    emailVerified: true,
  },
): PatientProfileSource {
  return { load: async () => profile };
}

export const patientProfileMockSource = createPatientProfileMockSource();
