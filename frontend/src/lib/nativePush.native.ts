import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { api } from '@/api/api';

/**
 * Push for the installed iPhone/Android app (Expo push tokens). push.ts calls into this on
 * native; the web build gets the no-op twin in nativePush.ts.
 *
 * Lock screen: iPhone hides the message text until the phone is unlocked by default
 * (Settings > Notifications > Show Previews: When Unlocked). On Android the "messages"
 * channel is marked private, so a secure lock screen shows "Kaam: new message" without the
 * text when the phone is set to hide sensitive content.
 */

export type NativePermission = 'default' | 'granted' | 'denied';

const TOKEN_KEY = 'kaam.nativePushToken';
const CHANNEL_ID = 'messages';

/** Real phones only: simulators and emulators cannot receive push. */
export const nativeSupported = Device.isDevice;

let setupDone = false;

/** Once at startup: how notifications show while the app is open, and the Android channel. */
export function setupNativeNotifications(onOpenUrl: (url: string) => void): void {
  if (setupDone) return;
  setupDone = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Messages',
      importance: Notifications.AndroidImportance.HIGH,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
      sound: 'default',
    }).catch(() => undefined);
  }
  const open = (r: Notifications.NotificationResponse | null) => {
    const url = r?.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) onOpenUrl(url);
  };
  // Tapped while Kaam was closed: the tap that launched the app.
  try {
    open(Notifications.getLastNotificationResponse());
  } catch {
    // ignore
  }
  Notifications.addNotificationResponseReceivedListener(open);
}

export async function nativePermission(): Promise<NativePermission> {
  try {
    const p = await Notifications.getPermissionsAsync();
    if (p.granted) return 'granted';
    if (p.status === 'undetermined' || p.canAskAgain) return 'default';
    return 'denied';
  } catch {
    return 'default';
  }
}

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

async function currentToken(): Promise<string> {
  const id = projectId();
  if (!id) throw new Error('push.noProject');
  return (await Notifications.getExpoPushTokenAsync({ projectId: id })).data;
}

function platform(): 'ios' | 'android' {
  return Platform.OS === 'ios' ? 'ios' : 'android';
}

/** Ask for permission and register this phone for the signed-in user. */
export async function enableNative(): Promise<NativePermission> {
  if (!nativeSupported) return 'denied';
  let perm = await nativePermission();
  if (perm === 'default') {
    await Notifications.requestPermissionsAsync();
    perm = await nativePermission();
  }
  if (perm !== 'granted') return perm;
  const token = await currentToken();
  await api.registerNativePushToken(token, platform());
  await AsyncStorage.setItem(TOKEN_KEY, token);
  return 'granted';
}

/** Stop pushes to this phone. The OS permission stays; only the phone settings can revoke it. */
export async function disableNative(): Promise<void> {
  const token = await AsyncStorage.getItem(TOKEN_KEY).catch(() => null);
  if (!token) return;
  try {
    await api.deleteNativePushToken(token);
  } catch {
    // best effort; the server drops tokens Expo reports as dead
  }
  await AsyncStorage.removeItem(TOKEN_KEY).catch(() => undefined);
}

/** Pushes are on for this phone: permission granted and a token registered. */
export async function nativeSubscribed(): Promise<boolean> {
  if ((await nativePermission()) !== 'granted') return false;
  return Boolean(await AsyncStorage.getItem(TOKEN_KEY).catch(() => null));
}

/**
 * After sign-in: re-register this phone's token for whoever is signed in now (tokens can
 * rotate, and another person may have used this phone before). Never throws.
 */
export async function syncNative(): Promise<void> {
  try {
    if (!(await nativeSubscribed())) return;
    const token = await currentToken();
    await api.registerNativePushToken(token, platform());
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } catch {
    // ignore; the Settings toggle can retry
  }
}
