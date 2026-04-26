// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Root Layout
// Initializes Firebase auth, FCM token, notification listeners, and user location
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { initFirebaseAuth } from '../services/firebase';
import {
  registerForPushNotifications,
  addForegroundNotificationListener,
  addNotificationResponseListener,
} from '../services/notificationService';
import { updateUserLocation } from '../services/sosService';
import { STORAGE_KEYS } from '../constants/config';
import { Colors } from '../constants/theme';

export default function RootLayout() {
  useEffect(() => {
    initializeApp();
  }, []);

  async function initializeApp() {
    try {
      // ── 1. Firebase anonymous auth ─────────────────────────────────────────
      const userId = await initFirebaseAuth();
      if (userId) {
        await AsyncStorage.setItem(STORAGE_KEYS.USER_ID, userId);
      }

      // ── 2. Register for push notifications ────────────────────────────────
      const token = await registerForPushNotifications();
      if (token) {
        await AsyncStorage.setItem(STORAGE_KEYS.FCM_TOKEN, token);

        // Sync to Firestore if we have a user
        if (userId) {
          // Location will be updated on first SOS — not fetched at startup
          // to preserve battery. We just register the token.
          await updateUserLocation(userId, 0, 0, token);
        }
      }

      // ── 3. Foreground notification listener ───────────────────────────────
      const foregroundSub = addForegroundNotificationListener((notification) => {
        console.log('[Notification] Received foreground:', notification.request.content.title);
      });

      // ── 4. Tap notification handler ───────────────────────────────────────
      const tapSub = addNotificationResponseListener((response) => {
        const data = response.notification.request.content.data;
        console.log('[Notification] Tapped, data:', data);
        // Navigation can be wired here based on data.type
      });

      return () => {
        foregroundSub.remove();
        tapSub.remove();
      };
    } catch (err) {
      console.warn('[RootLayout] App init error:', err);
    }
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" backgroundColor={Colors.bg.primary} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="responder"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
});
