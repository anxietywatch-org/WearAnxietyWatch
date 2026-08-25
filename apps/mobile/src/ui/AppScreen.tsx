import React from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';

interface AppScreenProps {
  children: React.ReactNode;
}

export function AppScreen({ children }: AppScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#F6F8F7',
    borderTopColor: '#E7EFEC',
    borderTopWidth: StyleSheet.hairlineWidth,
    flex: 1,
  },
  content: {
    flex: 1,
    paddingTop: 8,
  },
});
