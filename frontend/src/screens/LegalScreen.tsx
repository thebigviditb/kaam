import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KaamHouses } from '@/components/Brand';
import { LanguageToggle } from '@/components/LanguageToggle';
import { Screen } from '@/components/ui';
import { useI18n } from '@/i18n';
import { colors, spacing, text } from '@/theme';

export type LegalSection = { heading: string; body: string[] };

/** Shared layout for the public policy pages. */
export function LegalScreen({
  title,
  updated,
  sections,
  note,
  languageToggle = false,
}: {
  title: string;
  updated: string;
  sections: LegalSection[];
  /** Optional line under the date, e.g. which language version applies. */
  note?: string;
  /** Show the English / Hindi switch (only for pages that have a Hindi version). */
  languageToggle?: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <Screen>
      <View style={s.header}>
        <Pressable onPress={() => router.replace('/(auth)/welcome')} accessibilityRole="link">
          <KaamHouses size={26} gap={4} />
        </Pressable>
        {languageToggle ? <LanguageToggle /> : null}
      </View>
      <Text style={[text.h1, s.title]}>{title}</Text>
      <Text style={text.small}>{updated}</Text>
      {note ? <Text style={[text.small, s.note]}>{note}</Text> : null}
      {sections.map((section) => (
        <View key={section.heading} style={s.section}>
          <Text style={text.h3}>{section.heading}</Text>
          {section.body.map((paragraph, i) => (
            <Text key={i} style={[text.muted, s.paragraph]}>
              {paragraph}
            </Text>
          ))}
        </View>
      ))}
      <View style={s.footer}>
        <Pressable onPress={() => router.push('/(public)/privacy')} accessibilityRole="link">
          <Text style={s.link}>{t('legal.privacy')}</Text>
        </Pressable>
        <Text style={text.small}>·</Text>
        <Pressable onPress={() => router.push('/(public)/terms')} accessibilityRole="link">
          <Text style={s.link}>{t('legal.terms')}</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { marginTop: spacing.md },
  note: { marginTop: spacing.xs },
  section: { marginTop: spacing.lg, gap: spacing.sm },
  paragraph: { lineHeight: 21 },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  link: { color: colors.accent, fontWeight: '600' },
});
