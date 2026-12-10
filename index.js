import { AppRegistry } from 'react-native';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

// Handle FCM messages when the app is in the background or closed
setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
  console.log('Background FCM message:', remoteMessage);
});

AppRegistry.registerComponent(appName, () => App);
