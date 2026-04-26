// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — useSOS Hook (Master SOS Orchestrator)
// Coordinates: GPS → SMS (offline) → Firestore → Cloud Function → FCM
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useCallback, useRef } from 'react';
import { Vibration, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import NetInfo from '@react-native-community/netinfo';

import { useLocation } from './useLocation';
import { buildSosMessage, sendSosSMS } from '../services/smsService';
import { triggerSosEvent, updateUserLocation } from '../services/sosService';
import { showLocalNotification } from '../services/notificationService';
import { getPhoneNumbers } from '../store/contactsStore';
import { getProfile } from '../store/profileStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, MIN_CONTACTS_REQUIRED, ESCALATION_DELAY_MS } from '../constants/config';

export type SosStatus =
  | 'idle'
  | 'getting_location'
  | 'sending_sms'
  | 'uploading'
  | 'active'
  | 'error';

export interface SosResult {
  success: boolean;
  smsSent: boolean;
  onlineSent: boolean;
  eventId?: string;
  lat?: number;
  lng?: number;
  error?: string;
}

export function useSOS() {
  const [status, setStatus] = useState<SosStatus>('idle');
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [activeCoords, setActiveCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isSosActive, setIsSosActive] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const escalationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { getCurrentLocation } = useLocation();

  /** Start audio recording (evidence) */
  const startRecording = useCallback(async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: false,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      console.log('[SOS] Audio recording started');
    } catch (err) {
      console.warn('[SOS] Audio recording failed:', err);
    }
  }, []);

  /** Stop and save recording */
  const stopRecording = useCallback(async () => {
    if (!recordingRef.current) return;
    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      console.log('[SOS] Recording saved at:', uri);
      recordingRef.current = null;
    } catch (err) {
      console.warn('[SOS] Stop recording failed:', err);
    }
  }, []);

  /** Main SOS trigger */
  const triggerSOS = useCallback(async (): Promise<SosResult> => {
    if (isSosActive) {
      return { success: false, smsSent: false, onlineSent: false, error: 'SOS already active' };
    }

    // Check contacts
    const phoneNumbers = await getPhoneNumbers();
    if (phoneNumbers.length < MIN_CONTACTS_REQUIRED) {
      Alert.alert(
        '⚠️ No Emergency Contacts',
        'Please add at least one emergency contact before using SOS.',
        [{ text: 'Add Contacts', style: 'default' }]
      );
      return { success: false, smsSent: false, onlineSent: false, error: 'No contacts' };
    }

    // Vibrate SOS pattern: ... --- ...
    Vibration.vibrate([100, 100, 100, 100, 100, 300, 300, 300, 300, 100, 100, 100, 100]);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    setIsSosActive(true);
    setStatus('getting_location');

    // ── Step 1: Get GPS location ──────────────────────────────────────────────
    const coords = await getCurrentLocation();
    const lat = coords?.lat ?? 0;
    const lng = coords?.lng ?? 0;

    if (coords) {
      setActiveCoords(coords);
    }

    // ── Step 2: Load profile ──────────────────────────────────────────────────
    const profile = await getProfile();

    // ── Step 3: Send SMS (works OFFLINE) ─────────────────────────────────────
    setStatus('sending_sms');
    const smsBody = buildSosMessage(lat, lng, profile?.name, profile?.bloodGroup, profile?.medicalInfo);
    const smsResult = await sendSosSMS(phoneNumbers, smsBody);
    console.log('[SOS] SMS result:', smsResult);

    // ── Step 4: Start audio recording ─────────────────────────────────────────
    await startRecording();

    // ── Step 5: Online path (Firebase) ────────────────────────────────────────
    let eventId: string | null = null;
    let onlineSent = false;

    const netState = await NetInfo.fetch();
    const isOnline = netState.isConnected && netState.isInternetReachable;

    if (isOnline && coords) {
      setStatus('uploading');
      try {
        const userId = await AsyncStorage.getItem(STORAGE_KEYS.USER_ID);
        const fcmToken = await AsyncStorage.getItem(STORAGE_KEYS.FCM_TOKEN);

        if (userId) {
          await updateUserLocation(userId, lat, lng, fcmToken ?? '', {
            name: profile?.name,
            bloodGroup: profile?.bloodGroup,
            medicalInfo: profile?.medicalInfo,
          });

          eventId = await triggerSosEvent(userId, lat, lng);
          if (eventId) {
            setActiveEventId(eventId);
            onlineSent = true;

            // Schedule escalation check
            escalationTimerRef.current = setTimeout(async () => {
              console.log('[SOS] Auto-escalation: expanding radius to 1km');
              await showLocalNotification(
                '🚨 SOS Escalated',
                'No responders yet. Alerting users within 1km.',
                { type: 'escalation', eventId: eventId ?? undefined }
              );
            }, ESCALATION_DELAY_MS);
          }
        }
      } catch (err) {
        console.warn('[SOS] Online path failed, SMS fallback used:', err);
      }
    }

    setStatus('active');

    return {
      success: true,
      smsSent: smsResult.sent,
      onlineSent,
      eventId: eventId ?? undefined,
      lat,
      lng,
    };
  }, [isSosActive, getCurrentLocation, startRecording]);

  /** Cancel / resolve the active SOS */
  const cancelSOS = useCallback(async () => {
    Vibration.cancel();
    await stopRecording();

    if (escalationTimerRef.current) {
      clearTimeout(escalationTimerRef.current);
      escalationTimerRef.current = null;
    }

    setIsSosActive(false);
    setStatus('idle');
    setActiveEventId(null);
    setActiveCoords(null);
  }, [stopRecording]);

  return {
    status,
    isSosActive,
    activeEventId,
    activeCoords,
    triggerSOS,
    cancelSOS,
  };
}
