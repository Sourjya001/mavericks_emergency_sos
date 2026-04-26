// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — ContactCard Component
// Displays a single emergency contact with edit/delete actions
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Shadow } from '../constants/theme';
import { EmergencyContact } from '../store/contactsStore';

interface ContactCardProps {
  contact: EmergencyContact;
  onDelete: (id: string) => void;
  onCall?: (phone: string) => void;
}

export function ContactCard({ contact, onDelete, onCall }: ContactCardProps) {
  const initials = contact.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <View style={styles.card}>
      {/* Avatar */}
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initials}</Text>
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={styles.name}>{contact.name}</Text>
        <Text style={styles.phone}>{contact.phone}</Text>
        {contact.relationship && (
          <Text style={styles.relationship}>{contact.relationship}</Text>
        )}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        {onCall && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.callBtn]}
            onPress={() => onCall(contact.phone)}
            accessibilityLabel={`Call ${contact.name}`}
          >
            <Ionicons name="call" size={16} color={Colors.status.online} />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.actionBtn, styles.deleteBtn]}
          onPress={() => onDelete(contact.id)}
          accessibilityLabel={`Remove ${contact.name}`}
        >
          <Ionicons name="trash" size={16} color={Colors.sos.red} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border.default,
    ...Shadow.card,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.sos.redDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    letterSpacing: 0.5,
  },
  info: {
    flex: 1,
  },
  name: {
    color: Colors.text.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  phone: {
    color: Colors.text.secondary,
    fontSize: 13,
    marginTop: 2,
  },
  relationship: {
    color: Colors.text.muted,
    fontSize: 11,
    marginTop: 2,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtn: {
    backgroundColor: 'rgba(52, 199, 89, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(52, 199, 89, 0.2)',
  },
  deleteBtn: {
    backgroundColor: 'rgba(255, 45, 85, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 45, 85, 0.2)',
  },
});
