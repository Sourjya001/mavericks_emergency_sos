# MAVERICKS — Offline + Community SOS Network 🚨

A hackathon-ready React Native (Expo) MVP that combines **offline SMS reliability** with **real-time community push notifications**.

## 🌟 Core Features

1. **🔴 One-Tap SOS**: Triggers SMS to contacts (offline) & FCM Push to nearby users (online).
2. **📴 Offline Fallback**: Sends SMS natively using `expo-sms` via Android `SmsManager` without requiring internet.
3. **📡 Real-Time Geo-Alerts**: Haversine distance formula filtering ensures only users within 400m receive the alert.
4. **🗺️ Live Rescue Map**: Track active victims and responders in real-time.
5. **📳 Shake & Voice Detection**: Passive triggers for hands-free SOS.
6. **📞 Fake Call Simulator**: Escape dangerous situations discretely.
7. **⏱️ Auto-Escalation**: Expands radius to 1km if no one responds in 30s.

---

## 🛠 Tech Stack

- **Frontend**: React Native, Expo Router, Reanimated
- **Offline SOS**: `expo-sms`, `expo-location`
- **Backend**: Firebase Firestore, Firebase Cloud Functions
- **Notifications**: Expo Notifications + FCM

---

## 🚀 Setup & Run Guide

### 1. Firebase Setup (Required for Push & Live Map)
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Enable **Firestore**, **Cloud Functions**, and **Anonymous Authentication**.
3. Download the Android `google-services.json` and place it in the project root.
4. Copy `.env.example` to `.env` and fill in your Firebase credentials.

### 2. Deploy Cloud Functions
```bash
cd functions
npm install
npm run deploy
```

### 3. Install App Dependencies
```bash
npm install
```

### 4. Running the App
Because this app uses **native modules** for background SMS and specific push channels, it runs best in a custom dev client or standalone build for Android.

#### To run via Expo Go (Some native features like silent SMS may have limitations):
```bash
npx expo start
```
*Note: Press `a` to open in an Android Emulator.*

#### To build a standalone APK for testing offline SMS:
```bash
npm run prebuild
npm run build:android
# Or use EAS Build:
eas build -p android --profile preview
```

---

## 🧪 Demo Scenarios

1. **Offline Mode Test**: 
   - Turn off Wi-Fi/Data on the phone.
   - Tap SOS.
   - Verify SMS is prepared/sent to contacts with Google Maps link.
2. **Online Community Test**:
   - Install app on two devices.
   - Device A triggers SOS.
   - Device B (within 400m) receives a loud push notification and red warning screen.
3. **Escalation Test**:
   - Trigger SOS.
   - Do not respond on any device.
   - Wait 30 seconds -> observe radius expand to 1km via Cloud Function.
