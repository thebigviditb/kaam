import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InstallGuide } from './InstallGuide';
import { Button } from './ui';
import { useI18n } from '@/i18n';
import { installTarget, type PhoneBrowser } from '@/lib/install';
import { colors, maxContentWidth, spacing, text } from '@/theme';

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
 * after three asks. Opening Kaam from the Home Screen means it never shows there.
 */
export function InstallReminder() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [browser] = useState(iphoneBrowser);
  const [visible, setVisible] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [state, setState] = useState<ReminderState | null>(null);

  useEffect(() => {
    if (!browser) return;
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
  }, [browser]);

  if (!browser || !visible) return null;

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

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <Pressable style={s.backdrop} onPress={close} accessibilityLabel={t('common.close')}>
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
                <Button title={t('installReminder.notNow')} variant="ghost" onPress={close} />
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
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
