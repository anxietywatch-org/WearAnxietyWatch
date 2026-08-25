import { useCallback, useEffect, useState } from 'react';
import type { LoadState } from '../ui/ScreenStates';
import {
  persistedPatientProfileStore,
  type PatientProfileData,
  type PatientProfileStore,
} from './patientProfileStore';

export function usePatientProfile(
  store: PatientProfileStore = persistedPatientProfileStore,
) {
  const [state, setState] = useState<LoadState<PatientProfileData>>({
    status: 'loading',
  });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const profile = await store.load();
      setState(profile ? { status: 'content', data: profile } : { status: 'empty' });
    } catch (reason) {
      setState({
        status: 'error',
        message:
          reason instanceof Error
            ? reason.message
            : 'No pudimos cargar tu perfil local.',
      });
    }
  }, [store]);

  useEffect(() => {
    void load();
  }, [load]);

  return { state, retry: load };
}
