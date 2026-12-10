# TakingNote — CSW 434 Lab 5

React Native (Android) note-taking app with:
- **Firebase Authentication** (Email/Password + Google Sign-In + Forgot Password + Logout)
- **User-Specific Notes** in Cloud Firestore (`userId` per note + Security Rules)
- **Note Reminders** (set, edit, clear reminder date/time in Note Details + Upcoming Reminders section on Home)
- **Push Notifications (FCM) + Cloud Functions** (`notifyOnNewNote` on new note, `sendDueReminders` every 1 minute, foreground/background handling with **Dismiss** and **Snooze +5 min**)

## Project Structure

- `index.js` — Registers FCM background message handler and app entry
- `App.js` — Auth state navigation, FCM token saving (`users/{uid}`), foreground/background notification dialogs (Dismiss / Snooze)
- `screens/LoginScreen.js` — Email/Password login & register, Forgot Password, Google Sign-In
- `screens/HomeScreen.js` — Upcoming Reminders list + User's Notes list + Delete / Snooze / Dismiss / Logout
- `screens/NoteDetailScreen.js` — Create/Edit note, Date & Time picker, quick reminder presets (`+1m`, `+5m`, `+15m`), Clear reminder, Delete note
- `functions/index.js` — Firebase Cloud Functions v2 (`notifyOnNewNote`, `sendDueReminders`)
- `firestore.rules` & `firestore.indexes.json` — Firestore security rules and composite index for reminders

## Setup Before Running

### 1. Get Debug SHA-1
```bash
cd android
gradlew.bat signingReport
```
Copy the `SHA1` under `Variant: debug -> Config: debug`.

### 2. Configure Firebase Console
1. Open [Firebase Console](https://console.firebase.google.com/) and create/select your project.
2. Add an Android app with package name: `com.takingnote` and paste your **Debug SHA-1**.
3. Download **`google-services.json`** and place it at:
   ```
   android/app/google-services.json
   ```
4. Go to **Build → Authentication → Sign-in method**:
   - Enable **Email/Password**.
   - Enable **Google**, then copy **Web client ID** (`xxxx.apps.googleusercontent.com`).
5. Paste that Web client ID into `WEB_CLIENT_ID` in `screens/LoginScreen.js`.
6. Go to **Build → Firestore Database**, create the database, and apply `firestore.rules` (or deploy via Firebase CLI below).

### 3. Deploy Cloud Functions & Firestore Rules/Indexes
(Requires Firebase CLI and Blaze plan for scheduled Cloud Functions)
```bash
npm install -g firebase-tools
firebase login
firebase use --add   # select your Firebase project
firebase deploy --only firestore,functions
```

### 4. Run on Android Emulator / Device
Make sure your emulator has **Google Play Store / Google Play Services** enabled (needed for Google Sign-In & FCM).
```bash
npm install
npm run android
```
"# mobi-nangcao-lab5" 
