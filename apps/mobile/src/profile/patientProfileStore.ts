import { NativeModules } from 'react-native';
import type { AuthResult } from '../fog/types';

export interface PatientProfileData {
  fullName?: string;
  email?: string;
  planId?: string;
  avatarUrl?: string | null;
  emailVerified?: boolean;
}

export interface PatientProfileStore {
  load: () => Promise<PatientProfileData | null>;
}

export const persistedPatientProfileStore: PatientProfileStore = {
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
