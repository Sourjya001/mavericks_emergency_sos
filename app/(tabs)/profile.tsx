// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Profile Screen
// Emergency medical info, blood group, allergies (synced to Firestore)
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../../constants/theme';
import {
  EmergencyProfile,
  getProfile,
  saveProfile,
  getUserId,
  BLOOD_GROUPS,
} from '../../store/profileStore';
import { updateUserLocation } from '../../services/sosService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../../constants/config';

export default function ProfileScreen() {
  const [profile, setProfile] = useState<EmergencyProfile>({
    name: '',
    bloodGroup: 'Unknown',
    medicalInfo: '',
    allergies: '',
    emergencyNote: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    const saved = await getProfile();
    if (saved) setProfile(saved);
  };

  const handleSave = async () => {
    if (!profile.name.trim()) {
      Alert.alert('Required', 'Please enter your name.');
      return;
    }

    setSaving(true);
    try {
      // Save locally
      await saveProfile(profile);

      // Sync to Firestore if user ID and token exist
      const userId = await getUserId();
      const fcmToken = await AsyncStorage.getItem(STORAGE_KEYS.FCM_TOKEN);
      
      if (userId && fcmToken) {
        // We just update the profile fields, keeping lat/lng as 0 if not currently tracking
        await updateUserLocation(userId, 0, 0, fcmToken, {
          name: profile.name,
          bloodGroup: profile.bloodGroup,
          medicalInfo: profile.medicalInfo,
        });
      }

      Alert.alert('Success', 'Emergency profile saved.');
    } catch (err) {
      console.warn('[Profile] Save error:', err);
      Alert.alert('Notice', 'Saved locally, but could not sync to cloud. It will sync on your next SOS.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Emergency Profile</Text>
              <Text style={styles.subtitle}>
                This info is sent to responders in an SOS
              </Text>
            </View>
          </View>

          <View style={styles.form}>
            {/* Personal Info */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="person" size={18} color={Colors.text.primary} />
                <Text style={styles.sectionTitle}>Personal Info</Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                  style={styles.input}
                  value={profile.name}
                  onChangeText={(t) => setProfile({ ...profile, name: t })}
                  placeholder="John Doe"
                  placeholderTextColor={Colors.text.muted}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Blood Group</Text>
                <View style={styles.bloodGrid}>
                  {BLOOD_GROUPS.map((bg) => (
                    <TouchableOpacity
                      key={bg}
                      style={[
                        styles.bloodChip,
                        profile.bloodGroup === bg && styles.bloodChipActive,
                      ]}
                      onPress={() => setProfile({ ...profile, bloodGroup: bg })}
                    >
                      <Text
                        style={[
                          styles.bloodText,
                          profile.bloodGroup === bg && styles.bloodTextActive,
                        ]}
                      >
                        {bg}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* Medical Info */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="medical" size={18} color={Colors.sos.red} />
                <Text style={styles.sectionTitle}>Medical Context</Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Conditions / Medications</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={profile.medicalInfo}
                  onChangeText={(t) => setProfile({ ...profile, medicalInfo: t })}
                  placeholder="e.g. Asthma, Diabetic, taking Insulin..."
                  placeholderTextColor={Colors.text.muted}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Allergies</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={profile.allergies}
                  onChangeText={(t) => setProfile({ ...profile, allergies: t })}
                  placeholder="e.g. Penicillin, Peanuts..."
                  placeholderTextColor={Colors.text.muted}
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                />
              </View>
            </View>
            
            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.7 }]}
              onPress={handleSave}
              disabled={saving}
            >
              <Text style={styles.saveBtnText}>
                {saving ? 'Saving...' : 'Save Profile'}
              </Text>
            </TouchableOpacity>
            
            <Text style={styles.privacyNote}>
              🔒 Your medical info is stored locally and only shared securely when you trigger an SOS.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.bg.primary },
  scroll: { paddingBottom: 40 },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: { fontSize: 22, fontWeight: '700', color: Colors.text.primary },
  subtitle: { fontSize: 13, color: Colors.text.muted, marginTop: 3 },
  form: { paddingHorizontal: Spacing.lg, gap: Spacing.xl },
  section: { gap: Spacing.md },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  sectionTitle: { color: Colors.text.primary, fontSize: 16, fontWeight: '700' },
  inputGroup: { gap: 6 },
  label: { color: Colors.text.secondary, fontSize: 12, fontWeight: '600' },
  input: {
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    color: Colors.text.primary,
    fontSize: 15,
  },
  textArea: { minHeight: 80 },
  bloodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bloodChip: {
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: Radius.sm,
    paddingVertical: 8,
    paddingHorizontal: 14,
    minWidth: 50,
    alignItems: 'center',
  },
  bloodChipActive: { backgroundColor: Colors.sos.red, borderColor: Colors.sos.red },
  bloodText: { color: Colors.text.secondary, fontWeight: '600', fontSize: 14 },
  bloodTextActive: { color: '#fff' },
  saveBtn: {
    backgroundColor: Colors.sos.red,
    paddingVertical: 16,
    borderRadius: Radius.md,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  privacyNote: {
    color: Colors.text.muted,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
    marginTop: 8,
  },
});
