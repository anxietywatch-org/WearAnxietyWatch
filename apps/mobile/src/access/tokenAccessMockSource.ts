import {
  normalizeToken,
  type TokenAccessResult,
  type TokenAccessSource,
} from './tokenAccessSource';

const tokenAccessMocks: Record<string, TokenAccessResult> = {
  'AW-PATI-ENT0-0001': { code: 'AW-PATI-ENT0-0001', role: 'patient' },
  'AW-CARE-GIVE-0001': { code: 'AW-CARE-GIVE-0001', role: 'caregiver' },
};

export function createTokenAccessMockSource(
  results: Record<string, TokenAccessResult> = tokenAccessMocks,
): TokenAccessSource {
  return {
    async validateToken(code) {
      const result = results[normalizeToken(code)];
      if (!result) {
        throw new Error('El token no es válido. Revisa el código e inténtalo nuevamente.');
      }
      return result;
    },
  };
}

export const tokenAccessMockSource = createTokenAccessMockSource();
