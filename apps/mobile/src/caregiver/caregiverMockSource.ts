import type { CaregiverAlert, CaregiverDataSource, CaregiverEvent, CaregiverPatient } from './caregiverSource';

export type {
  CaregiverAlert,
  CaregiverDataSource,
  CaregiverEvent,
  CaregiverPatient,
} from './caregiverSource';

const caregiverPatients: CaregiverPatient[] = [
  {
    id: 'patient-ana',
    displayName: 'Ana García',
    latestHeartRate: 78,
    anxietyStatus: 'Estable',
    lastUpdate: 'Hace 3 min',
    alertStatus: null,
    lastUpdateAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
  },
  {
    id: 'patient-luis',
    displayName: 'Luis Méndez',
    latestHeartRate: null,
    anxietyStatus: 'Sin clasificación',
    lastUpdate: 'Hace 18 min',
    alertStatus: 'Revisar',
    lastUpdateAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
];

const caregiverAlerts: CaregiverAlert[] = [
  {
    id: 'alert-luis-1',
    patientId: 'patient-luis',
    patientName: 'Luis Méndez',
    title: 'Revisión pendiente',
    status: 'Pendiente',
    occurredAt: 'Hoy, 09:20',
    detail: 'Hay una actualización pendiente de revisar.',
  },
];

const caregiverEvents: CaregiverEvent[] = [
  {
    id: 'event-ana-1',
    patientId: 'patient-ana',
    dateLabel: 'Hoy',
    timeLabel: '10:42',
    status: 'Registrado',
    heartRate: 78,
    anxietyStatus: 'Estable',
  },
  {
    id: 'event-luis-1',
    patientId: 'patient-luis',
    dateLabel: 'Hoy',
    timeLabel: '09:20',
    status: 'Revisión pendiente',
    heartRate: null,
    anxietyStatus: null,
  },
];

export const caregiverMockSource: CaregiverDataSource = {
  async loadPatients() {
    return caregiverPatients;
  },
  async loadAlerts() {
    return caregiverAlerts;
  },
  async loadEvents(patientId) {
    return caregiverEvents.filter(event => event.patientId === patientId);
  },
};
