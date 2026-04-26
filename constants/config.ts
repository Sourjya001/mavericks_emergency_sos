// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — App Constants & Config
// ─────────────────────────────────────────────────────────────────────────────

// Geo alert radius in meters
export const NEARBY_RADIUS_M = 400;
export const ESCALATION_RADIUS_M = 1000;

// Escalation delay in milliseconds
export const ESCALATION_DELAY_MS = 30_000;

// Minimum contacts required before SOS can be sent
export const MIN_CONTACTS_REQUIRED = 1;

// Shake detection threshold (m/s²)
export const SHAKE_THRESHOLD = 2.5;
export const SHAKE_INTERVAL_MS = 500;

// Voice keyword to trigger SOS
export const VOICE_TRIGGER_KEYWORD = 'help';

// AsyncStorage keys
export const STORAGE_KEYS = {
  CONTACTS: '@mavericks/contacts',
  PROFILE: '@mavericks/profile',
  USER_ID: '@mavericks/userId',
  FCM_TOKEN: '@mavericks/fcmToken',
};

// Haversine Earth radius
export const EARTH_RADIUS_M = 6_371_000;
