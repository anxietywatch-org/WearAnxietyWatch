import { NativeModules } from 'react-native';
import type { AuthResult } from '../fog/types';
import type { PatientProfileSource } from './patientProfileSource';

export type { PatientProfileData, PatientProfileSource } from './patientProfileSource';

export const persistedPatientProfileSource: PatientProfileSource = {
  async load() {
    let raw = '';
    try {
      raw = (await NativeModules.WearFog.getAuth()) || '';
    } catch {
      return null;
    }

    let auth: AuthResult;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isPersistedAuth(parsed)) return null;
      auth = parsed;
    } catch {
      return null;
    }

    return {
      fullName: auth.user.fullName,
      email: auth.user.email,
      planId: auth.user.planId,
      avatarUrl: auth.user.avatarUrl,
      emailVerified: auth.user.emailVerified,
    };
  },
};

function isPersistedAuth(value: unknown): value is AuthResult {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AuthResult>;
  return Boolean(candidate.token && candidate.user?.id && candidate.user?.email);
}
