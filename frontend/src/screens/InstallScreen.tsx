import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { keys, useMe, useUpdateMe } from '@/api/hooks';
import { InstallGuide } from '@/components/InstallGuide';
import { QrCode } from '@/components/QrCode';
import { Button, Loading } from '@/components/ui';
import { WizardStep } from '@/components/Wizard';
import { useI18n } from '@/i18n';
import { installTarget, promptInstall, useOneTapInstall, type PhoneBrowser } from '@/lib/install';
import { requestPushOnGesture } from '@/lib/push';
import { queueMatchesWelcome } from '@/screens/MatchesScreen';
import { colors, radius, spacing, text } from '@/theme';

const POLL_MS = 4000;

type Phone = 'iphone' | 'android';

/**
 * Last onboarding step, kept on the account as `install_pending` until it is done:
 * on a phone, that phone's steps, picked from the device with an iPhone | Android switch to
 * change it (Android gets a one-tap Install button when the browser offers it); on a laptop, a QR code to carry on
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
  // Detected from the device; the iPhone | Android switch changes it if we guessed wrong.
  const [phone, setPhone] = useState<Phone>(() => (target === 'android' ? 'android' : 'iphone'));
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
  // Steps for the phone shown in the switch. If what we detect matches, keep the detected browser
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
      onNext={done}
      nextLabel={t(role === 'worker' ? 'onb.w.finish' : 'onb.c.finish')}
      nextLoading={updateMe.isPending}
      secondary={skip}>
      <View style={s.phoneRow}>
        <Text style={text.label}>{t('install.yourPhone')}</Text>
        <PhoneToggle value={phone} onChange={setPhone} />
      </View>
      <InstallGuide
        browser={browser}
        oneTapButton={
          phone === 'android' && oneTap ? (
            <Button
              title={t('install.oneTap')}
              onPress={() => void installNow()}
              loading={installing}
            />
          ) : undefined
        }
      />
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
  phoneRow: { gap: spacing.xs, marginBottom: spacing.lg },
  toggle: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  toggleItem: { paddingHorizontal: spacing.md, paddingVertical: 6 },
  toggleActive: { backgroundColor: colors.accent },
  toggleText: { fontSize: 14, color: colors.text },
  toggleActiveText: { color: '#fff', fontWeight: '600' },
  waiting: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
});

/** iPhone | Android switch, styled like the English | हिन्दी one. */
function PhoneToggle({ value, onChange }: { value: Phone; onChange: (p: Phone) => void }) {
  const { t } = useI18n();
  const options: { key: Phone; label: string }[] = [
    { key: 'iphone', label: t('install.phoneIphone') },
    { key: 'android', label: t('install.phoneAndroid') },
  ];
  return (
    <View style={s.toggle} accessibilityRole="radiogroup" testID="install-phone-toggle">
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => onChange(o.key)}
            style={[s.toggleItem, active && s.toggleActive]}>
            <Text style={[s.toggleText, active && s.toggleActiveText]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
