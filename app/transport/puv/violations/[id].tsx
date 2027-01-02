import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { TicketDetailScreen } from '@/src/features/transport/TicketDetailScreen';

export default function PuvViolationDetailRoute() {
  const { id, operator } = useLocalSearchParams<{
    id?: string | string[];
    operator?: string | string[];
  }>();
  const ticketId = Array.isArray(id) ? id[0] : id || '';
  const op = Array.isArray(operator) ? operator[0] : operator || '';
  return <TicketDetailScreen ticketId={ticketId} operatorNumber={op} />;
}
