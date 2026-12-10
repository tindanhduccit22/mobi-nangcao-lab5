import React, { useEffect, useRef, useState } from 'react';
import { Alert, PermissionsAndroid, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  Timestamp,
} from '@react-native-firebase/firestore';
import {
  getMessaging,
  getToken,
  onTokenRefresh,
  onMessage,
  onNotificationOpenedApp,
  getInitialNotification,
} from '@react-native-firebase/messaging';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import NoteDetailScreen from './screens/NoteDetailScreen';

const Stack = createNativeStackNavigator();

const auth = getAuth();
const db = getFirestore();
const messaging = getMessaging();

const saveUserToken = async (currentUser, token) => {
  if (!currentUser || !token) return;
  await setDoc(
    doc(db, 'users', currentUser.uid),
    {
      email: currentUser.email || '',
      fcmToken: token,
    },
    { merge: true },
  );
};

const showNotificationDialog = remoteMessage => {
  if (!remoteMessage) return;

  const title = remoteMessage.notification?.title || 'Taking-Note';
  const body =
    remoteMessage.notification?.body || 'You have a new notification.';
  const data = remoteMessage.data || {};

  // Reminder notification: let user Snooze or Dismiss
  if (data.type === 'reminder' && data.noteId) {
    Alert.alert(title, body, [
      {
        text: 'Snooze (+5 min)',
        onPress: async () => {
          try {
            const snoozeDate = new Date(Date.now() + 5 * 60 * 1000);
            await updateDoc(doc(db, 'notes', data.noteId), {
              reminderTime: Timestamp.fromDate(snoozeDate),
              reminderSent: false,
            });
            Alert.alert('Snoozed', 'Reminder snoozed for 5 minutes.');
          } catch (err) {
            Alert.alert('Error', err.message);
          }
        },
      },
      {
        text: 'Dismiss',
        style: 'cancel',
        onPress: async () => {
          try {
            await updateDoc(doc(db, 'notes', data.noteId), {
              reminderTime: null,
              reminderSent: false,
            });
          } catch (err) {
            console.log('Dismiss error:', err);
          }
        },
      },
    ]);
    return;
  }

  // Standard notification (e.g., new note added)
  Alert.alert(title, body);
};

export default function App() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState(null);
  const isRegisteringRef = useRef(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async currentUser => {
      if (isRegisteringRef.current) return;

      setUser(currentUser);
      setInitializing(false);

      if (currentUser) {
        try {
          if (Platform.OS === 'android' && Platform.Version >= 33) {
            await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
            );
          }
          const token = await getToken(messaging);
          await saveUserToken(currentUser, token);
        } catch (err) {
          console.log('FCM setup error:', err);
        }
      }
    });

    const unsubscribeTokenRefresh = onTokenRefresh(messaging, async token => {
      if (auth.currentUser) {
        await saveUserToken(auth.currentUser, token);
      }
    });

    // Foreground FCM notifications
    const unsubscribeMessage = onMessage(messaging, async remoteMessage => {
      showNotificationDialog(remoteMessage);
    });

    // User tapped notification while app was in background
    const unsubscribeOpened = onNotificationOpenedApp(
      messaging,
      remoteMessage => {
        showNotificationDialog(remoteMessage);
      },
    );

    // User tapped notification when app was closed
    getInitialNotification(messaging).then(remoteMessage => {
      if (remoteMessage) {
        showNotificationDialog(remoteMessage);
      }
    });

    return () => {
      unsubscribeAuth();
      unsubscribeTokenRefresh();
      unsubscribeMessage();
      unsubscribeOpened();
    };
  }, []);

  if (initializing) return null;

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {user ? (
            <>
              <Stack.Screen name="Home" component={HomeScreen} />
              <Stack.Screen
                name="NoteDetail"
                component={NoteDetailScreen}
                options={{ headerShown: true, title: 'Note Details' }}
              />
            </>
          ) : (
            <Stack.Screen name="Login">
              {props => (
                <LoginScreen {...props} isRegisteringRef={isRegisteringRef} />
              )}
            </Stack.Screen>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
