import * as admin from "firebase-admin";

admin.initializeApp();

// Export all function triggers
export * from "./onSosTriggered";
export * from "./escalation";
