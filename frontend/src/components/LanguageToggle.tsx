import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LANGUAGES, useI18n, type Language } from '@/i18n';
import { colors, spacing } from '@/theme';

/** English | हिंदी switch. `compact` shows EN | हि for crowded headers (chat). */
export function LanguageToggle({ onChange, compact }: { onChange?: (l: Language) => void; compact?: boolean }) {
  const { lang, setLang, t } = useI18n();
  const name = (l: Language) => (compact ? (l === 'en' ? 'EN' : 'हि') : t(l === 'en' ? 'lang.en' : 'lang.hi'));
  return (
    <View style={[s.wrap, compact && s.wrapCompact]}>
      {LANGUAGES.map((l) => {
        const active = l === lang;
        return (
          <Pressable
            key={l}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t(l === 'en' ? 'lang.en' : 'lang.hi')}
            onPress={() => {
              setLang(l);
              onChange?.(l);
            }}
            style={[s.item, compact && s.itemCompact, active && s.active]}>
            <Text style={[s.text, active && s.activeText]}>{name(l)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  item: { paddingHorizontal: spacing.md, paddingVertical: 6 },
  wrapCompact: { alignSelf: 'center' },
  itemCompact: { paddingHorizontal: spacing.sm },
  active: { backgroundColor: colors.accent },
  text: { fontSize: 14, color: colors.text },
  activeText: { color: '#fff', fontWeight: '600' },
});
