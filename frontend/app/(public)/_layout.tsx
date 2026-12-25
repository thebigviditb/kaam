import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n';
import { colors, maxContentWidth, spacing } from '@/theme';

/**
 * "‹ Back" bar above the policy pages. An installed Home Screen app has no browser back
 * button, so this is the way out. With no history (link opened directly) it goes to welcome.
 */
function BackBar() {
  const { t } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(auth)/welcome'));
  return (
    <View style={[s.bar, { paddingTop: insets.top + spacing.sm }]}>
      <View style={s.inner}>
        <Pressable onPress={goBack} accessibilityRole="button" style={s.back} hitSlop={8} testID="legal-back">
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <Text style={s.backText}>{t('common.back')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Public pages: readable without an account (privacy, terms). */
export default function PublicLayout() {
  return <Stack screenOptions={{ header: () => <BackBar /> }} />;
}

const s = StyleSheet.create({
  bar: { backgroundColor: colors.bg },
  inner: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
  },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  backText: { color: colors.accent, fontSize: 16, fontWeight: '600' },
});
