export type TokenRole = 'patient' | 'caregiver';

export interface TokenAccessResult {
  code: string;
  role: TokenRole;
}

export interface TokenAccessSource {
  validateToken: (code: string) => Promise<TokenAccessResult>;
}

export const tokenAccessMocks: Record<string, TokenAccessResult> = {
  'AW-PATI-ENT0-0001': { code: 'AW-PATI-ENT0-0001', role: 'patient' },
  'AW-CARE-GIVE-0001': { code: 'AW-CARE-GIVE-0001', role: 'caregiver' },
};

export function createTokenAccessMockSource(
  results: Record<string, TokenAccessResult> = tokenAccessMocks,
): TokenAccessSource {
  return {
    async validateToken(code) {
      const normalized = normalizeToken(code);
      const result = results[normalized];
      if (!result) {
        throw new Error('El token no es válido. Revisa el código e inténtalo nuevamente.');
      }
      return result;
    },
  };
}

export const tokenAccessMockSource = createTokenAccessMockSource();

export function normalizeToken(code: string): string {
  return code.trim().toUpperCase();
}

export function isTokenShapeValid(code: string): boolean {
  return /^AW-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalizeToken(code));
}
