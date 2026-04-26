// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — SOSButton Component
// Pulsing animated red button — the heart of the app
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  View,
  ActivityIndicator,
} from 'react-native';
import { Colors, Shadow } from '../constants/theme';
import { SosStatus } from '../hooks/useSOS';

interface SOSButtonProps {
  onPress: () => void;
  status: SosStatus;
  isActive: boolean;
}

const STATUS_LABELS: Record<SosStatus, string> = {
  idle: 'TAP FOR SOS',
  getting_location: 'Getting Location...',
  sending_sms: 'Sending SMS...',
  uploading: 'Alerting Nearby...',
  active: 'SOS ACTIVE',
  error: 'ERROR — Tap to Retry',
};

export function SOSButton({ onPress, status, isActive }: SOSButtonProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const ring1 = useRef(new Animated.Value(0.5)).current;
  const ring2 = useRef(new Animated.Value(0.5)).current;
  const ring3 = useRef(new Animated.Value(0.5)).current;

  // Idle subtle pulse
  useEffect(() => {
    if (!isActive) {
      const idlePulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.03, duration: 1200, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
        ])
      );
      idlePulse.start();
      return () => idlePulse.stop();
    }
  }, [isActive, pulseAnim]);

  // Active SOS ripple rings
  useEffect(() => {
    if (isActive) {
      const ringAnimation = (anim: Animated.Value, delay: number) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.parallel([
              Animated.timing(anim, { toValue: 1.6, duration: 1500, useNativeDriver: true }),
            ]),
            Animated.timing(anim, { toValue: 0.5, duration: 0, useNativeDriver: true }),
          ])
        );

      const r1 = ringAnimation(ring1, 0);
      const r2 = ringAnimation(ring2, 500);
      const r3 = ringAnimation(ring3, 1000);

      r1.start(); r2.start(); r3.start();
      return () => { r1.stop(); r2.stop(); r3.stop(); };
    } else {
      ring1.setValue(0.5);
      ring2.setValue(0.5);
      ring3.setValue(0.5);
    }
  }, [isActive, ring1, ring2, ring3]);

  const isLoading =
    status === 'getting_location' ||
    status === 'sending_sms' ||
    status === 'uploading';

  const buttonColor = isActive
    ? Colors.sos.redDark
    : status === 'error'
    ? Colors.status.warning
    : Colors.sos.red;

  return (
    <View style={styles.container}>
      {/* Ripple rings (active state) */}
      {isActive && (
        <>
          <Animated.View
            style={[
              styles.ring,
              { transform: [{ scale: ring1 }], opacity: ring1.interpolate({ inputRange: [0.5, 1.6], outputRange: [0.6, 0] }) },
            ]}
          />
          <Animated.View
            style={[
              styles.ring,
              { transform: [{ scale: ring2 }], opacity: ring2.interpolate({ inputRange: [0.5, 1.6], outputRange: [0.4, 0] }) },
            ]}
          />
          <Animated.View
            style={[
              styles.ring,
              { transform: [{ scale: ring3 }], opacity: ring3.interpolate({ inputRange: [0.5, 1.6], outputRange: [0.2, 0] }) },
            ]}
          />
        </>
      )}

      {/* Main button */}
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: buttonColor }, Shadow.sos]}
          onPress={onPress}
          activeOpacity={0.85}
          disabled={isLoading}
          accessibilityLabel="Emergency SOS button"
          accessibilityRole="button"
        >
          {/* Inner circle decoration */}
          <View style={styles.innerCircle}>
            {isLoading ? (
              <ActivityIndicator size="large" color="#fff" />
            ) : (
              <Text style={styles.sosText}>SOS</Text>
            )}
          </View>
        </TouchableOpacity>
      </Animated.View>

      {/* Status label */}
      <Text style={[styles.statusLabel, isActive && styles.statusLabelActive]}>
        {STATUS_LABELS[status]}
      </Text>

      {isActive && (
        <Text style={styles.activeHint}>
          Shake phone or hold for 3s to cancel
        </Text>
      )}
    </View>
  );
}

const BUTTON_SIZE = 200;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: BUTTON_SIZE * 2,
    height: BUTTON_SIZE * 2,
  },
  ring: {
    position: 'absolute',
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    borderWidth: 2,
    borderColor: Colors.sos.red,
    backgroundColor: Colors.sos.redPulse,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerCircle: {
    width: BUTTON_SIZE - 24,
    height: BUTTON_SIZE - 24,
    borderRadius: (BUTTON_SIZE - 24) / 2,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosText: {
    fontSize: 48,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 6,
  },
  statusLabel: {
    marginTop: 24,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text.secondary,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  statusLabelActive: {
    color: Colors.sos.red,
  },
  activeHint: {
    marginTop: 8,
    fontSize: 11,
    color: Colors.text.muted,
    textAlign: 'center',
  },
});
