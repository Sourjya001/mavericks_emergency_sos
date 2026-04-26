// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Nearby Alerts Screen
// Real-time feed of SOS events with "I'm Responding" functionality
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../../constants/theme';
import { AlertCard } from '../../components/AlertCard';
import { useNearbyAlerts } from '../../hooks/useNearbyAlerts';
import { useLocation } from '../../hooks/useLocation';
import { respondToSos } from '../../services/sosService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../../constants/config';

export default function AlertsScreen() {
  const { coords, startWatching } = useLocation();
  const [userId, setUserId] = useState<string | null>(null);
  const [radiusFilter, setRadiusFilter] = useState<400 | 1000 | 5000>(400);

  const { alerts, loading, error } = useNearbyAlerts({
    userLat: coords?.lat,
    userLng: coords?.lng,
    radiusM: radiusFilter,
    enabled: true,
  });

  useEffect(() => {
    startWatching();
    AsyncStorage.getItem(STORAGE_KEYS.USER_ID).then(setUserId);
  }, []);

  const handleRespond = async (alertId: string) => {
    if (!userId || !coords) return;
    await respondToSos(alertId, userId, coords.lat, coords.lng);
  };

  const radiusOptions: Array<{ label: string; value: 400 | 1000 | 5000 }> = [
    { label: '400m', value: 400 },
    { label: '1km', value: 1000 },
    { label: '5km', value: 5000 },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Nearby Alerts</Text>
          <Text style={styles.subtitle}>
            {loading ? 'Loading...' : `${alerts.length} active within ${radiusFilter}m`}
          </Text>
        </View>
        {/* Live indicator */}
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>LIVE</Text>
        </View>
      </View>

      {/* Radius filter */}
      <View style={styles.filterRow}>
        <Text style={styles.filterLabel}>Radius:</Text>
        {radiusOptions.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.filterChip,
              radiusFilter === opt.value && styles.filterChipActive,
            ]}
            onPress={() => setRadiusFilter(opt.value)}
          >
            <Text
              style={[
                styles.filterChipText,
                radiusFilter === opt.value && styles.filterChipTextActive,
              ]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.sos.red} />
          <Text style={styles.loadingText}>Scanning for nearby emergencies...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={48} color={Colors.text.muted} />
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.errorHint}>Check your internet connection</Text>
        </View>
      ) : alerts.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="checkmark-circle-outline" size={64} color={Colors.status.online} />
          <Text style={styles.safeTitle}>All Clear</Text>
          <Text style={styles.safeText}>
            No active emergencies within {radiusFilter}m of your location.
          </Text>
        </View>
      ) : (
        <FlatList
          data={alerts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AlertCard
              alert={item}
              currentUserId={userId ?? undefined}
              onRespond={handleRespond}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              tintColor={Colors.sos.red}
              colors={[Colors.sos.red]}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.bg.primary },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  title: { fontSize: 22, fontWeight: '700', color: Colors.text.primary },
  subtitle: { fontSize: 13, color: Colors.text.muted, marginTop: 3 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 45, 85, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 45, 85, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.sos.red,
  },
  liveText: {
    color: Colors.sos.red,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  filterLabel: { color: Colors.text.muted, fontSize: 13 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.bg.card,
  },
  filterChipActive: {
    backgroundColor: Colors.sos.red,
    borderColor: Colors.sos.red,
  },
  filterChipText: { color: Colors.text.secondary, fontSize: 12, fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },
  list: { paddingHorizontal: Spacing.lg, paddingBottom: 40 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: Spacing.xl,
  },
  loadingText: { color: Colors.text.muted, fontSize: 14 },
  errorText: { color: Colors.text.primary, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  errorHint: { color: Colors.text.muted, fontSize: 13, textAlign: 'center' },
  safeTitle: { color: Colors.status.online, fontSize: 22, fontWeight: '700' },
  safeText: { color: Colors.text.muted, fontSize: 14, textAlign: 'center', lineHeight: 21 },
});
