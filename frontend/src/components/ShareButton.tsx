import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMe } from '@/api/hooks';
import { useI18n } from '@/i18n';
import { shareKaam } from '@/lib/share';
import { colors, maxContentWidth, radius, spacing } from '@/theme';

const TOAST_MS = 2500;
// Repeat taps are ignored for this long after the sheet opens, even if the browser never answers.
const GUARD_MS = 1500;

/**
 * Accent "Share Kaam" button; opens the share sheet with the user's referral link.
 * No spinner while the sheet is open: the sheet itself is the feedback, and iPhone Safari often
 * never reports that it closed, which left the button spinning. A short guard stops double taps.
 */
export function ShareButton({ compact, style }: { compact?: boolean; style?: ViewStyle }) {
  const { t, lang } = useI18n();
  const me = useMe();
  const opening = useRef(false);
  const [toast, setToast] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(false), TOAST_MS);
    return () => clearTimeout(id);
  }, [toast]);

  const user = me.data;
  const onPress = async () => {
    if (!user || opening.current) return;
    opening.current = true;
    const release = setTimeout(() => (opening.current = false), GUARD_MS);
    try {
      const res = await shareKaam({ role: user.role, lang, referralCode: user.referral_code });
      if (res === 'whatsapp') setToast(true);
    } catch {
      // share sheet failures are non-fatal
    } finally {
      clearTimeout(release);
      opening.current = false;
    }
  };

  return (
    <>
      <Pressable
        onPress={onPress}
        disabled={!user}
        accessibilityRole="button"
        accessibilityLabel={t('share.button')}
        style={({ pressed }) => [
          s.button,
          compact && s.compact,
          { opacity: !user ? 0.5 : pressed ? 0.85 : 1 },
          style,
        ]}>
        <Ionicons name="share-social-outline" size={compact ? 16 : 18} color={colors.accentText} />
        <Text style={[s.text, compact && s.textCompact]}>{t('share.button')}</Text>
      </Pressable>
      <Toast visible={toast} onHide={() => setToast(false)} message={t('share.linkCopied')} />
    </>
  );
}

function Toast({ visible, onHide, message }: { visible: boolean; onHide: () => void; message: string }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onHide}>
      <Pressable style={s.toastLayer} onPress={onHide}>
        <View style={[s.toast, { marginBottom: insets.bottom + spacing.xl }]} accessibilityRole="alert">
          <Text style={s.toastText}>{message}</Text>
        </View>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accent,
    borderRadius: radius,
    paddingVertical: 12,
    paddingHorizontal: spacing.lg,
    minHeight: 46,
  },
  compact: { paddingVertical: 8, paddingHorizontal: spacing.md, minHeight: 36, gap: spacing.xs },
  text: { color: colors.accentText, fontSize: 16, fontWeight: '600' },
  textCompact: { fontSize: 14 },
  toastLayer: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  toast: {
    backgroundColor: colors.text,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderRadius: radius + 4,
    maxWidth: maxContentWidth - spacing.xl,
  },
  toastText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
