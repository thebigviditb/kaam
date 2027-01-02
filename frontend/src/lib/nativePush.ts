/**
 * Web build: no-op twin of nativePush.native.ts, so the website never loads
 * expo-notifications. Web push lives in push.ts.
 */

export type NativePermission = 'default' | 'granted' | 'denied';

export const nativeSupported = false;

export function setupNativeNotifications(_onOpenUrl: (url: string) => void): void {}

export async function nativePermission(): Promise<NativePermission> {
  return 'denied';
}

export async function enableNative(): Promise<NativePermission> {
  return 'denied';
}

export async function disableNative(): Promise<void> {}

export async function nativeSubscribed(): Promise<boolean> {
  return false;
}

export async function syncNative(): Promise<void> {}
