import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { TerminalStatusScreen } from '@/src/features/transport/TerminalStatusScreen';

export default function TerminalStatusRoute() {
  const { code } = useLocalSearchParams<{ code?: string | string[] }>();
  const terminalCode = Array.isArray(code) ? code[0] : code;

  return <TerminalStatusScreen key={terminalCode || 'missing'} terminalCode={terminalCode} />;
}
