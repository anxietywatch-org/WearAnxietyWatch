import { useCallback, useEffect, useState } from 'react';
import type { LoadState } from '../ui/ScreenStates';
import { caregiverMockSource } from './caregiverMockSource';
import type {
  CaregiverAlert,
  CaregiverDataSource,
  CaregiverEvent,
  CaregiverPatient,
} from './caregiverSource';

export interface CaregiverDashboardData {
  patients: CaregiverPatient[];
  alerts: CaregiverAlert[];
}

export function useCaregiverDashboard(source: CaregiverDataSource = caregiverMockSource) {
  const [state, setState] = useState<LoadState<CaregiverDashboardData>>({ status: 'loading' });
  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const [patients, alerts] = await Promise.all([source.loadPatients(), source.loadAlerts()]);
      setState({ status: 'content', data: { patients, alerts } });
    } catch (reason) {
      setState({ status: 'error', message: reason instanceof Error ? reason.message : 'No pudimos cargar el resumen.' });
    }
  }, [source]);

  useEffect(() => { void load(); }, [load]);
  return { state, retry: load };
}

export function useCaregiverPatients(source: CaregiverDataSource = caregiverMockSource) {
  const [state, setState] = useState<LoadState<CaregiverPatient[]>>({ status: 'loading' });
  const load = useCallback(async (refreshing = false) => {
    if (refreshing) {
      setState(current => current.status === 'content' ? { ...current, refreshing: true } : current);
    } else {
      setState({ status: 'loading' });
    }
    try {
      const patients = await source.loadPatients();
      setState(patients.length ? { status: 'content', data: patients, refreshing: false } : { status: 'empty' });
    } catch (reason) {
      setState({ status: 'error', message: reason instanceof Error ? reason.message : 'No pudimos cargar los pacientes.' });
    }
  }, [source]);

  useEffect(() => { void load(); }, [load]);
  return { state, refresh: () => load(true), retry: () => load() };
}

export function useCaregiverAlerts(source: CaregiverDataSource = caregiverMockSource) {
  const [state, setState] = useState<LoadState<CaregiverAlert[]>>({ status: 'loading' });
  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const alerts = await source.loadAlerts();
      setState(alerts.length ? { status: 'content', data: alerts } : { status: 'empty' });
    } catch (reason) {
      setState({ status: 'error', message: reason instanceof Error ? reason.message : 'No pudimos cargar las alertas.' });
    }
  }, [source]);

  useEffect(() => { void load(); }, [load]);
  return { state, retry: load };
}

export function useCaregiverEvents(patientId: string, source: CaregiverDataSource = caregiverMockSource) {
  const [state, setState] = useState<LoadState<CaregiverEvent[]>>({ status: 'loading' });
  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const events = await source.loadEvents(patientId);
      setState(events.length ? { status: 'content', data: events } : { status: 'empty' });
    } catch (reason) {
      setState({ status: 'error', message: reason instanceof Error ? reason.message : 'No pudimos cargar los eventos.' });
    }
  }, [patientId, source]);

  useEffect(() => { void load(); }, [load]);
  return { state, retry: load };
}
