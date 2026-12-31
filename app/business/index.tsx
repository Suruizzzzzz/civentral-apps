import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
export default function BusinessIndexRoute() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: Math.max(insets.bottom, 12) + 108 }]}>
      <View style={styles.content}>
        <Text style={styles.title}>Business Permits & Licensing</Text>
        <Text style={styles.sub}>Coming Soon — Business Permits Department Team</Text>
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 110 },
  content: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 30, minHeight: 300, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  title: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  sub: { fontSize: 13, color: '#64748B', textAlign: 'center' },
});
