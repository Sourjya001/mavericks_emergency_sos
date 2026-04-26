// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Emergency Profile Store
// Saves personal emergency info locally + syncs to Firestore
// ─────────────────────────────────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/config';

export interface EmergencyProfile {
  name: string;
  phone?: string;
  bloodGroup: string;
  medicalInfo?: string;
  allergies?: string;
  emergencyNote?: string;
}

export const BLOOD_GROUPS = [
  'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown',
];

export async function getProfile(): Promise<EmergencyProfile | null> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.PROFILE);
    return json ? (JSON.parse(json) as EmergencyProfile) : null;
  } catch {
    return null;
  }
}

export async function saveProfile(profile: EmergencyProfile): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
}

export async function getUserId(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(STORAGE_KEYS.USER_ID);
  } catch {
    return null;
  }
}

export async function setUserId(uid: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.USER_ID, uid);
}
