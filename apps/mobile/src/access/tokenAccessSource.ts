export type TokenRole = 'patient' | 'caregiver';

export interface TokenAccessResult {
  code: string;
  role: TokenRole;
}

export interface TokenAccessSource {
  validateToken: (code: string) => Promise<TokenAccessResult>;
}

export function normalizeToken(code: string): string {
  return code.trim().toUpperCase();
}

export function isTokenShapeValid(code: string): boolean {
  return /^AW-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalizeToken(code));
}
