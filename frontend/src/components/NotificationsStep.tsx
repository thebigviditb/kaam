import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { WizardStep } from '@/components/Wizard';
import { useI18n } from '@/i18n';
import { PROMPT_DISMISSED_KEY, enablePush, isIOS, isStandalone, usePushStatus } from '@/lib/push';
import { colors, radius, spacing, text } from '@/theme';

/**
 * Whether onboarding should show the "Turn on notifications" step: push can work here and
 * the person hasn't answered the phone's permission question yet. iPhone Safari (not added
 * to the Home Screen) can't get push, so it never sees the step.
 */
export function useAskPushInOnboarding(): boolean {
  const s = usePushStatus();
  return s.ready && s.supported && s.permission === 'default' && !(isIOS() && !isStandalone());
}

/** Onboarding step: ask to turn on message notifications. Either button moves on. */
export function NotificationsStep({
  step,
  total,
  onDone,
}: {
  step: number;
  total: number;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const turnOn = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      // Called straight from the tap, so browsers allow the permission prompt.
      await enablePush();
    } catch {
      // Settings can retry; never block finishing onboarding on this
    } finally {
      inFlight.current = false;
      setBusy(false);
      onDone();
    }
  };

  const notNow = () => {
    // Don't follow a "Not now" with the same question as a banner right away.
    AsyncStorage.setItem(PROMPT_DISMISSED_KEY, String(Date.now())).catch(() => undefined);
    onDone();
  };

  return (
    <WizardStep
      step={step}
      total={total}
      title={t('onb.pushTitle')}
      hint={t('onb.pushHint')}
      onNext={() => void turnOn()}
      nextLabel={t('push.turnOn')}
      nextLoading={busy}
      secondary={{ label: t('onb.pushNotNow'), onPress: notNow }}>
      <View style={s.preview} accessible accessibilityLabel={t('onb.pushPreview')}>
        <View style={s.icon}>
          <Ionicons name="chatbubble-ellipses" size={20} color={colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={text.h3}>Kaam</Text>
          <Text style={text.muted}>{t('onb.pushPreview')}</Text>
        </View>
      </View>
      <Text style={[text.small, { marginTop: spacing.md }]}>{t('onb.pushPrivacy')}</Text>
    </WizardStep>
  );
}

const s = StyleSheet.create({
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    padding: spacing.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
});
