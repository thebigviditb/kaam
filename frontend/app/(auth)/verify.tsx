import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';

import { errorMessage } from '@/api/client';
import { authErrorKey, useAuth } from '@/auth/AuthContext';
import { AppLanguageToggle } from '@/components/AppLanguageToggle';
import { Button, Field, InlineMessage, Input, Screen } from '@/components/ui';
import { useI18n, type StringKey } from '@/i18n';
import { displayPhone } from '@/lib/phone';
import { requestPushOnGesture } from '@/lib/push';
import { spacing } from '@/theme';

/**
 * Code-entry screen after sign-up: answers the CUSTOM_AUTH (Twilio Verify) log-in challenge
 * for the phone passed in `phone`. On success the Gate routes onward.
 */
export default function Verify() {
  const { t } = useI18n();
  const { signIn, confirmSignIn } = useAuth();
  const params = useLocalSearchParams<{ phone?: string }>();
  const phone = params.phone ?? '';
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const showError = (e: unknown) => {
    const key = authErrorKey(e);
    const m = errorMessage(e);
    if (key) return setError(t(key as StringKey));
    if (m.startsWith('auth.step:')) return setError(t('auth.unexpectedStep', { step: m.slice('auth.step:'.length) }));
    setError(m);
  };

  const submit = async () => {
    if (busy) return; // Enter and the button can both fire
    setError(null);
    if (!code.trim()) return setError(t('auth.codeRequired'));
    setBusy(true);
    setInfo(null);
    try {
      requestPushOnGesture();
      await confirmSignIn(code);
    } catch (e) {
      showError(e);
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    setInfo(null);
    setCode('');
    try {
      // For the custom challenge, "resend" means starting the sign-in over.
      await signIn(phone);
      setInfo(t('auth.codeResent'));
    } catch (e) {
      showError(e);
    }
  };

  return (
    <Screen title={t('auth.codeTitle')} subtitle={t('auth.codeSentPhone', { to: displayPhone(phone) })} right={<AppLanguageToggle />}>
      {error ? <InlineMessage message={error} /> : null}
      {info ? <InlineMessage message={info} tone="success" /> : null}
      <Field label={t('auth.code')}>
        <Input
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          onSubmitEditing={submit}
          autoFocus
        />
      </Field>
      <Button title={t('auth.verify')} onPress={submit} loading={busy} />
      <Button title={t('auth.resendCode')} variant="ghost" onPress={resend} style={{ marginTop: spacing.sm }} />
    </Screen>
  );
}
