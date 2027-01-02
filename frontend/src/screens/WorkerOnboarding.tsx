import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/api/client';
import { keys, useMeta, useUpdateMe, useUpsertWorkerProfile } from '@/api/hooks';
import { DAYS, TIMES, type User } from '@/api/types';
import { ChipGroup } from '@/components/Chip';
import { CityInput, CityMultiInput, sameCityName } from '@/components/CityInput';
import { NotificationsStep, useAskPushInOnboarding } from '@/components/NotificationsStep';
import { TagPicker } from '@/components/TagPicker';
import { ErrorView, Field, Input, Loading, Row } from '@/components/ui';
import { WizardStep } from '@/components/Wizard';
import { useI18n } from '@/i18n';
import { installTarget } from '@/lib/install';
import { queueMatchesWelcome } from '@/screens/MatchesScreen';
import { MediaSection } from '@/screens/MediaSection';

/** The profile is saved at this step; there is no going back past it. */
const SAVE_STEP = 5;

/** The worker's profile, one question per screen. PUT /workers/me happens at step 5; step 6 is optional media. */
export function WorkerOnboarding() {
  const { t, label } = useI18n();
  const meta = useMeta();
  const upsert = useUpsertWorkerProfile();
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
  const [bio, setBio] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [otherText, setOtherText] = useState('');
  const [city, setCity] = useState<string | null>(null);
  const [workCities, setWorkCities] = useState<string[]>([]);
  const [days, setDays] = useState<string[]>([]);
  const [times, setTimes] = useState<string[]>([]);
  const [years, setYears] = useState('');
  const [rate, setRate] = useState('');
  const [error, setError] = useState<string | null>(null);
  // The home city is usually a work city too: pre-add it as a chip (the user can remove it).
  // When the home city changes, the chip that was auto-added for the old one follows it.
  const autoAdded = useRef<string | null>(null);

  if (meta.isError) return <ErrorView message={meta.error.message} onRetry={() => void meta.refetch()} />;
  if (!meta.data) return <Loading />;

  const onHomeCity = (c: string | null) => {
    setCity(c);
    setWorkCities((w) => {
      const prev = autoAdded.current;
      const rest = prev ? w.filter((x) => !sameCityName(x, prev)) : w;
      autoAdded.current = c;
      return c && !rest.some((x) => sameCityName(x, c)) ? [...rest, c] : rest;
    });
  };

  const next = () => {
    setError(null);
    setStep((s) => s + 1);
  };
  const back = step > 1 && step <= SAVE_STEP ? () => setStep((s) => s - 1) : undefined;

  const save = async () => {
    const yrs = years.trim() ? Number(years) : 0;
    if (!Number.isInteger(yrs) || yrs < 0 || yrs > 60) return setError(t('onb.yearsInvalid'));
    const rt = rate.trim() ? Number(rate) : null;
    if (rt != null && (!Number.isFinite(rt) || rt < 0)) return setError(t('onb.rateInvalid'));
    setError(null);
    try {
      await upsert.mutateAsync({
        display_name: name.trim(),
        bio: bio.trim(),
        city: city as string,
        work_cities: workCities,
        tags,
        other_tag_text: tags.includes('other') ? otherText.trim() : null,
        years_experience: yrs,
        hourly_rate: rt,
        days,
        times,
        is_visible: true,
      });
      qc.setQueryData<User | null>(keys.me, (u) => (u ? { ...u, onboarded: true } : u));
      next();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const finish = async () => {
    await queueMatchesWelcome();
    router.replace('/(worker)/matches');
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
          title={t('onb.w.nameTitle')}
          onBack={() => router.replace('/(auth)/choose-role')}
          error={error}
          onNext={() => {
            if (!name.trim()) return setError(t('onb.nameRequired'));
            next();
          }}>
          <Field label={t('onb.w.name')}>
            <Input value={name} onChangeText={setName} placeholder={t('onb.w.namePlaceholder')} autoFocus />
          </Field>
          <Field label={t('onb.w.bio')} optional>
            <Input value={bio} onChangeText={setBio} multiline placeholder={t('onb.w.bioPlaceholder')} />
          </Field>
        </WizardStep>
      );
    case 2:
      return (
        <WizardStep
          step={2}
          total={TOTAL}
          title={t('onb.w.tagsTitle')}
          hint={t('onb.w.tagsHint')}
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
          title={t('onb.w.cityTitle')}
          error={error}
          onBack={back}
          onNext={() => {
            if (!city) return setError(t('onb.cityRequired'));
            if (workCities.length === 0) return setError(t('onb.workCitiesRequired'));
            next();
          }}>
          <Field label={t('onb.w.city')}>
            <CityInput value={city} onChange={onHomeCity} autoFocus />
          </Field>
          <Field label={t('onb.w.workCities')} hint={t('onb.w.workCitiesHint')}>
            <CityMultiInput value={workCities} onChange={setWorkCities} />
          </Field>
        </WizardStep>
      );
    case 4:
      return (
        <WizardStep
          step={4}
          total={TOTAL}
          title={t('onb.w.availTitle')}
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
          <Field label={t('common.times')}>
            <ChipGroup options={TIMES} value={times} onChange={setTimes} labelFor={(v) => label('times', v)} big />
          </Field>
        </WizardStep>
      );
    case 5:
      return (
        <WizardStep
          step={5}
          total={TOTAL}
          title={t('onb.w.expTitle')}
          error={error}
          onBack={back}
          onNext={save}
          nextLoading={upsert.isPending}>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1, minWidth: 140 }}>
              <Field label={t('onb.w.years')}>
                <Input value={years} onChangeText={setYears} keyboardType="number-pad" placeholder="0" />
              </Field>
            </View>
            <View style={{ flex: 1, minWidth: 140 }}>
              <Field label={t('onb.w.rate')} optional>
                <Input value={rate} onChangeText={setRate} keyboardType="decimal-pad" placeholder="25" />
              </Field>
            </View>
          </Row>
        </WizardStep>
      );
    default:
      return (
        <WizardStep
          step={6}
          total={TOTAL}
          title={t('onb.w.mediaTitle')}
          hint={t('onb.w.mediaHint')}
          error={error}
          onNext={afterMedia}
          nextLabel={browser || askPush ? undefined : t('onb.w.finish')}
          nextLoading={updateMe.isPending}
          secondary={{ label: t('common.skip'), onPress: afterMedia }}>
          <MediaSection />
        </WizardStep>
      );
  }
}
