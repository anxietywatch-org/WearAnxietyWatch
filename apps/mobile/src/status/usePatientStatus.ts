import { useCallback, useEffect, useState } from 'react';
import type { LoadState } from '../ui/ScreenStates';
import {
  patientStatusMockSource,
} from './patientStatusMock';
import type { PatientStatusSnapshot, PatientStatusSource } from './patientStatusSource';

export function usePatientStatus(
  source: PatientStatusSource = patientStatusMockSource,
) {
  const [state, setState] = useState<LoadState<PatientStatusSnapshot>>({
    status: 'loading',
  });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'content', data: await source.load() });
    } catch (reason) {
      setState({
        status: 'error',
        message:
          reason instanceof Error
            ? reason.message
            : 'No pudimos cargar tu estado actual.',
      });
    }
  }, [source]);

  useEffect(() => {
    void load();
  }, [load]);

  return { state, retry: load };
}
