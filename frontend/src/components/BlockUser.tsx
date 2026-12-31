import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { errorMessage } from '@/api/client';
import { useBlockUser, useBlocks, useMe, useUnblockUser } from '@/api/hooks';
import { confirm, notify } from '@/components/notify';
import { Button, Card, Divider, InlineMessage } from '@/components/ui';
import { useI18n } from '@/i18n';
import { colors, spacing, text } from '@/theme';

/**
 * Block someone: confirm, block, then leave their chat or profile (it is hidden now) for
 * Matches. `ask: false` skips the question, for when the person already chose to block
 * (the "Also block" switch in the report sheet). Resolves true once blocked.
 */
export function useBlockFlow() {
  const { t } = useI18n();
  const router = useRouter();
  const me = useMe();
  const block = useBlockUser();
  const inFlight = useRef(false);

  return async (userId: string, name: string, opts: { ask?: boolean } = {}): Promise<boolean> => {
    if (inFlight.current) return false;
    inFlight.current = true;
    try {
      if (
        opts.ask !== false &&
        !(await confirm(t('block.confirm', { name }), { ok: t('block.ok'), cancel: t('common.cancel') }))
      )
        return false;
      await block.mutateAsync(userId);
      router.replace(me.data?.role === 'worker' ? '/(worker)/matches' : '/(customer)/matches');
      notify(t('block.done', { name }));
      return true;
    } catch (e) {
      notify(errorMessage(e));
      return false;
    } finally {
      inFlight.current = false;
    }
  };
}

/** Small muted "Block <name>" link for the bottom of a profile, next to Report. */
export function BlockLink({ userId, name }: { userId: string; name: string }) {
  const { t } = useI18n();
  const blockFlow = useBlockFlow();
  return (
    <Pressable
      onPress={() => void blockFlow(userId, name)}
      accessibilityRole="button"
      style={s.link}
      hitSlop={8}
      testID="block-link">
      <Text style={s.linkText}>{t('block.button', { name })}</Text>
    </Pressable>
  );
}

/** Settings: the people I blocked, each with Unblock. Hidden when there are none. */
export function BlockedPeopleCard({ style }: { style?: ViewStyle }) {
  const { t } = useI18n();
  const blocks = useBlocks();
  const unblock = useUnblockUser();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!blocks.data?.length) return null;

  const onUnblock = async (userId: string, name: string) => {
    if (busyId) return;
    if (!(await confirm(t('block.confirmUnblock', { name }), { ok: t('block.unblock'), cancel: t('common.cancel') })))
      return;
    setError(null);
    setBusyId(userId);
    try {
      await unblock.mutateAsync(userId);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card style={StyleSheet.flatten([s.card, style])}>
      <Text style={text.h3} testID="blocked-people">
        {t('block.settingsTitle')}
      </Text>
      <Text style={text.muted}>{t('block.settingsHint')}</Text>
      {blocks.data.map((b, i) => (
        <View key={b.user_id}>
          {i > 0 ? <Divider /> : null}
          <View style={s.row}>
            <Text style={[text.body, { flex: 1 }]} numberOfLines={1}>
              {b.display_name}
            </Text>
            <Button
              title={t('block.unblock')}
              variant="secondary"
              small
              loading={busyId === b.user_id}
              onPress={() => void onUnblock(b.user_id, b.display_name)}
            />
          </View>
        </View>
      ))}
      {error ? <InlineMessage message={error} /> : null}
    </Card>
  );
}

const s = StyleSheet.create({
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  link: { alignSelf: 'center', marginTop: spacing.sm, paddingVertical: spacing.sm },
  linkText: { color: colors.muted, fontSize: 13, textDecorationLine: 'underline' },
});
