export interface HeartRateStatus {
  bpm: number | null;
  measuredAtLabel?: string;
}

export interface AnxietyStatus {
  levelLabel: string | null;
  score: number | null;
  updatedAtLabel?: string;
}

export interface PatientStatusSnapshot {
  heartRate: HeartRateStatus;
  anxiety: AnxietyStatus;
}

export type PatientStatusMockCase =
  | 'bpm-low-anxiety'
  | 'bpm-high-anxiety'
  | 'no-bpm-known-anxiety'
  | 'bpm-unknown-anxiety';

export const patientStatusMocks: Record<
  PatientStatusMockCase,
  PatientStatusSnapshot
> = {
  'bpm-low-anxiety': {
    heartRate: { bpm: 72, measuredAtLabel: 'Hace 2 min' },
    anxiety: { levelLabel: 'Ansiedad baja', score: 0.18, updatedAtLabel: 'Ahora' },
  },
  'bpm-high-anxiety': {
    heartRate: { bpm: 72, measuredAtLabel: 'Hace 2 min' },
    anxiety: { levelLabel: 'Ansiedad alta', score: 0.86, updatedAtLabel: 'Ahora' },
  },
  'no-bpm-known-anxiety': {
    heartRate: { bpm: null },
    anxiety: { levelLabel: 'Ansiedad baja', score: 0.18, updatedAtLabel: 'Ahora' },
  },
  'bpm-unknown-anxiety': {
    heartRate: { bpm: 88, measuredAtLabel: 'Hace 1 min' },
    anxiety: { levelLabel: null, score: null },
  },
};

export interface PatientStatusSource {
  load: () => Promise<PatientStatusSnapshot>;
}

export function createPatientStatusMockSource(
  mockCase: PatientStatusMockCase = 'bpm-low-anxiety',
): PatientStatusSource {
  return {
    async load() {
      return patientStatusMocks[mockCase];
    },
  };
}

export const patientStatusMockSource = createPatientStatusMockSource();
