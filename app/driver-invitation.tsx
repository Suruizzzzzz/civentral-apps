import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { DriverInvitationScreen } from '@/src/features/auth/DriverInvitationScreen';

export default function DriverInvitationRoute() {
  const params = useLocalSearchParams<{ invitation_id?: string; token?: string }>();
  return <DriverInvitationScreen key={params.invitation_id ?? 'invalid'} />;
}
