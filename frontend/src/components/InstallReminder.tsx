import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InstallGuide } from './InstallGuide';
import { Button } from './ui';
import { useMe } from '@/api/hooks';
import { useI18n } from '@/i18n';
import { installTarget, type PhoneBrowser } from '@/lib/install';
import { colors, maxContentWidth, radius, spacing, text } from '@/theme';

/** How long the "you can do this from Settings" note stays up after "Not now". */
const TOAST_MS = 4000;

const STORAGE_KEY = 'kaam.installReminder';
const SESSION_KEY = 'kaam.installReminder.shown';
/** Never in the same visit as onboarding: wait at least this long after we first see them. */
const WAIT_MS = 60 * 60 * 1000;
/** "Not now" waits this long before asking again. */
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;
/** Stop asking after this many times. */
const MAX_ASKS = 3;

type ReminderState = { armedAt: number; snoozeUntil: number; asks: number };

function shownThisVisit(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markShownThisVisit() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // private mode etc.: worst case it can show again on reload, still capped by snooze
  }
}

/** iPhone browser only: an installed Home Screen app (or Android, or a laptop) gets nothing. */
function iphoneBrowser(): PhoneBrowser | null {
  const target = installTarget();
  return target === 'safari' || target === 'chrome' || target === 'inApp' ? target : null;
}

/**
 * A polite "add Kaam to your Home Screen?" sheet for iPhone users still using Kaam in the
 * browser. iPhone can't tell a website whether it was installed, so anyone who skipped (or
 * finished without installing) the onboarding step lands here on a later visit: never the
 * visit they onboarded in, at most once per visit, "Not now" snoozes 14 days, and it stops
 * after three asks. "Not now" briefly notes that Settings has the same steps. Accounts that
 * have opened Kaam from a Home Screen before (any device) are never asked.
 */
export function InstallReminder() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [browser] = useState(iphoneBrowser);
  const [visible, setVisible] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [state, setState] = useState<ReminderState | null>(null);
  const [toast, setToast] = useState(false);
  const me = useMe();
  // Already opened Kaam from a Home Screen (this phone or another): don't nag.
  const hasApp = me.data?.home_screen ?? false;
  const meLoaded = me.data !== undefined;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(false), TOAST_MS);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (!browser || !meLoaded || hasApp) return;
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        const now = Date.now();
        let saved: ReminderState | null = null;
        try {
          saved = raw ? (JSON.parse(raw) as ReminderState) : null;
        } catch {
          saved = null;
        }
        if (!saved) {
          saved = { armedAt: now, snoozeUntil: 0, asks: 0 };
          AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved)).catch(() => {});
        }
        if (cancelled) return;
        setState(saved);
        const due =
          now - saved.armedAt >= WAIT_MS && now >= saved.snoozeUntil && saved.asks < MAX_ASKS && !shownThisVisit();
        if (due) {
          markShownThisVisit();
          setVisible(true);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [browser, meLoaded, hasApp]);

  if (!browser) return null;
  if (!visible) {
    return toast ? (
      <Modal visible transparent animationType="fade" onRequestClose={() => setToast(false)}>
        <Pressable style={s.toastLayer} onPress={() => setToast(false)}>
          <View style={[s.toast, { marginBottom: insets.bottom + 72 }]} accessibilityRole="alert">
            <Text style={s.toastText}>{t('installReminder.inSettings')}</Text>
          </View>
        </Pressable>
      </Modal>
    ) : null;
  }

  const close = () => {
    const now = Date.now();
    const next: ReminderState = {
      armedAt: state?.armedAt ?? now,
      snoozeUntil: now + SNOOZE_MS,
      asks: (state?.asks ?? 0) + 1,
    };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
    setVisible(false);
    setShowSteps(false);
  };

  const notNow = () => {
    close();
    setToast(true);
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={notNow}>
      <Pressable style={s.backdrop} onPress={notNow} accessibilityLabel={t('common.close')}>
        <Pressable
          style={[s.sheet, { paddingBottom: insets.bottom + spacing.md, maxHeight: height * 0.9 }]}
          onPress={() => {}}
          testID="install-reminder">
          <ScrollView contentContainerStyle={s.content}>
            {showSteps ? (
              <>
                <Text style={text.h2}>{t('install.title')}</Text>
                <InstallGuide browser={browser} />
                <Button title={t('common.done')} onPress={close} />
              </>
            ) : (
              <>
                <View style={s.icon}>
                  <Ionicons name="phone-portrait-outline" size={28} color={colors.accent} />
                </View>
                <Text style={text.h2}>{t('installReminder.title')}</Text>
                <Text style={text.muted}>{t('installReminder.body')}</Text>
                <Button title={t('installReminder.showMe')} onPress={() => setShowSteps(true)} />
                <Button title={t('installReminder.notNow')} variant="ghost" onPress={notNow} />
              </>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: maxContentWidth,
    backgroundColor: colors.bg,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: spacing.md,
  },
  content: { gap: spacing.md },
  toastLayer: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', padding: spacing.md },
  toast: {
    backgroundColor: colors.text,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderRadius: radius + 4,
    maxWidth: maxContentWidth - spacing.xl,
  },
  toastText: { color: '#fff', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
