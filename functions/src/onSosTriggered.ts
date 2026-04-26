import { onDocumentCreated } from "firebase-functions/v2/firestore";
import * as admin from "firebase-admin";

const EARTH_RADIUS_M = 6371000;

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_M * c;
}

export const onSosTriggered = onDocumentCreated("sos_events/{eventId}", async (event) => {
  const snapshot = event.data;
  if (!snapshot) {
    console.log("No data associated with the event");
    return;
  }

  const sosData = snapshot.data();
  const { userId, lat, lng } = sosData;

  console.log(`SOS triggered by user ${userId} at [${lat}, ${lng}]`);

  const db = admin.firestore();
  
  // Fetch all users with FMC tokens
  // For a production app with millions of users, this would use a GeoHash query
  // For MVP, we fetch all users that have a location and FCM token and filter in memory
  const usersRef = db.collection("users");
  const usersSnapshot = await usersRef.where("fcmToken", "!=", "").get();

  const targetTokens: string[] = [];

  usersSnapshot.forEach((doc) => {
    const userData = doc.data();
    
    // Skip the user who triggered the SOS
    if (userData.userId === userId) return;
    
    // Skip users without location
    if (userData.lat === undefined || userData.lng === undefined) return;

    const distance = haversineDistance(lat, lng, userData.lat, userData.lng);
    
    // If within 400 meters, add their token
    if (distance <= 400 && userData.fcmToken) {
      targetTokens.push(userData.fcmToken);
      console.log(`User ${userData.userId} is within radius (${Math.round(distance)}m). Adding to alert list.`);
    }
  });

  if (targetTokens.length === 0) {
    console.log("No nearby users found to alert.");
    return;
  }

  // Send FCM Multicast
  const message = {
    notification: {
      title: "🚨 EMERGENCY NEARBY",
      body: "Someone within 400m needs immediate help!",
    },
    data: {
      type: "sos_nearby",
      eventId: event.params.eventId,
      lat: lat.toString(),
      lng: lng.toString(),
      mapsLink: `https://maps.google.com/?q=${lat},${lng}`
    },
    tokens: targetTokens,
  };

  try {
    const response = await admin.messaging().sendEachForMulticast(message);
    console.log(`${response.successCount} messages were sent successfully.`);
  } catch (error) {
    console.error("Error sending FCM messages:", error);
  }
});
