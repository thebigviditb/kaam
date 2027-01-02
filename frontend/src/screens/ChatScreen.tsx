import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isApiError } from '@/api/client';
import { useMarkRead, useMe, useMessages, useMyConnections, useSendMessage, useUpdateMe } from '@/api/hooks';
import type { ChatMessage, Connection, HinglishDisplay, Role } from '@/api/types';
import { AppLanguageToggle } from '@/components/AppLanguageToggle';
import { Back } from '@/components/Back';
import { useBlockFlow } from '@/components/BlockUser';
import { HinglishDisplayToggle } from '@/components/HinglishDisplayToggle';
import { ReportModal } from '@/components/ReportModal';
import { ErrorView, InlineMessage, Loading } from '@/components/ui';
import { useI18n } from '@/i18n';
import { displayPhone } from '@/lib/phone';
import { formatDayLabel, formatTime, isSameDay, parseServerDate } from '@/lib/time';
import { useScreenFocused } from '@/lib/useScreenFocused';
import { colors, maxContentWidth, radius, spacing, text } from '@/theme';

const MAX_BODY = 2000;

/** One accepted connection's chat room. Route param `id` is the connection id. */
export function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const me = useMe();
  const conns = useMyConnections();

  const role: Role = me.data?.role ?? 'worker';
  const fallback = role === 'worker' ? '/(worker)/connections' : '/(customer)/connections';
  const conn = conns.data?.find((c) => c.id === id) ?? null;

  if (!me.data || (conns.isPending && !conn)) {
    return (
      <View style={s.screen}>
        <Loading />
      </View>
    );
  }
  if (conns.isError && !conn) {
    return (
      <View style={s.screen}>
        <View style={s.content}>
          <Back fallback={fallback} always />
          <ErrorView message={conns.error.message} onRetry={() => conns.refetch()} />
        </View>
      </View>
    );
  }
  if (!conn) {
    return (
      <View style={s.screen}>
        <View style={s.content}>
          <Back fallback={fallback} always />
          <ErrorView message={t('chat.notFound')} />
        </View>
      </View>
    );
  }
  return <ChatRoom conn={conn} role={role} myId={me.data.id} hinglishDisplay={me.data.hinglish_display ?? null} />;
}

function ChatRoom({
  conn,
  role,
  myId,
  hinglishDisplay,
}: {
  conn: Connection;
  role: Role;
  myId: string;
  hinglishDisplay: HinglishDisplay | null;
}) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const accepted = conn.status === 'accepted';
  const other = role === 'worker' ? conn.customer : conn.worker;
  const otherName = other?.display_name ?? (role === 'worker' ? t('role.customer') : t('role.worker'));
  const otherId = role === 'worker' ? conn.customer_id : conn.worker_id;
  const phone = other?.phone ?? null;
  const fallback = role === 'worker' ? '/(worker)/connections' : '/(customer)/connections';

  // Off screen (another tab or back to the list) the chat stops polling and marking messages
  // read, so the unread badge still counts what arrives meanwhile.
  const focused = useScreenFocused();
  const messages = useMessages(conn.id, { enabled: accepted && focused });
  const send = useSendMessage(conn.id, myId);
  const sendAsync = send.mutateAsync;
  const markRead = useMarkRead(conn.id);
  const updateMe = useUpdateMe();

  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const blockFlow = useBlockFlow();
  // Ids of translated messages the reader has flipped to the original text.
  const [showingOriginal, setShowingOriginal] = useState<Set<string>>(() => new Set());
  const toggleOriginal = useCallback((id: string) => {
    setShowingOriginal((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const scrollRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);

  const data = messages.data;
  const list = useMemo(() => data ?? [], [data]);
  const lastIncomingId = [...list].reverse().find((m) => m.sender_id !== myId)?.id ?? null;
  // English readers who have not said how they want Hinglish shown get asked once,
  // under the first Hinglish message from the other party. Hindi readers always get
  // Hindi translations, so the question never applies to them.
  const hinglishPromptId =
    lang === 'en' && hinglishDisplay === null
      ? (list.find((m) => m.sender_id !== myId && m.lang === 'hinglish')?.id ?? null)
      : null;
  const chooseHinglish = useCallback(
    (v: HinglishDisplay) => {
      if (updateMe.isPending) return;
      updateMe.mutate({ hinglish_display: v });
    },
    [updateMe],
  );

  // Mark read on open, on coming back to the chat, and when a message lands while it is open.
  useEffect(() => {
    if (accepted && focused) markRead();
  }, [accepted, focused, lastIncomingId, markRead]);

  // Scrolling: open at the newest message without a visible scroll; afterwards follow new
  // messages only while the reader is at the bottom (or just sent one), so reading older
  // messages or tapping "Show original" on one never yanks the view down.
  const atBottom = useRef(true);
  const firstLayout = useRef(true);
  const followNext = useRef(false);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    atBottom.current = contentSize.height - (contentOffset.y + layoutMeasurement.height) < 80;
  }, []);
  const onContentSizeChange = useCallback(() => {
    if (firstLayout.current) {
      firstLayout.current = false;
      scrollRef.current?.scrollToEnd({ animated: false });
    } else if (atBottom.current || followNext.current) {
      scrollRef.current?.scrollToEnd({ animated: true });
    }
    followNext.current = false;
  }, []);

  const openProfile = () => {
    if (role === 'worker') router.push({ pathname: '/(worker)/customers/[id]', params: { id: otherId } });
    else router.push({ pathname: '/(customer)/workers/[id]', params: { id: otherId } });
  };

  const submit = useCallback(() => {
    const body = draft.trim();
    if (!body) return;
    setSendError(null);
    setDraft('');
    followNext.current = true;
    // Quick messages in a row are fine: each send is independent (mutateAsync, not mutate, so
    // every failure is caught, not only the latest), and a failed one comes back to the box.
    sendAsync(body.slice(0, MAX_BODY)).catch((e: unknown) => {
      setSendError(isApiError(e, 403) ? t('chat.notAccepted') : t('chat.sendFailed'));
      setDraft((d) => (d ? `${body}\n${d}` : body));
    });
    inputRef.current?.focus();
  }, [draft, sendAsync, t]);

  const groups = useMemo(() => groupByDay(list), [list]);

  return (
    <KeyboardAvoidingView
      style={s.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={insets.top}>
      <View style={[s.content, { paddingTop: insets.top + spacing.sm }]}>
        <View style={s.header}>
          <Back fallback={fallback} always />
          <Pressable
            onPress={openProfile}
            accessibilityRole="button"
            accessibilityLabel={t('chat.viewProfile')}
            style={({ pressed }) => [s.headerName, pressed && { opacity: 0.7 }]}>
            <Text style={text.h2} numberOfLines={1}>
              {otherName}
            </Text>
            <Text style={text.small}>{t('chat.viewProfile')}</Text>
          </Pressable>
          <AppLanguageToggle compact />
          {phone ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={t('common.call', { phone: displayPhone(phone) })}
              onPress={() => Linking.openURL(`tel:${phone}`)}
              style={s.phoneBtn}
              {...({ href: `tel:${phone}` } as object)}>
              <Ionicons name="call-outline" size={22} color={colors.success} />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('chat.report', { name: otherName })}
            onPress={() => setReporting(true)}
            style={s.iconBtn}
            hitSlop={4}>
            <Ionicons name="flag-outline" size={22} color={colors.muted} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('block.button', { name: otherName })}
            onPress={() => void blockFlow(otherId, otherName)}
            style={s.iconBtn}
            hitSlop={4}
            testID="chat-block">
            <Ionicons name="ban-outline" size={22} color={colors.muted} />
          </Pressable>
        </View>
        <ReportModal
          visible={reporting}
          onClose={() => setReporting(false)}
          reportedUserId={otherId}
          reportedName={otherName}
          connectionId={conn.id}
        />

        {!accepted ? (
          <View style={s.center}>
            <Text style={[text.muted, { textAlign: 'center' }]}>{t('chat.notAccepted')}</Text>
          </View>
        ) : messages.isPending ? (
          <Loading />
        ) : messages.isError ? (
          <ErrorView
            message={isApiError(messages.error, 403) ? t('chat.notAccepted') : messages.error.message}
            onRetry={() => messages.refetch()}
          />
        ) : (
          <ScrollView
            ref={scrollRef}
            style={s.list}
            contentContainerStyle={s.listContent}
            keyboardShouldPersistTaps="handled"
            onScroll={onScroll}
            scrollEventThrottle={100}
            onContentSizeChange={onContentSizeChange}>
            {list.length === 0 ? (
              <View style={s.center}>
                <Text style={[text.muted, { textAlign: 'center' }]}>{t('chat.empty', { name: otherName })}</Text>
              </View>
            ) : (
              groups.map((g) => (
                <View key={g.key}>
                  <View style={s.dayRow}>
                    <Text style={s.dayLabel}>{formatDayLabel(g.date, lang, t)}</Text>
                  </View>
                  {g.items.map((m) => (
                    <React.Fragment key={m.id}>
                      <Bubble
                        m={m}
                        mine={m.sender_id === myId}
                        lang={lang}
                        original={showingOriginal.has(m.id)}
                        onToggleOriginal={toggleOriginal}
                      />
                      {m.id === hinglishPromptId ? (
                        <View style={s.hinglishPrompt} testID="hinglish-prompt">
                          <Text style={s.hinglishPromptText}>{t('chat.hinglishPrompt')}</Text>
                          <HinglishDisplayToggle
                            value={null}
                            onChange={chooseHinglish}
                            disabled={updateMe.isPending}
                            compact
                          />
                        </View>
                      ) : null}
                    </React.Fragment>
                  ))}
                </View>
              ))
            )}
          </ScrollView>
        )}

        {sendError ? <InlineMessage message={sendError} /> : null}

        {accepted ? (
          <View style={[s.composer, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
            <TextInput
              ref={inputRef}
              value={draft}
              onChangeText={setDraft}
              placeholder={t('chat.placeholder')}
              placeholderTextColor={colors.muted}
              multiline
              maxLength={MAX_BODY}
              blurOnSubmit={false}
              style={s.input}
              accessibilityLabel={t('chat.placeholder')}
              onKeyPress={(e) => {
                // Enter sends on web; Shift+Enter inserts a newline.
                if (Platform.OS !== 'web') return;
                const ke = e.nativeEvent as unknown as { key: string; shiftKey?: boolean; isComposing?: boolean };
                // Not while an input method (e.g. Hindi transliteration) is still composing a word.
                if (ke.key === 'Enter' && !ke.shiftKey && !ke.isComposing) {
                  (e as unknown as { preventDefault?: () => void }).preventDefault?.();
                  submit();
                }
              }}
            />
            <Pressable
              onPress={submit}
              disabled={!draft.trim()}
              accessibilityRole="button"
              accessibilityLabel={t('chat.send')}
              style={({ pressed }) => [
                s.sendBtn,
                !draft.trim() && { opacity: 0.4 },
                pressed && { opacity: 0.8 },
              ]}>
              <Ionicons name="send" size={20} color={colors.accentText} />
            </Pressable>
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

/**
 * One message. When the server supplied `translated_body` (the message in the
 * reader's language) that is shown by default with a "Translated" tag and a
 * link to flip to the original; optimistic sends never have one.
 */
function Bubble({
  m,
  mine,
  lang,
  original,
  onToggleOriginal,
}: {
  m: ChatMessage;
  mine: boolean;
  lang: string;
  original: boolean;
  onToggleOriginal: (id: string) => void;
}) {
  const { t } = useI18n();
  const pending = m.id.startsWith('tmp-');
  const translated = !pending && typeof m.translated_body === 'string' && m.translated_body.length > 0;
  const showTranslation = translated && !original;
  const bodyText = showTranslation ? (m.translated_body as string) : m.body;
  const metaColor = mine ? s.timeMine : s.timeTheirs;
  return (
    <View style={[s.bubbleRow, mine ? s.bubbleRowMine : s.bubbleRowTheirs]}>
      <View style={[s.bubble, mine ? s.bubbleMine : s.bubbleTheirs, pending && { opacity: 0.6 }]}>
        <Text style={[s.bubbleText, mine && { color: colors.accentText }]}>{bodyText}</Text>
        {translated ? (
          <Pressable
            onPress={() => onToggleOriginal(m.id)}
            accessibilityRole="button"
            hitSlop={6}
            style={({ pressed }) => [s.toggle, pressed && { opacity: 0.6 }]}>
            <Text style={[s.toggleText, metaColor]}>
              {showTranslation ? t('chat.showOriginal') : t('chat.showTranslation')}
            </Text>
          </Pressable>
        ) : null}
        <View style={s.metaRow}>
          {showTranslation ? <Text style={[s.translatedTag, metaColor]}>{t('chat.translated')}</Text> : null}
          <Text style={[s.time, metaColor]}>{formatTime(parseServerDate(m.created_at), lang)}</Text>
        </View>
      </View>
    </View>
  );
}

function groupByDay(list: ChatMessage[]): { key: string; date: Date; items: ChatMessage[] }[] {
  const out: { key: string; date: Date; items: ChatMessage[] }[] = [];
  for (const m of list) {
    const d = parseServerDate(m.created_at);
    const last = out[out.length - 1];
    if (last && isSameDay(last.date, d)) last.items.push(m);
    else out.push({ key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${out.length}`, date: d, items: [m] });
  }
  return out;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerName: { flex: 1, minWidth: 0 },
  phoneBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.successSoft,
  },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  list: { flex: 1 },
  listContent: { paddingVertical: spacing.md, flexGrow: 1, justifyContent: 'flex-end' },
  center: { flex: 1, paddingVertical: spacing.xl, alignItems: 'center', justifyContent: 'center' },
  dayRow: { alignItems: 'center', marginVertical: spacing.sm },
  dayLabel: {
    fontSize: 12,
    color: colors.muted,
    backgroundColor: colors.bgAlt,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  bubbleRow: { flexDirection: 'row', marginVertical: 3 },
  bubbleRowMine: { justifyContent: 'flex-end' },
  bubbleRowTheirs: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  bubbleMine: { backgroundColor: colors.accent, borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: colors.bgAlt, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 15, lineHeight: 21, color: colors.text },
  hinglishPrompt: { alignSelf: 'flex-start', maxWidth: '80%', marginTop: 2, marginBottom: spacing.sm, gap: 6 },
  hinglishPromptText: { fontSize: 12, lineHeight: 16, color: colors.muted },
  toggle: { alignSelf: 'flex-start', marginTop: 4 },
  toggleText: { fontSize: 12, textDecorationLine: 'underline' },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6, marginTop: 3 },
  translatedTag: { fontSize: 10, fontStyle: 'italic' },
  time: { fontSize: 11 },
  timeMine: { color: 'rgba(255,255,255,0.8)' },
  timeTheirs: { color: colors.muted },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius + 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
