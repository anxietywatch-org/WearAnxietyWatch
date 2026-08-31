import { useCallback, useState } from 'react';
import { tokenAccessMockSource } from './tokenAccessMockSource';
import {
  isTokenShapeValid,
  normalizeToken,
  type TokenAccessResult,
  type TokenAccessSource,
} from './tokenAccessSource';

type TokenAccessState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'invalid'; message: string }
  | { status: 'success'; result: TokenAccessResult };

export function useTokenAccess(source: TokenAccessSource = tokenAccessMockSource) {
  const [state, setState] = useState<TokenAccessState>({ status: 'idle' });

  const validate = useCallback(async (code: string) => {
    const normalized = normalizeToken(code);
    if (!normalized) {
      setState({ status: 'invalid', message: 'Escribe tu token de vinculación para continuar.' });
      return;
    }
    if (!isTokenShapeValid(normalized)) {
      setState({ status: 'invalid', message: 'Usa el formato AW-XXXX-XXXX-XXXX.' });
      return;
    }

    setState({ status: 'loading' });
    try {
      setState({ status: 'success', result: await source.validateToken(normalized) });
    } catch (reason) {
      setState({
        status: 'invalid',
        message: reason instanceof Error ? reason.message : 'No pudimos validar el token.',
      });
    }
  }, [source]);

  const reset = useCallback(() => setState({ status: 'idle' }), []);

  return { isTokenShapeValid, reset, state, validate };
}
