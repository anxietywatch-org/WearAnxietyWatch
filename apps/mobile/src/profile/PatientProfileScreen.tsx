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
    backgroundColor: '#0D1715',
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  header: {
    marginBottom: 18,
  },
  eyebrow: {
    color: '#9FE0C8',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    color: '#F2F7F5',
    fontSize: 34,
    fontWeight: '700',
    marginTop: 8,
  },
  subtitle: {
    color: '#AEBDB8',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
  card: {
    backgroundColor: '#14221F',
    borderColor: '#24423A',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  row: {
    borderBottomColor: '#24423A',
    borderBottomWidth: 1,
    paddingVertical: 12,
  },
  label: {
    color: '#89A39B',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  value: {
    color: '#E6F0EC',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 6,
  },
});
