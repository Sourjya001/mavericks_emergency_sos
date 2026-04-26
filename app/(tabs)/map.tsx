// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Live Rescue Map Screen
// Shows victim pin, nearby responders, and heatmap of past events
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  ScrollView,
} from 'react-native';
import MapView, { Marker, Circle, PROVIDER_GOOGLE, Heatmap } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../../constants/theme';
import { useLocation } from '../../hooks/useLocation';
import { useNearbyAlerts } from '../../hooks/useNearbyAlerts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, NEARBY_RADIUS_M } from '../../constants/config';

type MapMode = 'standard' | 'satellite' | 'hybrid';

export default function MapScreen() {
  const mapRef = useRef<MapView>(null);
  const { coords, locationState, startWatching } = useLocation();
  const [userId, setUserId] = useState<string | null>(null);
  const [mapMode, setMapMode] = useState<MapMode>('standard');
  const [showHeatmap, setShowHeatmap] = useState(true);

  const { alerts, allActiveAlerts, loading } = useNearbyAlerts({
    userLat: coords?.lat,
    userLng: coords?.lng,
    enabled: true,
  });

  useEffect(() => {
    startWatching();
    AsyncStorage.getItem(STORAGE_KEYS.USER_ID).then(setUserId);
  }, []);

  const centerOnUser = () => {
    if (coords && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: coords.lat,
        longitude: coords.lng,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }, 600);
    }
  };

  const heatmapPoints = allActiveAlerts.map((a) => ({
    latitude: a.lat,
    longitude: a.lng,
    weight: a.escalationLevel === 2 ? 2 : 1,
  }));

  const initialRegion = coords
    ? {
        latitude: coords.lat,
        longitude: coords.lng,
        latitudeDelta: 0.008,
        longitudeDelta: 0.008,
      }
    : {
        latitude: 20.5937,
        longitude: 78.9629,
        latitudeDelta: 15,
        longitudeDelta: 15,
      };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Live Rescue Map</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.headerBtn, showHeatmap && styles.headerBtnActive]}
            onPress={() => setShowHeatmap((v) => !v)}
          >
            <Ionicons name="flame" size={16} color={showHeatmap ? Colors.sos.red : Colors.text.muted} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={centerOnUser}>
            <Ionicons name="locate" size={16} color={Colors.text.secondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        {locationState.status === 'requesting' || loading ? (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={Colors.sos.red} />
            <Text style={styles.loadingText}>Getting your location...</Text>
          </View>
        ) : null}

        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_GOOGLE}
          initialRegion={initialRegion}
          mapType={mapMode}
          showsUserLocation
          showsMyLocationButton={false}
          customMapStyle={darkMapStyle}
        >
          {/* User's 400m radius zone */}
          {coords && (
            <Circle
              center={{ latitude: coords.lat, longitude: coords.lng }}
              radius={NEARBY_RADIUS_M}
              strokeColor="rgba(10, 132, 255, 0.4)"
              fillColor="rgba(10, 132, 255, 0.05)"
              strokeWidth={1}
            />
          )}

          {/* Active SOS markers */}
          {alerts.map((alert) => (
            <React.Fragment key={alert.id}>
              <Marker
                coordinate={{ latitude: alert.lat, longitude: alert.lng }}
                title="🚨 Active SOS"
                description={`${alert.responders.length} responding · ${alert.distanceM}m away`}
                pinColor={Colors.sos.red}
                onCalloutPress={() => Linking.openURL(alert.mapsLink)}
              />
              <Circle
                center={{ latitude: alert.lat, longitude: alert.lng }}
                radius={30}
                strokeColor={Colors.sos.red}
                fillColor="rgba(255, 45, 85, 0.15)"
              />
            </React.Fragment>
          ))}

          {/* Heatmap of all active events */}
          {showHeatmap && heatmapPoints.length > 0 && (
            <Heatmap
              points={heatmapPoints}
              opacity={0.7}
              radius={40}
              gradient={{
                colors: ['#FFD60A', '#FF9500', '#FF2D55'],
                startPoints: [0.1, 0.5, 1.0],
                colorMapSize: 256,
              }}
            />
          )}
        </MapView>

        {/* Map mode toggle */}
        <View style={styles.mapModeRow}>
          {(['standard', 'satellite', 'hybrid'] as MapMode[]).map((mode) => (
            <TouchableOpacity
              key={mode}
              style={[styles.modeBtn, mapMode === mode && styles.modeBtnActive]}
              onPress={() => setMapMode(mode)}
            >
              <Text style={[styles.modeBtnText, mapMode === mode && styles.modeBtnTextActive]}>
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.sos.red }]} />
          <Text style={styles.legendText}>Active SOS ({alerts.length})</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#0A84FF' }]} />
          <Text style={styles.legendText}>Your 400m zone</Text>
        </View>
        {showHeatmap && (
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#FF9500' }]} />
            <Text style={styles.legendText}>Heatmap</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

// Google Maps dark style
const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#1d2c4d' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8ec3b9' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a3646' }] },
  { featureType: 'administrative.country', elementType: 'geometry.stroke', stylers: [{ color: '#4b6878' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry.stroke', stylers: [{ color: '#334e87' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#023e58' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#283d6a' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#304a7d' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#98a5be' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1626' }] },
];

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.bg.primary },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: { fontSize: 22, fontWeight: '700', color: Colors.text.primary },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBtnActive: {
    borderColor: Colors.sos.red,
    backgroundColor: 'rgba(255,45,85,0.1)',
  },
  mapContainer: { flex: 1, position: 'relative' },
  map: { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
    backgroundColor: Colors.bg.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: { color: Colors.text.secondary, fontSize: 14 },
  mapModeRow: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 4,
    backgroundColor: Colors.bg.overlay,
    padding: 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  modeBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.sm },
  modeBtnActive: { backgroundColor: Colors.sos.red },
  modeBtnText: { fontSize: 11, color: Colors.text.muted, fontWeight: '600' },
  modeBtnTextActive: { color: '#fff' },
  legend: {
    flexDirection: 'row',
    gap: 16,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    backgroundColor: Colors.bg.secondary,
    borderTopWidth: 1,
    borderTopColor: Colors.border.default,
    flexWrap: 'wrap',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: Colors.text.secondary, fontSize: 12 },
});
