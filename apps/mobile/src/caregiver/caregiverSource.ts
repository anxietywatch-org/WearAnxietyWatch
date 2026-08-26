export interface CaregiverPatient {
  id: string;
  displayName: string;
  latestHeartRate: number | null;
  anxietyStatus: string | null;
  lastUpdate: string | null;
  alertStatus: string | null;
  lastUpdateAt?: string;
  dataFreshness?: DataFreshness;
}

export interface CaregiverAlert {
  id: string;
  patientId: string;
  patientName: string;
  title: string;
  status: string;
  occurredAt: string;
  detail: string;
}

export interface CaregiverEvent {
  id: string;
  patientId: string;
  dateLabel: string;
  timeLabel: string;
  status: string;
  heartRate: number | null;
  anxietyStatus: string | null;
}

export interface CaregiverPatientsSource {
  loadPatients: () => Promise<CaregiverPatient[]>;
}

export interface CaregiverAlertsSource {
  loadAlerts: () => Promise<CaregiverAlert[]>;
}

export interface CaregiverEventsSource {
  loadEvents: (patientId: string) => Promise<CaregiverEvent[]>;
}

export interface CaregiverDataSource extends CaregiverPatientsSource, CaregiverAlertsSource, CaregiverEventsSource {}
import type { DataFreshness } from '../connectivity/connectivity';
