import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/api/client';
import { keys, useMeta, useUpdateMe, useUpsertCustomerProfile } from '@/api/hooks';
import { DAYS, PAY_TYPES, START_TIMINGS, TIMES, type PayType, type StartTiming, type User } from '@/api/types';
import { ChipGroup, ChipRadio } from '@/components/Chip';
import { CityInput } from '@/components/CityInput';
import { NotificationsStep, useAskPushInOnboarding } from '@/components/NotificationsStep';
import { TagPicker } from '@/components/TagPicker';
import { ErrorView, Field, Input, Loading } from '@/components/ui';
import { ChoiceList, WizardStep } from '@/components/Wizard';
import { useI18n } from '@/i18n';
import { installTarget } from '@/lib/install';
import { queueMatchesWelcome } from '@/screens/MatchesScreen';
import { MediaSection } from '@/screens/MediaSection';

/** The profile is saved at this step; there is no going back past it. */
const SAVE_STEP = 5;

/** The household's need, one question per screen. PUT /customers/me happens at step 5; step 6 is optional media. */
export function CustomerOnboarding() {
  const { t, label } = useI18n();
  const meta = useMeta();
  const upsert = useUpsertCustomerProfile();
  const updateMe = useUpdateMe();
  const qc = useQueryClient();
  const router = useRouter();

  const [step, setStep] = useState(1);
  // In a browser (not the Home Screen app) one more step follows: add Kaam to the Home Screen.
  const [browser] = useState(installTarget);
  // In the app (or the Home Screen web app) a "turn on notifications" step follows media.
  // In a browser the install step asks instead, once push can work.
  const askPush = useAskPushInOnboarding();
  const PUSH_STEP = 7;
  const TOTAL = browser ? 7 : askPush || step === PUSH_STEP ? 7 : 6;
  const [name, setName] = useState('');
  const [city, setCity] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [otherText, setOtherText] = useState('');
  const [timing, setTiming] = useState<StartTiming | null>(null);
  const [days, setDays] = useState<string[]>([]);
  const [times, setTimes] = useState<string[]>([]);
  const [pay, setPay] = useState('');
  const [payType, setPayType] = useState<PayType>('hourly');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (meta.isError) return <ErrorView message={meta.error.message} onRetry={() => void meta.refetch()} />;
  if (!meta.data) return <Loading />;

  const next = () => {
    setError(null);
    setStep((s) => s + 1);
  };
  const back = step > 1 && step <= SAVE_STEP ? () => setStep((s) => s - 1) : undefined;

  const save = async () => {
    const amount = pay.trim() ? Number(pay) : null;
    if (amount != null && (!Number.isFinite(amount) || amount < 0)) return setError(t('onb.payInvalid'));
    setError(null);
    try {
      await upsert.mutateAsync({
        display_name: name.trim(),
        city: city as string,
        tags,
        other_tag_text: tags.includes('other') ? otherText.trim() : null,
        description: description.trim(),
        pay_amount: amount,
        pay_type: payType,
        start_timing: timing as StartTiming,
        days,
        times,
        is_active: true,
      });
      qc.setQueryData<User | null>(keys.me, (u) => (u ? { ...u, onboarded: true } : u));
      next();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const finish = async () => {
    await queueMatchesWelcome();
    router.replace('/(customer)/matches');
  };

  // The install step lives on the account so a laptop sign-up can finish it on the phone.
  const toInstall = async () => {
    setError(null);
    try {
      await updateMe.mutateAsync({ install_pending: true });
      router.replace('/(onboarding)/install');
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const afterMedia = browser ? toInstall : askPush ? () => setStep(PUSH_STEP) : finish;

  switch (step) {
    case PUSH_STEP:
      return <NotificationsStep step={PUSH_STEP} total={TOTAL} onDone={() => void finish()} />;
    case 1:
      return (
        <WizardStep
          step={1}
          total={TOTAL}
          title={t('onb.c.nameTitle')}
          onBack={() => router.replace('/(auth)/choose-role')}
          error={error}
          onNext={() => {
            if (!name.trim()) return setError(t('onb.nameRequired'));
            if (!city) return setError(t('onb.cityRequired'));
            next();
          }}>
          <Field label={t('onb.c.name')}>
            <Input value={name} onChangeText={setName} placeholder={t('onb.c.namePlaceholder')} autoFocus />
          </Field>
          <Field label={t('onb.c.city')}>
            <CityInput value={city} onChange={setCity} />
          </Field>
        </WizardStep>
      );
    case 2:
      return (
        <WizardStep
          step={2}
          total={TOTAL}
          title={t('onb.c.tagsTitle')}
          hint={t('onb.c.tagsHint')}
          error={error}
          onBack={back}
          onNext={() => {
            if (tags.length === 0) return setError(t('onb.tagsRequired'));
            if (tags.includes('other') && !otherText.trim()) return setError(t('onb.otherRequired'));
            next();
          }}>
          <TagPicker
            tags={meta.data.tags}
            value={tags}
            onChange={setTags}
            otherText={otherText}
            onOtherTextChange={setOtherText}
            label={t('common.tags')}
            big
          />
        </WizardStep>
      );
    case 3:
      return (
        <WizardStep
          step={3}
          total={TOTAL}
          title={t('onb.c.timingTitle')}
          error={error}
          onBack={back}
          onNext={() => {
            if (!timing) return setError(t('onb.timingRequired'));
            next();
          }}>
          <ChoiceList
            options={START_TIMINGS}
            value={timing}
            onChange={setTiming}
            labelFor={(v) => label('startTimings', v)}
          />
        </WizardStep>
      );
    case 4:
      return (
        <WizardStep
          step={4}
          total={TOTAL}
          title={t('onb.c.daysTitle')}
          error={error}
          onBack={back}
          onNext={() => {
            if (days.length === 0) return setError(t('onb.daysRequired'));
            if (times.length === 0) return setError(t('onb.timesRequired'));
            next();
          }}>
          <Field label={t('common.days')}>
            <ChipGroup options={DAYS} value={days} onChange={setDays} labelFor={(v) => label('days', v)} big />
          </Field>
          <Field label={t('onb.c.timesTitle')}>
            <ChipGroup options={TIMES} value={times} onChange={setTimes} labelFor={(v) => label('times', v)} big />
          </Field>
        </WizardStep>
      );
    case 5:
      return (
        <WizardStep
          step={5}
          total={TOTAL}
          title={t('onb.c.payTitle')}
          error={error}
          onBack={back}
          onNext={save}
          nextLoading={upsert.isPending}>
          <Field label={t('onb.c.payAmount')} optional>
            <Input value={pay} onChangeText={setPay} keyboardType="decimal-pad" placeholder="25" />
          </Field>
          <Field label={t('onb.c.payType')}>
            <ChipRadio
              options={PAY_TYPES}
              value={payType}
              onChange={(v) => setPayType(v ?? 'hourly')}
              labelFor={(v) => label('payTypes', v)}
            />
          </Field>
          <View style={{ height: 8 }} />
          <Field label={t('onb.c.description')} optional>
            <Input value={description} onChangeText={setDescription} multiline placeholder={t('onb.c.descPlaceholder')} />
          </Field>
        </WizardStep>
      );
    default:
      return (
        <WizardStep
          step={6}
          total={TOTAL}
          title={t('onb.c.mediaTitle')}
          hint={t('onb.c.mediaHint')}
          error={error}
          onNext={afterMedia}
          nextLabel={browser || askPush ? undefined : t('onb.c.finish')}
          nextLoading={updateMe.isPending}
          secondary={{ label: t('common.skip'), onPress: afterMedia }}>
          <MediaSection />
        </WizardStep>
      );
  }
}
