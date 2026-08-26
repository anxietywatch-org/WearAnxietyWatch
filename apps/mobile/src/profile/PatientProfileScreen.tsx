import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard, Avatar, ListRow, SectionHeader, SecondaryButton } from '../ui/components';
import { EmptyState, ErrorState, LoadingState } from '../ui/ScreenStates';
import { colors, spacing } from '../ui/tokens';
import type { PatientProfileData, PatientProfileSource } from './patientProfileSource';
import { usePatientProfile } from './usePatientProfile';

interface PatientProfileScreenProps {
  source?: PatientProfileSource;
  onUnlink?: () => void;
  role?: 'patient' | 'caregiver';
  eyebrow?: string;
  title?: string;
  description?: string;
}

export function PatientProfileScreen({
  description,
  eyebrow = 'PACIENTE',
  source,
  onUnlink,
  role = 'patient',
  title = 'Perfil',
}: PatientProfileScreenProps) {
  const { state, retry } = usePatientProfile(source);

  if (state.status === 'loading') {
    return (
      <View style={styles.screen}>
        <ScreenHeader description={description} eyebrow={eyebrow} title={title} />
        <LoadingState text="Cargando perfil local" />
      </View>
    );
  }

  if (state.status === 'empty') {
    return (
      <View style={styles.screen}>
        <ScreenHeader description={description} eyebrow={eyebrow} title={title} />
        <EmptyState
          title="No hay perfil local disponible."
          message="Cuando exista una sesión guardada, mostraremos tus datos aquí."
        />
      </View>
    );
  }

  if (state.status === 'error') {
    return (
      <View style={styles.screen}>
        <ScreenHeader description={description} eyebrow={eyebrow} title={title} />
        <ErrorState message={state.message} onRetry={retry} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader description={description} eyebrow={eyebrow} title={title} />
      <ProfileCard onUnlink={onUnlink} profile={state.data} role={role} />
    </View>
  );
}

function ScreenHeader({
  description = 'Datos locales disponibles en este teléfono.',
  eyebrow,
  title,
}: {
  description?: string;
  eyebrow: string;
  title: string;
}) {
  return <SectionHeader description={description} eyebrow={eyebrow} title={title} />;
}

function ProfileCard({
  onUnlink,
  profile,
  role,
}: {
  onUnlink?: () => void;
  profile: PatientProfileData;
  role: 'patient' | 'caregiver';
}) {
  return (
    <View style={styles.profileSections}>
      <AppCard>
        <View style={styles.profileTop}>
          <Avatar initials={initials(profile.fullName)} />
          <View style={styles.profileIdentity}>
            <Text style={styles.profileName}>{profile.fullName || 'Tu perfil'}</Text>
            <Text style={styles.profileHint}>Información local</Text>
          </View>
        </View>
      </AppCard>
      <AppCard>
        <Text style={styles.sectionTitle}>Datos de la cuenta</Text>
        <ListRow label="Nombre" value={profile.fullName} />
        <ListRow label="Correo" value={profile.email} />
        <ListRow label="Rol" value={role === 'patient' ? 'Paciente' : 'Cuidador'} />
        <ListRow label="Plan" value={profile.planId} />
        <ListRow
          label="Correo verificado"
          value={
            profile.emailVerified === undefined
              ? undefined
              : profile.emailVerified
                ? 'Sí'
                : 'No'
          }
        />
      </AppCard>
      {onUnlink ? (
        <SecondaryButton accessibilityLabel="Desvincular" onPress={onUnlink}>
          Desvincular
        </SecondaryButton>
      ) : null}
    </View>
  );
}

function initials(fullName?: string) {
  const parts = fullName?.trim().split(/\s+/).filter(Boolean) ?? [];
  return parts.slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'AW';
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
    paddingHorizontal: spacing['2xl'],
    paddingVertical: spacing['3xl'],
  },
  profileTop: { alignItems: 'center', flexDirection: 'row', marginBottom: spacing.sm },
  profileIdentity: { marginLeft: spacing.md },
  profileName: { color: colors.primaryDark, fontSize: 18, fontWeight: '700' },
  profileHint: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
  profileSections: { gap: spacing.md },
  sectionTitle: { color: colors.primaryDark, fontSize: 16, fontWeight: '700' },
});
