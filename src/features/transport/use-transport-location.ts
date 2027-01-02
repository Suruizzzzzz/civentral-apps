import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { showAppDialog } from '@/src/components/ui/AppDialog';

const LOCATION_FIX_TIMEOUT_MS = 12_000;

export interface TransportCoordinates {
  latitude: number;
  longitude: number;
}

export interface PublishedLocationCoordinates {
  latitude: number | null;
  longitude: number | null;
}

export type TransportLocationIssueKind = 'permission-denied' | 'services-disabled' | 'unavailable';

export interface TransportLocationIssue {
  kind: TransportLocationIssueKind;
  message: string;
  canOpenSettings?: boolean;
}

interface TransportLocationState {
  userLocation: TransportCoordinates | null;
  locating: boolean;
  following: boolean;
  locationError: string;
  locationIssue: TransportLocationIssue | null;
  requestLocation: () => Promise<void>;
}

function confirmForegroundLocation(purpose: string): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (accepted: boolean) => {
      if (settled) return;
      settled = true;
      resolve(accepted);
    };

    showAppDialog({
      title: 'Allow location access?',
      icon: 'info',
      tone: 'info',
      message: `Civentral uses your location to ${purpose}. Your location is not saved or tracked in the background.`,
      primaryAction: {
        label: 'Continue',
        onPress: () => finish(true),
      },
      secondaryAction: {
        label: 'Not now',
        variant: 'secondary',
        onPress: () => finish(false),
      },
      dismissable: false,
    });
  });
}

export function useTransportLocation(serviceName = 'this service'): TransportLocationState {
  const [userLocation, setUserLocation] = useState<TransportCoordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [following, setFollowing] = useState(false);
  const [locationIssue, setLocationIssue] = useState<TransportLocationIssue | null>(null);
  const locationWatch = useRef<Location.LocationSubscription | null>(null);
  const requestGeneration = useRef(0);
  const requestInProgress = useRef(false);

  const stopFollowing = useCallback(() => {
    requestGeneration.current += 1;
    locationWatch.current?.remove();
    locationWatch.current = null;
    requestInProgress.current = false;
    setFollowing(false);
    setLocating(false);
  }, []);

  useFocusEffect(useCallback(() => () => stopFollowing(), [stopFollowing]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') stopFollowing();
    });
    return () => subscription.remove();
  }, [stopFollowing]);

  const requestLocation = useCallback(async (): Promise<void> => {
    if (requestInProgress.current || locationWatch.current) return;
    requestInProgress.current = true;
    const generation = ++requestGeneration.current;
    setLocationIssue(null);

    try {
      const existingPermission = await Location.getForegroundPermissionsAsync();
      let servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!existingPermission.granted || !servicesEnabled) {
        const purpose =
          serviceName === 'Parking Areas'
            ? 'show nearby parking areas and follow your position on the map'
            : serviceName === 'PUV Terminals'
              ? 'show nearby PUV terminals and follow your position on the map'
              : `show nearby places and directions in ${serviceName}`;
        const approved = await confirmForegroundLocation(purpose);
        if (!approved || generation !== requestGeneration.current) return;
      }

      setLocating(true);
      const permission = existingPermission.granted
        ? existingPermission
        : await Location.requestForegroundPermissionsAsync();
      if (generation !== requestGeneration.current) return;

      if (!permission.granted) {
        setLocationIssue({
          kind: 'permission-denied',
          message: permission.canAskAgain
            ? 'Allow location access to show distances from you.'
            : 'Location access is off. Enable it in your device settings to show distances from you.',
          canOpenSettings: !permission.canAskAgain,
        });
        return;
      }

      servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled && Platform.OS === 'android') {
        try {
          await Location.enableNetworkProviderAsync();
          servicesEnabled = await Location.hasServicesEnabledAsync();
        } catch {
          servicesEnabled = false;
        }
      }

      if (!servicesEnabled) {
        setLocationIssue({
          kind: 'services-disabled',
          message: 'Turn on Location on your phone, then try again.',
        });
        return;
      }

      const recentPosition = await Location.getLastKnownPositionAsync({
        maxAge: 60_000,
        requiredAccuracy: 1_000,
      });
      const position = recentPosition || (await getCurrentPositionWithTimeout());
      if (generation !== requestGeneration.current) return;

      setUserLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });

      const watch = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: 2_000, distanceInterval: 10 },
        (nextPosition) => {
          if (generation !== requestGeneration.current) return;
          setUserLocation({
            latitude: nextPosition.coords.latitude,
            longitude: nextPosition.coords.longitude,
          });
          setLocationIssue(null);
        },
        () => {
          if (generation !== requestGeneration.current) return;
          stopFollowing();
          setLocationIssue({
            kind: 'unavailable',
            message: 'Live location stopped. Check your signal, then tap the location button to follow again.',
          });
        },
      );

      if (generation !== requestGeneration.current) {
        watch.remove();
        return;
      }
      locationWatch.current = watch;
      setFollowing(true);
    } catch {
      if (generation !== requestGeneration.current) return;
      setLocationIssue({
        kind: 'unavailable',
        message: 'We could not find your location. Check location services or move somewhere with a clearer signal, then try again.',
      });
    } finally {
      if (generation === requestGeneration.current) {
        requestInProgress.current = false;
        setLocating(false);
      }
    }
  }, [serviceName, stopFollowing]);

  return {
    userLocation,
    locating,
    following,
    locationError: locationIssue?.message || '',
    locationIssue,
    requestLocation,
  };
}

export function formatDistanceAway(
  userLocation: TransportCoordinates | null,
  publishedLocation: PublishedLocationCoordinates,
): string | null {
  if (!userLocation || publishedLocation.latitude === null || publishedLocation.longitude === null) {
    return null;
  }

  const kilometres = calculateDistanceKilometres(userLocation, publishedLocation);
  if (kilometres === null) {
    return null;
  }

  if (kilometres < 0.05) {
    return 'Less than 50 m away';
  }

  if (kilometres < 1) {
    return `${Math.round(kilometres * 1000)} m away`;
  }

  return `${kilometres.toFixed(kilometres < 10 ? 1 : 0)} km away`;
}

export function calculateDistanceKilometres(
  from: TransportCoordinates,
  to: PublishedLocationCoordinates,
): number | null {
  if (
    to.latitude === null ||
    to.longitude === null ||
    !Number.isFinite(from.latitude) ||
    !Number.isFinite(from.longitude) ||
    !Number.isFinite(to.latitude) ||
    !Number.isFinite(to.longitude)
  ) {
    return null;
  }

  const latitudeDelta = degreesToRadians(to.latitude - from.latitude);
  const longitudeDelta = degreesToRadians(to.longitude - from.longitude);
  const fromLatitude = degreesToRadians(from.latitude);
  const toLatitude = degreesToRadians(to.latitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(longitudeDelta / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function degreesToRadians(value: number): number {
  return value * (Math.PI / 180);
}

function getCurrentPositionWithTimeout(): Promise<Location.LocationObject> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Location request timed out.'));
    }, LOCATION_FIX_TIMEOUT_MS);

    void Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).then(
      (position) => {
        clearTimeout(timeout);
        resolve(position);
      },
      (error: unknown) => {
        clearTimeout(timeout);
        reject(error);
      },
    );
  });
}
