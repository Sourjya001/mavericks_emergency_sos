// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — useLocation Hook
// GPS with permission handling, fallback, and watch-position support
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useRef, useCallback } from 'react';
import * as Location from 'expo-location';

export type LocationState =
  | { status: 'idle' }
  | { status: 'requesting' }
  | { status: 'denied'; error: string }
  | { status: 'unavailable'; error: string }
  | { status: 'ready'; lat: number; lng: number; accuracy: number | null };

export function useLocation() {
  const [locationState, setLocationState] = useState<LocationState>({
    status: 'idle',
  });
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    setLocationState({ status: 'requesting' });

    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      setLocationState({
        status: 'denied',
        error:
          'Location permission denied. Enable it in Settings to use SOS.',
      });
      return false;
    }
    return true;
  }, []);

  /** Get a one-time current location */
  const getCurrentLocation = useCallback(async (): Promise<{
    lat: number;
    lng: number;
  } | null> => {
    const granted = await requestPermission();
    if (!granted) return null;

    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeInterval: 3000,
        distanceInterval: 0,
      });

      const coords = {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      };

      setLocationState({
        status: 'ready',
        ...coords,
        accuracy: location.coords.accuracy,
      });

      return coords;
    } catch (err: any) {
      setLocationState({
        status: 'unavailable',
        error: 'Could not get location. Make sure GPS is enabled.',
      });
      return null;
    }
  }, [requestPermission]);

  /** Start watching location continuously */
  const startWatching = useCallback(async () => {
    const granted = await requestPermission();
    if (!granted) return;

    watchRef.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 5,
      },
      (location) => {
        setLocationState({
          status: 'ready',
          lat: location.coords.latitude,
          lng: location.coords.longitude,
          accuracy: location.coords.accuracy,
        });
      }
    );
  }, [requestPermission]);

  /** Stop watching location */
  const stopWatching = useCallback(() => {
    watchRef.current?.remove();
    watchRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      watchRef.current?.remove();
    };
  }, []);

  const coords =
    locationState.status === 'ready'
      ? { lat: locationState.lat, lng: locationState.lng }
      : null;

  return {
    locationState,
    coords,
    getCurrentLocation,
    startWatching,
    stopWatching,
  };
}
