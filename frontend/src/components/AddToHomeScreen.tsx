import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { InstallGuide } from './InstallGuide';
import { Button, Card } from './ui';
import { useMe } from '@/api/hooks';
import { useI18n } from '@/i18n';
import { installTarget, type PhoneBrowser } from '@/lib/install';
import { colors, radius, spacing, text } from '@/theme';

/** A phone browser that can add Kaam to its Home Screen; null for the installed app or a laptop. */
export function phoneBrowser(): PhoneBrowser | null {
  const target = installTarget();
  return target === null || target === 'desktop' ? null : target;
}

/**
 * "You already added Kaam" note above the install steps, for accounts that have opened Kaam
 * from a Home Screen before (on this phone or another). Adding it again is still allowed.
 */
export function AlreadyAddedNote() {
  const { t } = useI18n();
  const me = useMe();
  if (!me.data?.home_screen) return null;
  return (
    <View style={s.note} accessibilityRole="alert" testID="already-added">
      <Ionicons name="information-circle-outline" size={20} color={colors.accent} />
      <Text style={[text.body, s.noteText]}>{t('homeScreen.alreadyAdded')}</Text>
    </View>
  );
}

/** Settings card: add Kaam to the Home Screen any time (phone browsers only). */
export function HomeScreenCard({ style }: { style?: ViewStyle }) {
  const { t } = useI18n();
  const [browser] = useState(phoneBrowser);
  const [open, setOpen] = useState(false);
  if (!browser) return null;
  return (
    <Card style={StyleSheet.flatten([s.card, style])}>
      <Text style={text.h3} testID="home-screen-card">
        {t('homeScreen.title')}
      </Text>
      <Text style={text.muted}>{t('homeScreen.hint')}</Text>
      {open ? (
        <View style={s.steps}>
          <AlreadyAddedNote />
          <InstallGuide browser={browser} />
          <Button title={t('common.done')} variant="secondary" onPress={() => setOpen(false)} />
        </View>
      ) : (
        <Button
          title={t('installReminder.showMe')}
          variant="secondary"
          onPress={() => setOpen(true)}
          style={{ marginTop: spacing.xs }}
        />
      )}
    </Card>
  );
}

const s = StyleSheet.create({
  card: { gap: spacing.sm },
  steps: { gap: spacing.md, marginTop: spacing.sm },
  note: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    backgroundColor: colors.accentSoft,
    borderRadius: radius,
    padding: spacing.md,
  },
  noteText: { flex: 1, fontSize: 14, lineHeight: 20 },
});
