import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { TicketDetailScreen } from '@/src/features/transport/TicketDetailScreen';

export default function PuvDriverTicketDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const ticketId = Array.isArray(id) ? id[0] : id || '';
  return <TicketDetailScreen key={ticketId} ticketId={ticketId} puvDriverService />;
}
