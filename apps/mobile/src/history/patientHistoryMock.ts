import type { PatientHistoryRecord, PatientHistorySource } from './patientHistorySource';

export type { PatientHistoryRecord, PatientHistorySource } from './patientHistorySource';

export type PatientHistoryMockMode = 'content' | 'empty' | 'error';

export const patientHistoryRecordsMock: PatientHistoryRecord[] = [
  {
    id: 'history-2026-08-24-evening',
    dateLabel: '24 ago 2026',
    timeLabel: '19:42',
    intensityLabel: 'Ansiedad moderada',
    triggerLabel: 'Trabajo acumulado',
    durationLabel: '12 min',
  },
  {
    id: 'history-2026-08-22-morning',
    dateLabel: '22 ago 2026',
    timeLabel: '08:15',
    intensityLabel: 'Ansiedad leve',
    triggerLabel: 'Traslado',
    durationLabel: '6 min',
  },
];

export function createPatientHistoryMockSource(
  mode: PatientHistoryMockMode = 'content',
): PatientHistorySource {
  return {
    async load() {
      if (mode === 'error') {
        throw new Error('No pudimos cargar tu historial. Intenta nuevamente.');
      }

      return mode === 'empty' ? [] : patientHistoryRecordsMock;
    },
  };
}

export const patientHistoryMockSource = createPatientHistoryMockSource();
