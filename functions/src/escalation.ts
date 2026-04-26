import { onCall } from "firebase-functions/v2/https";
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

// Client can call this function after a timeout (e.g. 30s) if no responders 
// Alternatively, this could be triggered by Cloud Tasks, but a callable function is simpler for MVP
export const escalateSos = onCall(async (request) => {
  const { eventId } = request.data;
  
  if (!eventId) {
    throw new Error("Missing eventId");
  }

  const db = admin.firestore();
  const eventRef = db.collection("sos_events").doc(eventId);
  const eventDoc = await eventRef.get();

  if (!eventDoc.exists) {
    throw new Error("SOS event not found");
  }

  const eventData = eventDoc.data()!;
  
  // If already resolved, do nothing
  if (eventData.status === 'resolved') {
    return { status: "resolved", message: "SOS already resolved." };
  }

  // Update escalation level
  await eventRef.update({ escalationLevel: 2 });

  const { userId, lat, lng } = eventData;
  console.log(`Escalating SOS ${eventId} for user ${userId} to 1km radius.`);

  const usersRef = db.collection("users");
  const usersSnapshot = await usersRef.where("fcmToken", "!=", "").get();

  const targetTokens: string[] = [];

  usersSnapshot.forEach((doc) => {
    const userData = doc.data();
    if (userData.userId === userId) return;
    if (userData.lat === undefined || userData.lng === undefined) return;

    const distance = haversineDistance(lat, lng, userData.lat, userData.lng);
    
    // Escalate to 1km (1000m)
    // We can also skip users < 400m since they already got the first alert, but for safety we alert everyone within 1km again
    if (distance <= 1000 && userData.fcmToken) {
      targetTokens.push(userData.fcmToken);
    }
  });

  if (targetTokens.length === 0) {
    console.log("No users found in 1km radius.");
    return { status: "no_users", message: "No users in escalated radius." };
  }

  const message = {
    notification: {
      title: "🔴 ESCALATED EMERGENCY",
      body: "Unresolved SOS within 1km. Please help if you can!",
    },
    data: {
      type: "escalation",
      eventId: eventId,
      lat: lat.toString(),
      lng: lng.toString(),
      mapsLink: `https://maps.google.com/?q=${lat},${lng}`
    },
    tokens: targetTokens,
  };

  try {
    const response = await admin.messaging().sendEachForMulticast(message);
    return { status: "success", count: response.successCount };
  } catch (error) {
    console.error("Error sending escalation FCM:", error);
    throw new Error("Failed to send escalation push notifications");
  }
});
