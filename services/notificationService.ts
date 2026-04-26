// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Notification Service
// Registers FCM token, handles incoming push notifications
// ─────────────────────────────────────────────────────────────────────────────

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

export interface NotificationData {
  type?: 'sos_nearby' | 'sos_contact' | 'escalation';
  eventId?: string;
  lat?: string;
  lng?: string;
  mapsLink?: string;
}

// Configure notification display behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Request notification permissions and return FCM Expo push token
 * Returns null if permission is denied or device is not physical
 */
export async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) {
    console.warn('[Notifications] Must use physical device for push notifications');
    return null;
  }

  if (Platform.OS !== 'android') {
    console.warn('[Notifications] Android only for this build');
    return null;
  }

  // Create notification channel for Android
  await Notifications.setNotificationChannelAsync('sos-alerts', {
    name: 'SOS Emergency Alerts',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FF2D55',
    sound: 'default',
    enableLights: true,
    enableVibrate: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: true,
  });

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('[Notifications] Permission denied');
    return null;
  }

  try {
    // Get Expo push token (works with Expo's FCM gateway)
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    });
    return tokenData.data;
  } catch (err) {
    console.warn('[Notifications] Could not get push token:', err);
    return null;
  }
}

/**
 * Add listener for notifications received while app is foregrounded
 */
export function addForegroundNotificationListener(
  onNotification: (notification: Notifications.Notification) => void
): Notifications.Subscription {
  return Notifications.addNotificationReceivedListener(onNotification);
}

/**
 * Add listener for when user taps a notification
 */
export function addNotificationResponseListener(
  onResponse: (response: Notifications.NotificationResponse) => void
): Notifications.Subscription {
  return Notifications.addNotificationResponseReceivedListener(onResponse);
}

/**
 * Schedule a local notification (used as fallback / demo)
 */
export async function showLocalNotification(
  title: string,
  body: string,
  data?: NotificationData
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: data ?? {},
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
      color: '#FF2D55',
    },
    trigger: null, // immediate
  });
}
