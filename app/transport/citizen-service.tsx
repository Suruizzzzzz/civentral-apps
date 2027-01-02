import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { CitizenComplaintsScreen } from '@/src/features/transport/CitizenComplaintsScreen';
import { CitizenVerificationScreen } from '@/src/features/transport/CitizenVerificationScreen';
import { ComplaintNotificationDetailsScreen } from '@/src/features/transport/ComplaintNotificationDetailsScreen';
import { ParkingAreasScreen } from '@/src/features/transport/ParkingAreasScreen';
import { RoutesAndTerminalsScreen } from '@/src/features/transport/RoutesAndTerminalsScreen';

export default function CitizenServiceRoute() {
  const { service, complaint, fromNotification } = useLocalSearchParams<{
    service?: string | string[];
    complaint?: string | string[];
    fromNotification?: string;
  }>();
  const requestedService = Array.isArray(service) ? service[0] : service;
  const selectedComplaint = Array.isArray(complaint) ? complaint[0] : complaint;

  if (requestedService === 'complaints' && fromNotification === '1') {
    return <ComplaintNotificationDetailsScreen complaintId={selectedComplaint || ''} />;
  }
  if (requestedService === 'complaints') {
    return <CitizenComplaintsScreen complaintId={selectedComplaint} />;
  }
  if (requestedService === 'routes') {
    return <RoutesAndTerminalsScreen />;
  }
  if (requestedService === 'parking') {
    return <ParkingAreasScreen />;
  }
  return <CitizenVerificationScreen />;
}
