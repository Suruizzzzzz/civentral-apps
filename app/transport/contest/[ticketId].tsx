import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ContestScreen } from '@/src/features/transport/ContestScreen';

export default function ContestRoute() {
  const { ticketId, service, operator } = useLocalSearchParams<{
    ticketId?: string | string[];
    service?: string | string[];
    operator?: string | string[];
  }>();
  const id = Array.isArray(ticketId) ? ticketId[0] : ticketId || '';
  const op = Array.isArray(operator) ? operator[0] : operator;
  const svc = Array.isArray(service) ? service[0] : service;
  const resolvedService =
    svc === 'puv_driver'
      ? 'puv_driver'
      : op !== undefined
        ? 'operator'
        : 'private_driver';

  return (
    <ContestScreen
      ticketId={id}
      service={resolvedService}
      operatorNumber={op}
    />
  );
}
