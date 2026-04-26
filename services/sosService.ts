// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — SOS Service (Online Path)
// Writes SOS event to Firestore → triggers Cloud Function → FCM to nearby users
// ─────────────────────────────────────────────────────────────────────────────

import {
  collection,
  addDoc,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
  getDoc,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { EARTH_RADIUS_M, NEARBY_RADIUS_M } from '../constants/config';

export interface SosEvent {
  userId: string;
  lat: number;
  lng: number;
  timestamp: Timestamp | null;
  status: 'active' | 'resolved';
  escalationLevel: 1 | 2;
  responders: string[];
  mapsLink: string;
}

export interface UserDocument {
  userId: string;
  lat: number;
  lng: number;
  fcmToken: string;
  name?: string;
  bloodGroup?: string;
  medicalInfo?: string;
  updatedAt: Timestamp | null;
}

/**
 * Write or update the current user's location in Firestore
 * Called periodically to keep location fresh for geo-queries
 */
export async function updateUserLocation(
  userId: string,
  lat: number,
  lng: number,
  fcmToken: string,
  profile?: { name?: string; bloodGroup?: string; medicalInfo?: string }
): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    await setDoc(
      userRef,
      {
        userId,
        lat,
        lng,
        fcmToken,
        updatedAt: serverTimestamp(),
        ...profile,
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('[SOS Service] updateUserLocation failed:', err);
  }
}

/**
 * Write a new SOS event to Firestore.
 * The Cloud Function `onSosTriggered` listens for onCreate and sends FCM.
 */
export async function triggerSosEvent(
  userId: string,
  lat: number,
  lng: number
): Promise<string | null> {
  try {
    const mapsLink = `https://maps.google.com/?q=${lat},${lng}`;

    const sosRef = collection(db, 'sos_events');
    const docRef = await addDoc(sosRef, {
      userId,
      lat,
      lng,
      timestamp: serverTimestamp(),
      status: 'active',
      escalationLevel: 1,
      responders: [],
      mapsLink,
    } satisfies Omit<SosEvent, 'timestamp'> & { timestamp: any });

    console.log('[SOS Service] SOS event created:', docRef.id);
    return docRef.id;
  } catch (err) {
    console.error('[SOS Service] triggerSosEvent failed:', err);
    return null;
  }
}

/**
 * Mark an SOS as resolved (victim is safe)
 */
export async function resolveSosEvent(eventId: string): Promise<void> {
  try {
    const eventRef = doc(db, 'sos_events', eventId);
    await updateDoc(eventRef, { status: 'resolved' });
  } catch (err) {
    console.warn('[SOS Service] resolveSosEvent failed:', err);
  }
}

/**
 * Register as a responder on an active SOS event
 */
export async function respondToSos(
  eventId: string,
  userId: string,
  lat: number,
  lng: number
): Promise<void> {
  try {
    const responderRef = doc(db, 'sos_events', eventId, 'responders', userId);
    await setDoc(responderRef, {
      userId,
      respondedAt: serverTimestamp(),
      lat,
      lng,
    });
  } catch (err) {
    console.warn('[SOS Service] respondToSos failed:', err);
  }
}

/**
 * Haversine distance between two GPS coordinates (meters)
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.asin(Math.sqrt(a));
  return EARTH_RADIUS_M * c;
}

/**
 * Check if a SOS event is within the alert radius of current user
 */
export function isSosNearby(
  userLat: number,
  userLng: number,
  sosLat: number,
  sosLng: number,
  radiusM: number = NEARBY_RADIUS_M
): boolean {
  return haversineDistance(userLat, userLng, sosLat, sosLng) <= radiusM;
}
