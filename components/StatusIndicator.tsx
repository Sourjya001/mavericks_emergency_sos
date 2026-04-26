// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — StatusIndicator Component
// Shows GPS, internet, contacts, and shake status chips at the top
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius } from '../constants/theme';

interface StatusChip {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active: boolean;
  warning?: boolean;
}

interface StatusIndicatorProps {
  gpsReady: boolean;
  isOnline: boolean;
  contactCount: number;
  shakeEnabled: boolean;
}

export function StatusIndicator({
  gpsReady,
  isOnline,
  contactCount,
  shakeEnabled,
}: StatusIndicatorProps) {
  const chips: StatusChip[] = [
    {
      icon: 'location',
      label: gpsReady ? 'GPS' : 'No GPS',
      active: gpsReady,
      warning: !gpsReady,
    },
    {
      icon: 'wifi',
      label: isOnline ? 'Online' : 'Offline',
      active: isOnline,
    },
    {
      icon: 'people',
      label: `${contactCount} Contact${contactCount !== 1 ? 's' : ''}`,
      active: contactCount > 0,
      warning: contactCount === 0,
    },
    {
      icon: 'phone-portrait',
      label: 'Shake',
      active: shakeEnabled,
    },
  ];

  return (
    <View style={styles.container}>
      {chips.map((chip) => (
        <View
          key={chip.label}
          style={[
            styles.chip,
            chip.active ? styles.chipActive : styles.chipInactive,
            chip.warning && styles.chipWarning,
          ]}
        >
          <Ionicons
            name={chip.icon}
            size={12}
            color={
              chip.warning
                ? Colors.status.warning
                : chip.active
                ? Colors.status.online
                : Colors.text.muted
            }
          />
          <Text
            style={[
              styles.chipText,
              chip.warning
                ? { color: Colors.status.warning }
                : chip.active
                ? { color: Colors.status.online }
                : { color: Colors.text.muted },
            ]}
          >
            {chip.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: 'rgba(52, 199, 89, 0.1)',
    borderColor: 'rgba(52, 199, 89, 0.3)',
  },
  chipInactive: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderColor: 'rgba(255,255,255,0.08)',
  },
  chipWarning: {
    backgroundColor: 'rgba(255, 149, 0, 0.1)',
    borderColor: 'rgba(255, 149, 0, 0.3)',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
