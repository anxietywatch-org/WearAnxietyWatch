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
  connectivity?: ConnectivityState;
  lastReadingAt?: string;
}

export interface PatientStatusSource {
  load: () => Promise<PatientStatusSnapshot>;
}
import type { ConnectivityState } from '../connectivity/connectivity';
