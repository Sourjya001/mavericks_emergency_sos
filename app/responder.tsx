// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Responder Modal Screen
// Full screen incoming alert to accept/decline responding to an SOS
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Vibration,
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadow } from '../constants/theme';
import { respondToSos } from '../services/sosService';
import { useLocation } from '../hooks/useLocation';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/config';

export default function ResponderScreen() {
  const router = useRouter();
  const { eventId, lat, lng, mapsLink, distanceM } = useLocalSearchParams();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const { coords } = useLocation();

  useEffect(() => {
    // Urgent vibration pattern for incoming SOS
    Vibration.vibrate([1000, 500, 1000, 500, 1000], true);

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.1, duration: 500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    );
    pulse.start();

    return () => {
      Vibration.cancel();
      pulse.stop();
    };
  }, []);

  const handleAccept = async () => {
    Vibration.cancel();
    try {
      const userId = await AsyncStorage.getItem(STORAGE_KEYS.USER_ID);
      if (userId && coords && eventId) {
        await respondToSos(eventId as string, userId, coords.lat, coords.lng);
      }
      
      if (mapsLink) {
        Linking.openURL(mapsLink as string);
      }
    } catch (err) {
      console.warn('Responder error:', err);
    }
    router.back();
  };

  const handleDecline = () => {
    Vibration.cancel();
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.topSection}>
        <Animated.View style={[styles.alertIconWrapper, { transform: [{ scale: pulseAnim }] }]}>
          <Ionicons name="warning" size={64} color="#fff" />
        </Animated.View>
        <Text style={styles.title}>EMERGENCY NEARBY</Text>
        <Text style={styles.distanceText}>
          {distanceM ? `${distanceM}m away` : 'Less than 400m away'}
        </Text>
        <Text style={styles.subtitle}>
          Someone needs immediate help in your vicinity.
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={[styles.btn, styles.declineBtn]} onPress={handleDecline}>
          <Text style={styles.declineBtnText}>I Cannot Help</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.btn, styles.acceptBtn]} onPress={handleAccept}>
          <Ionicons name="navigate" size={20} color="#fff" />
          <Text style={styles.acceptBtnText}>I'm Responding (Open Map)</Text>
        </TouchableOpacity>
      </View>
      
      <Text style={styles.safetyNote}>
        Only respond if it is safe for you to do so. Your safety comes first.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    justifyContent: 'space-between',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  topSection: {
    alignItems: 'center',
    gap: 16,
    marginTop: 40,
  },
  alertIconWrapper: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.sos.red,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    ...Shadow.sos,
  },
  title: {
    color: Colors.sos.red,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
  },
  distanceText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.text.secondary,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  actions: {
    gap: 16,
  },
  btn: {
    paddingVertical: 18,
    borderRadius: Radius.lg,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  declineBtn: {
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  declineBtnText: {
    color: Colors.text.secondary,
    fontSize: 16,
    fontWeight: '600',
  },
  acceptBtn: {
    backgroundColor: Colors.status.online,
  },
  acceptBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  safetyNote: {
    color: Colors.text.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 20,
  },
});
