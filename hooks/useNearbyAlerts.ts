// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — useNearbyAlerts Hook
// Real-time Firestore listener for active SOS events
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  where,
  onSnapshot,
  Timestamp,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from '../services/firebase';
import { isSosNearby } from '../services/sosService';
import { NEARBY_RADIUS_M } from '../constants/config';

export interface NearbyAlert {
  id: string;
  userId: string;
  lat: number;
  lng: number;
  timestamp: number; // ms
  status: 'active' | 'resolved';
  escalationLevel: 1 | 2;
  responders: string[];
  mapsLink: string;
  distanceM?: number;
}

interface UseNearbyAlertsOptions {
  userLat?: number;
  userLng?: number;
  radiusM?: number;
  enabled?: boolean;
}

export function useNearbyAlerts({
  userLat,
  userLng,
  radiusM = NEARBY_RADIUS_M,
  enabled = true,
}: UseNearbyAlertsOptions) {
  const [alerts, setAlerts] = useState<NearbyAlert[]>([]);
  const [allActiveAlerts, setAllActiveAlerts] = useState<NearbyAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    setLoading(true);
    setError(null);

    const q = query(
      collection(db, 'sos_events'),
      where('status', '==', 'active'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const events: NearbyAlert[] = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            userId: data.userId,
            lat: data.lat,
            lng: data.lng,
            timestamp:
              data.timestamp instanceof Timestamp
                ? data.timestamp.toMillis()
                : Date.now(),
            status: data.status,
            escalationLevel: data.escalationLevel ?? 1,
            responders: data.responders ?? [],
            mapsLink: data.mapsLink ?? `https://maps.google.com/?q=${data.lat},${data.lng}`,
          };
        });

        setAllActiveAlerts(events);

        // Filter to nearby if user location is known
        if (userLat !== undefined && userLng !== undefined) {
          const nearby = events
            .map((e) => ({
              ...e,
              distanceM: Math.round(
                // haversine inline
                (() => {
                  const R = 6_371_000;
                  const toRad = (d: number) => (d * Math.PI) / 180;
                  const dLat = toRad(e.lat - userLat);
                  const dLng = toRad(e.lng - userLng);
                  const a =
                    Math.sin(dLat / 2) ** 2 +
                    Math.cos(toRad(userLat)) *
                      Math.cos(toRad(e.lat)) *
                      Math.sin(dLng / 2) ** 2;
                  return R * 2 * Math.asin(Math.sqrt(a));
                })()
              ),
            }))
            .filter((e) => e.distanceM <= radiusM)
            .sort((a, b) => (a.distanceM ?? 0) - (b.distanceM ?? 0));

          setAlerts(nearby);
        } else {
          setAlerts(events);
        }

        setLoading(false);
      },
      (err) => {
        console.warn('[useNearbyAlerts] Listener error:', err);
        setError('Could not load nearby alerts.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [enabled, userLat, userLng, radiusM]);

  return { alerts, allActiveAlerts, loading, error };
}
