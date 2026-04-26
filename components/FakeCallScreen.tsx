// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — FakeCallScreen Component
// Simulates an incoming call to help someone in a dangerous situation
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Modal,
  Vibration,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius } from '../constants/theme';

interface FakeCallScreenProps {
  visible: boolean;
  callerName?: string;
  onDismiss: () => void;
}

export function FakeCallScreen({
  visible,
  callerName = 'Mom',
  onDismiss,
}: FakeCallScreenProps) {
  const [callState, setCallState] = useState<'ringing' | 'answered'>('ringing');
  const [duration, setDuration] = useState(0);
  const ringPulse = useRef(new Animated.Value(1)).current;
  const avatarPulse = useRef(new Animated.Value(0.9)).current;
  const durationRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    if (visible) {
      setCallState('ringing');
      setDuration(0);

      // Ring vibration pattern
      Vibration.vibrate([500, 1000, 500, 1000, 500], true);

      // Ring pulse animation
      const ring = Animated.loop(
        Animated.sequence([
          Animated.timing(ringPulse, { toValue: 1.15, duration: 600, useNativeDriver: true }),
          Animated.timing(ringPulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      ring.start();

      return () => {
        ring.stop();
        Vibration.cancel();
      };
    }
  }, [visible]);

  useEffect(() => {
    if (callState === 'answered') {
      Vibration.cancel();
      durationRef.current = setInterval(() => {
        setDuration((d) => d + 1);
      }, 1000);
      return () => clearInterval(durationRef.current);
    }
  }, [callState]);

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const handleAnswer = () => setCallState('answered');

  const handleDecline = () => {
    Vibration.cancel();
    clearInterval(durationRef.current);
    onDismiss();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        {/* Background gradient effect */}
        <View style={styles.topSection}>
          <Text style={styles.callType}>
            {callState === 'ringing' ? 'Incoming Call' : 'On Call'}
          </Text>

          {/* Avatar */}
          <Animated.View
            style={[styles.avatarOuter, { transform: [{ scale: ringPulse }] }]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {callerName.charAt(0).toUpperCase()}
              </Text>
            </View>
          </Animated.View>

          <Text style={styles.callerName}>{callerName}</Text>
          <Text style={styles.callerSub}>
            {callState === 'ringing'
              ? 'Mobile'
              : formatDuration(duration)}
          </Text>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          {callState === 'ringing' ? (
            <View style={styles.callActions}>
              {/* Decline */}
              <View style={styles.callActionWrapper}>
                <TouchableOpacity
                  style={[styles.callBtn, styles.declineBtn]}
                  onPress={handleDecline}
                >
                  <Ionicons name="call" size={28} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
                </TouchableOpacity>
                <Text style={styles.callBtnLabel}>Decline</Text>
              </View>

              {/* Answer */}
              <View style={styles.callActionWrapper}>
                <TouchableOpacity
                  style={[styles.callBtn, styles.answerBtn]}
                  onPress={handleAnswer}
                >
                  <Ionicons name="call" size={28} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.callBtnLabel}>Answer</Text>
              </View>
            </View>
          ) : (
            <View style={styles.onCallActions}>
              <TouchableOpacity style={styles.endBtn} onPress={handleDecline}>
                <Ionicons name="call" size={28} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
              </TouchableOpacity>
              <Text style={styles.callBtnLabel}>End</Text>
            </View>
          )}
        </View>

        {/* Safety note */}
        <Text style={styles.safetyNote}>
          🛡️ Fake call — use this to exit a dangerous situation safely
        </Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    justifyContent: 'space-between',
    paddingVertical: 60,
  },
  topSection: {
    alignItems: 'center',
    gap: 16,
  },
  callType: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    letterSpacing: 1,
  },
  avatarOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 45, 85, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.sos.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 40,
    fontWeight: '700',
  },
  callerName: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '700',
  },
  callerSub: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
  },
  controls: {
    alignItems: 'center',
  },
  callActions: {
    flexDirection: 'row',
    gap: 80,
    alignItems: 'center',
  },
  callActionWrapper: {
    alignItems: 'center',
    gap: 10,
  },
  callBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtn: {
    backgroundColor: '#FF3B30',
  },
  answerBtn: {
    backgroundColor: '#34C759',
  },
  callBtnLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
  onCallActions: {
    alignItems: 'center',
    gap: 10,
  },
  endBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safetyNote: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});
