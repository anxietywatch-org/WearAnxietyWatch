import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EmptyState, ErrorState, LoadingState } from '../ui/ScreenStates';
import type {
  PatientProfileData,
  PatientProfileStore,
} from './patientProfileStore';
import { usePatientProfile } from './usePatientProfile';

interface PatientProfileScreenProps {
  store?: PatientProfileStore;
}

export function PatientProfileScreen({ store }: PatientProfileScreenProps) {
  const { state, retry } = usePatientProfile(store);

  if (state.status === 'loading') {
    return (
      <View style={styles.screen}>
        <ScreenHeader />
        <LoadingState text="Cargando perfil local" />
      </View>
    );
  }

  if (state.status === 'empty') {
    return (
      <View style={styles.screen}>
        <ScreenHeader />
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
        <ScreenHeader />
        <ErrorState message={state.message} onRetry={retry} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader />
      <ProfileCard profile={state.data} />
    </View>
  );
}

function ScreenHeader() {
  return (
    <View style={styles.header}>
      <Text style={styles.eyebrow}>PACIENTE</Text>
      <Text style={styles.title}>Perfil</Text>
      <Text style={styles.subtitle}>
        Datos locales disponibles en este teléfono.
      </Text>
    </View>
  );
}

function ProfileCard({ profile }: { profile: PatientProfileData }) {
  return (
    <View style={styles.card}>
      <View style={styles.profileTop}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(profile.fullName)}</Text>
        </View>
        <View style={styles.profileIdentity}>
          <Text style={styles.profileName}>{profile.fullName || 'Tu perfil'}</Text>
          <Text style={styles.profileHint}>Información local</Text>
        </View>
      </View>
      <ProfileRow label="Nombre" value={profile.fullName} />
      <ProfileRow label="Correo" value={profile.email} />
      <ProfileRow label="Plan" value={profile.planId} />
      <ProfileRow
        label="Correo verificado"
        value={
          profile.emailVerified === undefined
            ? undefined
            : profile.emailVerified
              ? 'Sí'
              : 'No'
        }
      />
    </View>
  );
}

function initials(fullName?: string) {
  const parts = fullName?.trim().split(/\s+/).filter(Boolean) ?? [];
  return parts.slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'AW';
}

function ProfileRow({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value?.trim() || 'No disponible'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#F6F8F7',
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  header: {
    marginBottom: 18,
  },
  eyebrow: {
    color: '#6F8F83',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    color: '#1F332D',
    fontSize: 34,
    fontWeight: '700',
    marginTop: 8,
  },
  subtitle: {
    color: '#667A72',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E0E9E5',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  profileTop: { alignItems: 'center', flexDirection: 'row', marginBottom: 8 },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#DDE9E4',
    borderRadius: 30,
    height: 60,
    justifyContent: 'center',
    width: 60,
  },
  avatarText: { color: '#527568', fontSize: 20, fontWeight: '800' },
  profileIdentity: { marginLeft: 12 },
  profileName: { color: '#29443B', fontSize: 18, fontWeight: '700' },
  profileHint: { color: '#7D8E87', fontSize: 13, marginTop: 3 },
  row: {
    borderBottomColor: '#E0E9E5',
    borderBottomWidth: 1,
    paddingVertical: 12,
  },
  label: {
    color: '#6F8F83',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  value: {
    color: '#29443B',
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
    marginTop: 6,
  },
});
