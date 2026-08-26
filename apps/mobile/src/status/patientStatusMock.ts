import type { PatientStatusSnapshot, PatientStatusSource } from './patientStatusSource';
import type { ConnectivityState } from '../connectivity/connectivity';

export type {
  AnxietyStatus,
  HeartRateStatus,
  PatientStatusSnapshot,
  PatientStatusSource,
} from './patientStatusSource';

export type PatientStatusMockCase =
  | 'bpm-low-anxiety'
  | 'bpm-high-anxiety'
  | 'bpm-high-low-anxiety'
  | 'no-bpm-known-anxiety'
  | 'bpm-unknown-anxiety'
  | 'offline-recent'
  | 'pending-sync'
  | 'unknown-connectivity'
  | 'watch-unavailable';

const recentReadingAt = () => new Date(Date.now() - 2 * 60 * 1000).toISOString();

const connected: ConnectivityState = { connection: 'online', device: 'available', sync: 'synced' };

export const patientStatusMocks: Record<
  PatientStatusMockCase,
  PatientStatusSnapshot
> = {
  'bpm-low-anxiety': {
    heartRate: { bpm: 72, measuredAtLabel: 'Hace 2 min' },
    anxiety: { levelLabel: 'Ansiedad baja', score: 0.18, updatedAtLabel: 'Ahora' },
    connectivity: connected,
    lastReadingAt: recentReadingAt(),
  },
  'bpm-high-anxiety': {
    heartRate: { bpm: 72, measuredAtLabel: 'Hace 2 min' },
    anxiety: { levelLabel: 'Ansiedad alta', score: 0.86, updatedAtLabel: 'Ahora' },
    connectivity: connected,
    lastReadingAt: recentReadingAt(),
  },
  'bpm-high-low-anxiety': {
    heartRate: { bpm: 110, measuredAtLabel: 'Hace 1 min' },
    anxiety: { levelLabel: 'Ansiedad baja', score: 0.18, updatedAtLabel: 'Ahora' },
    connectivity: connected,
    lastReadingAt: recentReadingAt(),
  },
  'no-bpm-known-anxiety': {
    heartRate: { bpm: null },
    anxiety: { levelLabel: 'Ansiedad baja', score: 0.18, updatedAtLabel: 'Ahora' },
    connectivity: { connection: 'offline', device: 'available', sync: 'synced' },
    lastReadingAt: recentReadingAt(),
  },
  'bpm-unknown-anxiety': {
    heartRate: { bpm: 88, measuredAtLabel: 'Hace 1 min' },
    anxiety: { levelLabel: null, score: null },
    connectivity: connected,
    lastReadingAt: recentReadingAt(),
  },
  'offline-recent': {
    heartRate: { bpm: 78, measuredAtLabel: 'Hace 4 min' },
    anxiety: { levelLabel: 'Ansiedad baja', score: 0.18, updatedAtLabel: 'Hace 4 min' },
    connectivity: { connection: 'offline', device: 'available', sync: 'synced' },
    lastReadingAt: recentReadingAt(),
  },
  'pending-sync': {
    heartRate: { bpm: 82, measuredAtLabel: 'Hace 3 min' },
    anxiety: { levelLabel: 'Ansiedad baja', score: 0.22, updatedAtLabel: 'Hace 3 min' },
    connectivity: { connection: 'online', device: 'available', sync: 'pending' },
    lastReadingAt: recentReadingAt(),
  },
  'unknown-connectivity': {
    heartRate: { bpm: null },
    anxiety: { levelLabel: null, score: null },
  },
  'watch-unavailable': {
    heartRate: { bpm: null },
    anxiety: { levelLabel: null, score: null },
    connectivity: { connection: 'offline', device: 'unavailable', sync: 'unknown' },
  },
};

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
