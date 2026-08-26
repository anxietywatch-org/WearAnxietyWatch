import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';
import { CaregiverExperience } from './src/caregiver/CaregiverExperience';
import { TokenEntryScreen } from './src/access/TokenEntryScreen';
import {
  clearTokenSession,
  loadTokenSession,
  saveTokenSession,
} from './src/access/tokenSession';
import type { TokenAccessResult } from './src/access/tokenAccessSource';
import { fogNode } from './src/fog/fogNode';
import type { FogNodeState } from './src/fog/fogNode';
import { PatientExperience } from './src/patient/PatientExperience';
import { AppScreen } from './src/ui/AppScreen';

function App() {
  const [experience, setExperience] = useState<TokenAccessResult | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [, setFogState] = useState<FogNodeState | null>(null);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = fogNode.subscribe(next => {
      if (mounted) setFogState(next);
    });
    void fogNode.start();
    void loadTokenSession().then(session => {
      if (!mounted) return;
      setExperience(session);
      setRestoring(false);
    });
    return () => {
      mounted = false;
      unsubscribe();
      fogNode.stop();
    };
  }, []);

  async function handleTokenSuccess(result: TokenAccessResult) {
    await saveTokenSession(result);
    setExperience(result);
  }

  async function handleExit() {
    await clearTokenSession();
    setExperience(null);
  }

  if (restoring) {
    return (
      <View style={styles.loadingScreen}>
        <StatusBar backgroundColor="#F6F8F7" barStyle="dark-content" translucent={false} />
        <ActivityIndicator color="#6F8F83" size="large" />
        <Text style={styles.loadingText}>Preparando tu espacio seguro…</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar backgroundColor="#F6F8F7" barStyle="dark-content" translucent={false} />
      <AppScreen>
        {!experience ? <TokenEntryScreen onSuccess={handleTokenSuccess} /> : null}
        {experience?.role === 'patient' ? <PatientExperience onBack={handleExit} /> : null}
        {experience?.role === 'caregiver' ? <CaregiverExperience onExit={handleExit} /> : null}
      </AppScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#F6F8F7', flex: 1 },
  loadingScreen: {
    alignItems: 'center',
    backgroundColor: '#F6F8F7',
    flex: 1,
    justifyContent: 'center',
  },
  loadingText: { color: '#667A72', fontSize: 15, marginTop: 14 },
});

export default App;
