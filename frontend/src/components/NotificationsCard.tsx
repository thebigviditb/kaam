import React, { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Button, Card, InlineMessage, Toggle } from '@/components/ui';
import { useI18n } from '@/i18n';
import { disablePush, enablePush, isIOS, isStandalone, refreshPushStatus, usePushStatus } from '@/lib/push';
import { spacing, text } from '@/theme';

const isNative = Platform.OS !== 'web';

/**
 * Settings card: turn message notifications on or off for this phone or browser.
 * - iPhone/Android app: the toggle registers or removes this phone. If notifications were
 *   refused, only the phone's own settings can allow them again, so it links there.
 * - Web: renders nothing where push can't work; on iPhone Safari (not installed) it explains
 *   the Home Screen step instead of showing a toggle.
 */
export function NotificationsCard({ style }: { style?: ViewStyle }) {
  const { t } = useI18n();
  const status = usePushStatus();
  const [busy, setBusy] = useState(false);
  // The Toggle's Pressable and Switch can both fire on one web click; state alone is too slow to dedupe.
  const inFlight = useRef(false);
  const [error, setError] = useState<string | null>(null);

  // Coming back from phone or browser settings: show what was changed there.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refreshPushStatus();
    });
    return () => sub.remove();
  }, []);

  const iosBrowser = !isNative && isIOS() && !isStandalone();
  if (!status.supported && !iosBrowser) return null;

  const onChange = async (on: boolean) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      if (on) {
        const result = await enablePush();
        if (result !== 'granted' && result !== 'denied') setError(t('push.error'));
      } else {
        await disablePush();
      }
    } catch {
      setError(t('push.error'));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <Card style={StyleSheet.flatten([s.card, style])}>
      <Text style={text.h3} testID="notifications-card">
        {t('push.title')}
      </Text>
      {iosBrowser ? (
        <Text style={text.muted}>{t('push.iosHint')}</Text>
      ) : status.permission === 'denied' ? (
        isNative ? (
          <>
            <Text style={text.muted}>{t('push.blockedPhone')}</Text>
            <Button
              title={t('push.openSettings')}
              variant="ghost"
              small
              onPress={() => void Linking.openSettings().catch(() => undefined)}
            />
          </>
        ) : (
          <Text style={text.muted}>{t('push.blocked')}</Text>
        )
      ) : (
        <View style={busy && { opacity: 0.6 }}>
          <Toggle label={t('push.toggle')} value={status.subscribed} onChange={(v) => void onChange(v)} />
        </View>
      )}
      {error ? <InlineMessage message={error} /> : null}
    </Card>
  );
}

const s = StyleSheet.create({
  card: { gap: spacing.sm },
});
