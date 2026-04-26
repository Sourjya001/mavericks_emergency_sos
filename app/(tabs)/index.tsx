// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Home Screen (index.tsx)
// THE main screen: SOS button, status bar, shake + voice activation
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';

import { SOSButton } from '../../components/SOSButton';
import { StatusIndicator } from '../../components/StatusIndicator';
import { FakeCallScreen } from '../../components/FakeCallScreen';
import { useSOS } from '../../hooks/useSOS';
import { useLocation } from '../../hooks/useLocation';
import { useShakeDetection } from '../../hooks/useShakeDetection';
import { useVoiceActivation } from '../../hooks/useVoiceActivation';
import { getContacts } from '../../store/contactsStore';
import { Colors, Spacing, Radius, Typography } from '../../constants/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { status, isSosActive, activeEventId, activeCoords, triggerSOS, cancelSOS } = useSOS();
  const { locationState, startWatching } = useLocation();
  const [contactCount, setContactCount] = useState(0);
  const [isOnline, setIsOnline] = useState(true);
  const [fakeCallVisible, setFakeCallVisible] = useState(false);
  const [shakeEnabled, setShakeEnabled] = useState(true);

  // ── Load contact count ────────────────────────────────────────────────────
  useEffect(() => {
    loadContacts();
    startWatching();
  }, []);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setIsOnline(!!state.isConnected && !!state.isInternetReachable);
    });
    return () => unsub();
  }, []);

  const loadContacts = async () => {
    const contacts = await getContacts();
    setContactCount(contacts.length);
  };

  // ── SOS trigger ───────────────────────────────────────────────────────────
  const handleSOS = useCallback(async () => {
    if (isSosActive) {
      Alert.alert(
        '❌ Cancel SOS?',
        'Are you safe? This will cancel the active emergency alert.',
        [
          { text: 'Stay Active', style: 'cancel' },
          { text: 'Cancel SOS', style: 'destructive', onPress: cancelSOS },
        ]
      );
      return;
    }

    const result = await triggerSOS();

    if (result.success) {
      const parts: string[] = [];
      if (result.smsSent) parts.push('✅ SMS sent to contacts');
      if (result.onlineSent) parts.push('✅ Nearby users alerted');
      if (!result.smsSent) parts.push('⚠️ SMS unavailable');
      if (!result.onlineSent && !isOnline) parts.push('📴 Offline — SMS only');

      Alert.alert('🚨 SOS Triggered!', parts.join('\n'));

      if (result.lat && result.lng) {
        router.push('/map');
      }
    }
  }, [isSosActive, isOnline, triggerSOS, cancelSOS, router]);

  // ── Shake detection ───────────────────────────────────────────────────────
  useShakeDetection({
    onShake: () => {
      if (!isSosActive) {
        Alert.alert(
          '📳 Shake Detected',
          'Shake detected! Triggering SOS...',
          [{ text: 'OK', onPress: handleSOS }],
          { cancelable: true }
        );
      }
    },
    enabled: shakeEnabled && !isSosActive,
  });

  // ── Voice activation ─────────────────────────────────────────────────────
  const {
    voiceState,
    isListening,
    startListening,
    stopListening,
    simulateKeywordDetected,
  } = useVoiceActivation({
    onKeywordDetected: handleSOS,
    enabled: !isSosActive,
  });

  const gpsReady = locationState.status === 'ready';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>MAVERICKS</Text>
            <Text style={styles.tagline}>Community SOS Network</Text>
          </View>
          <TouchableOpacity
            style={styles.fakeCallBtn}
            onPress={() => setFakeCallVisible(true)}
            accessibilityLabel="Fake Call"
          >
            <Ionicons name="call" size={18} color={Colors.status.online} />
          </TouchableOpacity>
        </View>

        {/* Status chips */}
        <StatusIndicator
          gpsReady={gpsReady}
          isOnline={isOnline}
          contactCount={contactCount}
          shakeEnabled={shakeEnabled}
        />

        {/* SOS Button */}
        <View style={styles.buttonSection}>
          <SOSButton
            onPress={handleSOS}
            status={status}
            isActive={isSosActive}
          />
        </View>

        {/* Online mode info */}
        {!isOnline && (
          <View style={styles.offlineBanner}>
            <Ionicons name="wifi-outline" size={16} color={Colors.status.warning} />
            <Text style={styles.offlineBannerText}>
              Offline mode — SMS will still be sent
            </Text>
          </View>
        )}

        {/* Active SOS info */}
        {isSosActive && activeCoords && (
          <View style={styles.activeCard}>
            <Text style={styles.activeCardTitle}>🚨 SOS IS ACTIVE</Text>
            <Text style={styles.activeCardCoord}>
              {activeCoords.lat.toFixed(5)}, {activeCoords.lng.toFixed(5)}
            </Text>
            <TouchableOpacity
              style={styles.viewMapBtn}
              onPress={() => router.push('/map')}
            >
              <Ionicons name="map" size={14} color={Colors.sos.red} />
              <Text style={styles.viewMapBtnText}>View Live Map</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick Action Row */}
        <View style={styles.quickActions}>
          {/* Voice Mode */}
          <TouchableOpacity
            style={[
              styles.quickAction,
              isListening && styles.quickActionActive,
            ]}
            onPress={isListening ? stopListening : startListening}
            onLongPress={() => simulateKeywordDetected('help')}
            delayLongPress={1000}
            accessibilityLabel="Voice SOS mode"
          >
            <Ionicons
              name={isListening ? 'mic' : 'mic-outline'}
              size={24}
              color={isListening ? Colors.sos.red : Colors.text.secondary}
            />
            <Text style={[styles.quickActionLabel, isListening && { color: Colors.sos.red }]}>
              {isListening ? 'Listening...' : 'Voice SOS'}
            </Text>
            {isListening && (
              <Text style={styles.quickActionHint}>Say "HELP"</Text>
            )}
          </TouchableOpacity>

          {/* Shake Toggle */}
          <TouchableOpacity
            style={[styles.quickAction, shakeEnabled && styles.quickActionEnabled]}
            onPress={() => setShakeEnabled((v) => !v)}
            accessibilityLabel="Toggle shake detection"
          >
            <Ionicons
              name="phone-portrait-outline"
              size={24}
              color={shakeEnabled ? Colors.status.online : Colors.text.secondary}
            />
            <Text style={[styles.quickActionLabel, shakeEnabled && { color: Colors.status.online }]}>
              Shake {shakeEnabled ? 'On' : 'Off'}
            </Text>
          </TouchableOpacity>

          {/* View Alerts */}
          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => router.push('/alerts')}
            accessibilityLabel="View nearby alerts"
          >
            <Ionicons name="notifications-outline" size={24} color={Colors.text.secondary} />
            <Text style={styles.quickActionLabel}>Alerts</Text>
          </TouchableOpacity>
        </View>

        {/* GPS warning */}
        {locationState.status === 'denied' && (
          <View style={styles.warningBanner}>
            <Ionicons name="warning" size={16} color={Colors.status.warning} />
            <Text style={styles.warningText}>
              {locationState.error}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Fake Call Modal */}
      <FakeCallScreen
        visible={fakeCallVisible}
        callerName="Mom"
        onDismiss={() => setFakeCallVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: 40,
    gap: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  appName: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text.primary,
    letterSpacing: 3,
  },
  tagline: {
    fontSize: 11,
    color: Colors.text.muted,
    letterSpacing: 1,
    marginTop: 2,
  },
  fakeCallBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(52, 199, 89, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(52, 199, 89, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSection: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 149, 0, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 149, 0, 0.25)',
    borderRadius: Radius.md,
    marginHorizontal: Spacing.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  offlineBannerText: {
    color: Colors.status.warning,
    fontSize: 13,
    fontWeight: '500',
  },
  activeCard: {
    marginHorizontal: Spacing.lg,
    backgroundColor: 'rgba(255, 45, 85, 0.08)',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.active,
    padding: Spacing.md,
    gap: 6,
  },
  activeCardTitle: {
    color: Colors.sos.red,
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 1,
  },
  activeCardCoord: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: 'monospace',
  },
  viewMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  viewMapBtnText: {
    color: Colors.sos.red,
    fontSize: 13,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    gap: 10,
  },
  quickAction: {
    flex: 1,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    gap: 6,
  },
  quickActionActive: {
    borderColor: Colors.sos.red,
    backgroundColor: 'rgba(255, 45, 85, 0.08)',
  },
  quickActionEnabled: {
    borderColor: 'rgba(52, 199, 89, 0.3)',
    backgroundColor: 'rgba(52, 199, 89, 0.06)',
  },
  quickActionLabel: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  quickActionHint: {
    color: Colors.sos.red,
    fontSize: 10,
    fontStyle: 'italic',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(255, 149, 0, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 149, 0, 0.2)',
    borderRadius: Radius.md,
    marginHorizontal: Spacing.lg,
    padding: Spacing.md,
  },
  warningText: {
    flex: 1,
    color: Colors.status.warning,
    fontSize: 12,
    lineHeight: 18,
  },
});
