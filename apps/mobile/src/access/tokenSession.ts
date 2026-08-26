import type { TokenAccessResult } from './tokenAccessSource';

import { NativeModules } from 'react-native';

const { WearFog } = NativeModules;

export async function loadTokenSession(): Promise<TokenAccessResult | null> {
  try {
    const raw = (await WearFog.getTokenAccessSession()) || '';
    const value: unknown = JSON.parse(raw);
    return isTokenSession(value) ? value : null;
  } catch {
    return null;
  }
}

export async function saveTokenSession(session: TokenAccessResult): Promise<void> {
  await WearFog.setTokenAccessSession(JSON.stringify(session));
}

export async function clearTokenSession(): Promise<void> {
  try {
    await WearFog.clearTokenAccessSession();
  } catch {
    // The local route is cleared even when the native store is unavailable.
  }
}

function isTokenSession(value: unknown): value is TokenAccessResult {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<TokenAccessResult>;
  return Boolean(
    typeof candidate.code === 'string' &&
      (candidate.role === 'patient' || candidate.role === 'caregiver'),
  );
}
