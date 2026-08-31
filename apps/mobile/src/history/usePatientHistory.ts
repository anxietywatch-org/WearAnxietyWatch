import { useCallback, useEffect, useState } from 'react';
import type { LoadState } from '../ui/ScreenStates';
import {
  patientHistoryMockSource,
} from './patientHistoryMock';
import type { PatientHistoryRecord, PatientHistorySource } from './patientHistorySource';

export function usePatientHistory(
  source: PatientHistorySource = patientHistoryMockSource,
) {
  const [state, setState] = useState<LoadState<PatientHistoryRecord[]>>({
    status: 'loading',
  });

  const load = useCallback(
    async (refreshing = false) => {
      if (refreshing) {
        setState(current =>
          current.status === 'content'
            ? { ...current, refreshing: true }
            : current,
        );
      } else {
        setState({ status: 'loading' });
      }

      try {
        const records = await source.load();
        setState(
          records.length > 0
            ? { status: 'content', data: records, refreshing: false }
            : { status: 'empty' },
        );
      } catch (reason) {
        setState({
          status: 'error',
          message:
            reason instanceof Error
              ? reason.message
              : 'No pudimos cargar tu historial. Intenta nuevamente.',
        });
      }
    },
    [source],
  );

  useEffect(() => {
    void load();
  }, [load]);

  return {
    state,
    refresh: () => load(true),
    retry: () => load(),
  };
}
