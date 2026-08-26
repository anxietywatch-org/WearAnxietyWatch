export interface PatientProfileData {
  fullName?: string;
  email?: string;
  planId?: string;
  avatarUrl?: string | null;
  emailVerified?: boolean;
}

export interface PatientProfileSource {
  load: () => Promise<PatientProfileData | null>;
}
