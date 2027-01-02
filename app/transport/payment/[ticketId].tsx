import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { PaymentScreen } from '@/src/features/transport/PaymentScreen';

export default function PaymentRoute() {
  const { ticketId, service, operator } = useLocalSearchParams<{
    ticketId?: string | string[];
    service?: string | string[];
    operator?: string | string[];
  }>();
  const id = Array.isArray(ticketId) ? ticketId[0] : ticketId || '';
  const op = Array.isArray(operator) ? operator[0] : operator;
  const svc = Array.isArray(service) ? service[0] : service;

  return (
    <PaymentScreen
      ticketId={id}
      operatorNumber={op}
      puvDriverService={svc === 'puv_driver'}
    />
  );
}
