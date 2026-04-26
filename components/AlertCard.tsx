// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — AlertCard Component
// Displays a single nearby SOS alert with distance and "I'm Responding" CTA
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadow } from '../constants/theme';
import { NearbyAlert } from '../hooks/useNearbyAlerts';

interface AlertCardProps {
  alert: NearbyAlert;
  currentUserId?: string;
  onRespond: (alertId: string) => void;
}

export function AlertCard({ alert, currentUserId, onRespond }: AlertCardProps) {
  const isAlreadyResponding = alert.responders.includes(currentUserId ?? '');
  const [responded, setResponded] = useState(isAlreadyResponding);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const timeAgo = getTimeAgo(alert.timestamp);
  const distanceLabel = alert.distanceM
    ? alert.distanceM < 1000
      ? `${alert.distanceM}m away`
      : `${(alert.distanceM / 1000).toFixed(1)}km away`
    : 'Nearby';

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.01, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  const handleRespond = () => {
    setResponded(true);
    onRespond(alert.id);
  };

  const openMap = () => {
    Linking.openURL(alert.mapsLink);
  };

  return (
    <Animated.View style={[styles.card, { transform: [{ scale: pulseAnim }] }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.badge}>
          <View style={styles.activeDot} />
          <Text style={styles.badgeText}>
            {alert.escalationLevel === 2 ? '🔴 ESCALATED' : '🚨 ACTIVE SOS'}
          </Text>
        </View>
        <Text style={styles.time}>{timeAgo}</Text>
      </View>

      {/* Distance + responders */}
      <View style={styles.meta}>
        <View style={styles.metaChip}>
          <Ionicons name="location" size={12} color={Colors.sos.red} />
          <Text style={styles.metaText}>{distanceLabel}</Text>
        </View>
        <View style={styles.metaChip}>
          <Ionicons name="people" size={12} color={Colors.status.online} />
          <Text style={styles.metaText}>
            {alert.responders.length} responding
          </Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.mapBtn} onPress={openMap}>
          <Ionicons name="map" size={14} color={Colors.text.secondary} />
          <Text style={styles.mapBtnText}>Open Location</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.respondBtn, responded && styles.respondedBtn]}
          onPress={handleRespond}
          disabled={responded}
        >
          <Ionicons
            name={responded ? 'checkmark-circle' : 'hand-right'}
            size={14}
            color={responded ? Colors.status.online : '#fff'}
          />
          <Text style={[styles.respondBtnText, responded && styles.respondedText]}>
            {responded ? "I'm Responding" : "I'm Responding"}
          </Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

function getTimeAgo(timestampMs: number): string {
  const diff = Math.floor((Date.now() - timestampMs) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border.active,
    ...Shadow.card,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.sos.red,
  },
  badgeText: {
    color: Colors.sos.red,
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  time: {
    color: Colors.text.muted,
    fontSize: 12,
  },
  meta: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.glass,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  metaText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  mapBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.bg.glass,
  },
  mapBtnText: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
  respondBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.sos.red,
  },
  respondedBtn: {
    backgroundColor: 'rgba(52, 199, 89, 0.15)',
    borderWidth: 1,
    borderColor: Colors.status.online,
  },
  respondBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  respondedText: {
    color: Colors.status.online,
  },
});
