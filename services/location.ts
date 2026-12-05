import * as Location from 'expo-location';
import type { LocationConfig, PermissionRequestResult } from '../types';

export const DEFAULT_LOCATION_CONFIG: LocationConfig = {
  accuracy: Location.Accuracy.Balanced,
  timeInterval: 5000,
  distanceInterval: 5,
};

export async function requestLocationPermissions(): Promise<PermissionRequestResult> {
  const { status, canAskAgain } =
    await Location.requestForegroundPermissionsAsync();

  if (status === 'granted') return 'granted';
  return canAskAgain ? 'denied' : 'blocked';
}

export async function checkLocationServices(): Promise<boolean> {
  const enabled = await Location.hasServicesEnabledAsync();
  if (!enabled) {
    throw new Error('Службы геолокации отключены. Включите GPS.');
  }
  return enabled;
}

export async function startLocationUpdates(
  onLocation: (location: Location.LocationObject) => void,
  config: LocationConfig = DEFAULT_LOCATION_CONFIG
): Promise<Location.LocationSubscription> {
  return Location.watchPositionAsync(
    {
      accuracy: config.accuracy,
      timeInterval: config.timeInterval,
      distanceInterval: config.distanceInterval,
    },
    onLocation
  );
}

export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; 
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
