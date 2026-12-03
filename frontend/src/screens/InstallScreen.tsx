import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { keys, useMe, useUpdateMe } from '@/api/hooks';
import { InstallGuide } from '@/components/InstallGuide';
import { QrCode } from '@/components/QrCode';
import { Button, Loading } from '@/components/ui';
import { ChoiceCard, WizardStep } from '@/components/Wizard';
import { useI18n } from '@/i18n';
import { installTarget, promptInstall, useOneTapInstall, type PhoneBrowser } from '@/lib/install';
import { requestPushOnGesture } from '@/lib/push';
import { queueMatchesWelcome } from '@/screens/MatchesScreen';
import { colors, radius, spacing, text } from '@/theme';

const POLL_MS = 4000;

/**
 * Last onboarding step, kept on the account as `install_pending` until it is done:
 * on a phone, "iPhone or Android?" and then that phone's steps (Android gets a one-tap
 * Install button when the browser offers it); on a laptop, a QR code to carry on
 * there (the phone's next login lands back here). Skip, or opening Kaam from the Home Screen,
 * clears it. A laptop polls /me so it moves on by itself once the phone is done.
 */
export function InstallScreen() {
  const { t } = useI18n();
  const me = useMe();
  const updateMe = useUpdateMe();
  const qc = useQueryClient();
  const router = useRouter();
  const [target] = useState(installTarget);
  const [error, setError] = useState<string | null>(null);
  // Phones first answer "iPhone or Android?", then see that phone's steps.
  const [phone, setPhone] = useState<'iphone' | 'android' | null>(null);
  const oneTap = useOneTapInstall();
  const [installing, setInstalling] = useState(false);

  const role = me.data?.role;
  const pending = me.data?.install_pending;

  // Cleared elsewhere (Skip on the phone, or the Home Screen app): move on.
  useEffect(() => {
    if (role && pending === false) router.replace(role === 'worker' ? '/(worker)/matches' : '/(customer)/matches');
  }, [role, pending, router]);

  useEffect(() => {
    if (target !== 'desktop') return;
    const id = setInterval(() => qc.invalidateQueries({ queryKey: keys.me }), POLL_MS);
    return () => clearInterval(id);
  }, [target, qc]);

  if (!role || !target) return <Loading />;

  const done = async () => {
    requestPushOnGesture();
    setError(null);
    try {
      await queueMatchesWelcome();
      await updateMe.mutateAsync({ install_pending: false });
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const skip = { label: t('common.skip'), onPress: done };

  if (target === 'desktop') {
    const url = `${window.location.origin}/log-in`;
    return (
      <WizardStep step={7} total={7} title={t('install.qrTitle')} hint={t('install.qrHint')} error={error} secondary={skip}>
        <View style={s.qrCard} testID="install-qr">
          <QrCode value={url} size={300} label={t('install.qrTitle')} />
          <Text style={[text.body, s.center]}>{t('install.qrUrl', { url: window.location.host })}</Text>
        </View>
        <View style={s.waiting}>
          <ActivityIndicator color={colors.accent} />
          <Text style={text.muted}>{t('install.qrWaiting')}</Text>
        </View>
      </WizardStep>
    );
  }
  if (phone === null) {
    return (
      <WizardStep
        step={7}
        total={7}
        title={t('install.whichPhone')}
        hint={t('install.whichPhoneHint')}
        error={error}
        secondary={skip}>
        <View style={s.choices} testID="install-which-phone">
          <ChoiceCard title={t('install.iphone')} selected={false} onPress={() => setPhone('iphone')} />
          <ChoiceCard title={t('install.android')} selected={false} onPress={() => setPhone('android')} />
        </View>
      </WizardStep>
    );
  }

  // Steps for the phone they picked. If what we detect matches, keep the detected browser
  // (iPhone Chrome or an in-app browser need different steps from Safari).
  const browser: PhoneBrowser =
    phone === 'android' ? 'android' : target === 'android' ? 'safari' : target;

  const installNow = async () => {
    setInstalling(true);
    const outcome = await promptInstall();
    setInstalling(false);
    // Installed: carry on to the app. Dismissed: the manual steps show instead.
    if (outcome === 'accepted') await done();
  };

  return (
    <WizardStep
      step={7}
      total={7}
      title={t('install.title')}
      hint={t('install.hint')}
      error={error}
      onBack={() => setPhone(null)}
      onNext={done}
      nextLabel={t(role === 'worker' ? 'onb.w.finish' : 'onb.c.finish')}
      nextLoading={updateMe.isPending}
      secondary={skip}>
      {phone === 'android' && oneTap ? (
        <View style={s.oneTap} testID="install-one-tap">
          <Button title={t('install.oneTap')} onPress={() => void installNow()} loading={installing} />
          <Text style={[text.muted, s.center]}>{t('install.oneTapHint')}</Text>
        </View>
      ) : (
        <InstallGuide browser={browser} />
      )}
    </WizardStep>
  );
}

const s = StyleSheet.create({
  qrCard: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    alignSelf: 'center',
  },
  center: { textAlign: 'center' },
  choices: { gap: spacing.sm },
  oneTap: { gap: spacing.md, marginTop: spacing.md },
  waiting: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
});
