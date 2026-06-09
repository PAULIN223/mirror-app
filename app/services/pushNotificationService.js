import Constants from 'expo-constants';
// Some environments (ESLint resolver) may not resolve native Expo modules —
// silence the import/no-unresolved rule for expo-device here.
// eslint-disable-next-line import/no-unresolved
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Platform } from 'react-native';
import { db } from '../../firebaseConfig';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const getProjectId = () => (
  Constants.expoConfig?.extra?.eas?.projectId ||
  Constants.easConfig?.projectId ||
  Constants.expoConfig?.extra?.projectId
);

export const registerForPushNotificationsAsync = async (user) => {
  if (!user?.uid || !Device.isDevice) return null;

  const currentPermission = await Notifications.getPermissionsAsync();
  let finalStatus = currentPermission.status;

  if (finalStatus !== 'granted') {
    const requestedPermission = await Notifications.requestPermissionsAsync();
    finalStatus = requestedPermission.status;
  }

  if (finalStatus !== 'granted') return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#DC2626',
    });
  }

  const tokenResult = await Notifications.getExpoPushTokenAsync({
    projectId: getProjectId(),
  });
  const expoPushToken = tokenResult.data;

  await setDoc(doc(db, 'users', user.uid), {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || user.email || 'Utilisateur',
    role: user.role || 'user',
    expoPushToken,
    pushNotificationsEnabled: true,
    pushTokenUpdatedAt: serverTimestamp(),
  }, { merge: true });

  return expoPushToken;
};
