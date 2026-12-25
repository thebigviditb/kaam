import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { isAndroid, isIOS, isStandalone } from '@/lib/push';

/**
 * Which "add Kaam to your Home Screen" screen fits this device:
 * - 'desktop': a laptop or desktop; shows a QR code so the person finishes on their phone.
 * - 'android': Chrome-style ⋮ menu, then "Add to Home screen" / "Install app".
 * - 'safari': Safari on iPhone/iPad. Share is in the bottom toolbar or, in Safari 26's default
 *   Compact layout, behind •••; the page cannot tell which layout is on, so the steps show both.
 * - 'chrome': Chrome on iOS, Share sits at the top right of the address bar.
 * - 'inApp': an iOS in-app browser (WhatsApp/Instagram/Facebook style, no "Safari/" token),
 *   which cannot add to the Home Screen, so the person must open the page in Safari first.
 * null when Kaam is already running from the Home Screen (or off web): nothing to do.
 */
export type InstallTarget = 'desktop' | 'android' | 'safari' | 'chrome' | 'inApp';
export type PhoneBrowser = Exclude<InstallTarget, 'desktop'>;

export function installTarget(): InstallTarget | null {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined' || isStandalone()) return null;
  if (isAndroid()) return 'android';
  if (!isIOS()) return 'desktop';
  const ua = navigator.userAgent || '';
  if (/CriOS\//.test(ua)) return 'chrome';
  if (!/Safari\//.test(ua) || /FBAN|FBAV|Instagram|Line\//.test(ua)) return 'inApp';
  return 'safari';
}

/**
 * One-tap install on Android (Chrome, Samsung Internet, Edge). The browser fires
 * `beforeinstallprompt` once, early on page load, when Kaam can be installed; we keep the event
 * so the install step can open the system "Install app" dialog from its own button. iPhone has
 * no equivalent, and neither does an Android in-app browser, so those keep the manual steps.
 */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();
const notifyPrompt = () => promptListeners.forEach((l) => l());

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // we show our own button instead of the browser's banner
    deferredPrompt = e as BeforeInstallPromptEvent;
    notifyPrompt();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notifyPrompt();
  });
}

/** True while the browser is offering a one-tap install. */
export function useOneTapInstall(): boolean {
  const [available, setAvailable] = useState(deferredPrompt !== null);
  useEffect(() => {
    const update = () => setAvailable(deferredPrompt !== null);
    promptListeners.add(update);
    update();
    return () => {
      promptListeners.delete(update);
    };
  }, []);
  return available;
}

/** Opens the system install dialog. The browser allows each offer to be used once. */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const event = deferredPrompt;
  if (!event) return 'unavailable';
  deferredPrompt = null;
  notifyPrompt();
  try {
    await event.prompt();
    const { outcome } = await event.userChoice;
    return outcome;
  } catch {
    return 'unavailable';
  }
}
