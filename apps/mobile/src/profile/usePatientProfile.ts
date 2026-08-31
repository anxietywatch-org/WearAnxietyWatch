import { useCallback, useEffect, useState } from 'react';
import type { LoadState } from '../ui/ScreenStates';
import {
  persistedPatientProfileSource,
} from './patientProfileStore';
import type { PatientProfileData, PatientProfileSource } from './patientProfileSource';

export function usePatientProfile(
  source: PatientProfileSource = persistedPatientProfileSource,
) {
  const [state, setState] = useState<LoadState<PatientProfileData>>({
    status: 'loading',
  });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const profile = await source.load();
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
  }, [source]);

  useEffect(() => {
    void load();
  }, [load]);

  return { state, retry: load };
}
