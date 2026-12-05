import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import {
  requestLocationPermissions,
  checkLocationServices,
  startLocationUpdates,
  calculateDistance,
} from '../services/location';
import {
  requestNotificationPermissions,
  NotificationManager,
  PROXIMITY_THRESHOLD,
} from '../services/notifications';
import type { LocationState, MapMarkerData } from '../types';


interface ProximityTrackingResult extends LocationState {
  notificationsEnabled: boolean;
}

export function useProximityTracking(markers: MapMarkerData[]): ProximityTrackingResult {
  const [state, setState] = useState<LocationState>({
    location: null,
    errorMsg: null,
  });
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const markersRef = useRef<MapMarkerData[]>(markers);
  useEffect(() => {
    markersRef.current = markers;
  }, [markers]);

  const notificationManager = useRef(new NotificationManager()).current;

  useEffect(() => {
  let cancelled = false;
  let subscription: Location.LocationSubscription | null = null;
  let servicesTimer: ReturnType<typeof setInterval> | null = null;

  const checkProximity = (
    userLocation: Location.LocationObject,
    markerList: MapMarkerData[]
  ) => {
    const { latitude, longitude } = userLocation.coords;

    markerList.forEach((marker) => {
      const distance = calculateDistance(
        latitude,
        longitude,
        marker.latitude,
        marker.longitude
      );

      if (distance <= PROXIMITY_THRESHOLD) {
        notificationManager.showNotification(marker);
      } else {
        notificationManager.removeNotification(marker.id);
      }
    });
  };

  const handleLocation = (loc: Location.LocationObject) => {
    if (cancelled) return;
    setState({ location: loc, errorMsg: null });
    checkProximity(loc, markersRef.current);
  };

  const startSubscription = async () => {
    subscription = await startLocationUpdates(handleLocation);
  };

  const stopSubscription = () => {
    subscription?.remove();
    subscription = null;
  };

  const setup = async () => {
    try {
      const locStatus = await requestLocationPermissions();
      if (cancelled) return;

      if (locStatus !== 'granted') {
        setState({
          location: null,
          errorMsg:
            locStatus === 'blocked'
              ? 'Доступ к геолокации запрещён навсегда. Включите его в настройках системы.'
              : 'Доступ к местоположению не разрешён',
        });
        return;
      }

      const notifStatus = await requestNotificationPermissions();
      if (cancelled) return;
      setNotificationsEnabled(notifStatus === 'granted');

      await checkLocationServices();
      if (cancelled) return;

      await startSubscription();
      if (cancelled) return;

      servicesTimer = setInterval(async () => {
        if (cancelled) return;

        try {
          const enabled = await Location.hasServicesEnabledAsync();

          if (!enabled) {
            if (subscription) {
              stopSubscription();
              notificationManager.clearAll();
              setState({
                location: null,
                errorMsg:
                  'Службы геолокации отключены. Включите их, чтобы продолжить.',
              });
            }
          } else if (!subscription) {
            await startSubscription();
            if (cancelled) return;
            setState((prev) => ({ ...prev, errorMsg: null }));
          }
        } catch {
          console.warn('Проверка служб геолокации не удалась:', error);
        }
      }, 5000);
    } catch (error: unknown) {
      if (cancelled) return;
      setState((prev) => ({
        ...prev,
        errorMsg:
          error instanceof Error ? error.message : 'Ошибка геолокации',
      }));
    }
  };

  setup();

  return () => {
    cancelled = true;
    if (servicesTimer) clearInterval(servicesTimer);
    stopSubscription();
    notificationManager.clearAll();
  };
}, []);


  return { ...state, notificationsEnabled };
}
