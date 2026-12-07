import { Feather } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CLASSIFICATION_META } from '@/features/classification';
import { PersonAvatar } from '@/features/common';
import { SwapCard } from '@/features/SwapCard';
import { useAppStore } from '@/store/appStore';
import { useData } from '@/store/selectors';
import { Button, EmptyState, PressableScale, Text } from '@/ui/components';
import { colors, maxFontScale, radius, spacing, typography } from '@/ui/theme';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const insets = useSafeAreaInsets();
  const sendMessage = useAppStore((s) => s.sendMessage);
  const markRead = useAppStore((s) => s.markRead);
  const [draft, setDraft] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);

  const conv = data.conversations[id];
  const partner = conv ? data.profiles[conv.partnerId] : undefined;
  const messages = useMemo(() => data.messages.filter((m) => m.conversationId === id), [data.messages, id]);
  const openSwap = Object.values(data.swaps).find((s) => s.conversationId === id && (s.status === 'proposed' || s.status === 'active'));
  const request = conv?.requestId ? data.requests[conv.requestId] : undefined;

  useEffect(() => {
    if (conv) markRead(id);
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, id]);

  if (!conv || !partner) return <EmptyState title="Conversation not found" />;

  const send = () => {
    sendMessage(id, draft);
    setDraft('');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 44}>
      <Stack.Screen
        options={{
          headerTitle: () => (
            <PressableScale
              onPress={() => router.push({ pathname: '/user/[id]', params: { id: partner.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${partner.name} profile`}
              style={styles.headerTitle}
            >
              <PersonAvatar person={partner} size={30} />
              <Text variant="bodyStrong">{partner.name}</Text>
            </PressableScale>
          ),
        }}
      />
      <ScrollView ref={scroll} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })} contentContainerStyle={styles.list} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled">
        <View style={styles.notice}>
          <Feather name="info" size={13} color={colors.textSecondary} />
          <Text variant="caption" color="textSecondary" style={{ flex: 1 }}>
            Demo: {partner.firstName}’s replies are simulated. Your messages and swaps are saved on this device.
          </Text>
        </View>

        {request ? (
          <Text variant="caption" color="textTertiary" align="center" style={{ marginBottom: spacing.sm }}>
            Started from your request “{request.need}”
            {conv.origin ? ` · ${CLASSIFICATION_META[conv.origin.classification].label}` : ''}
          </Text>
        ) : null}

        {messages.length === 0 ? (
          <View style={styles.empty}>
            <PersonAvatar person={partner} size={64} />
            <Text variant="title3" align="center">
              Say hi to {partner.firstName}
            </Text>
            <Text variant="callout" color="textSecondary" align="center">
              A recommendation isn’t an agreement. Chat first, then propose a swap you both like.
            </Text>
          </View>
        ) : null}

        {messages.map((m) => {
          if (m.from === 'system') {
            return (
              <Text key={m.id} variant="caption" color="textSecondary" align="center" style={{ marginVertical: spacing.xs }}>
                {m.text}
              </Text>
            );
          }
          const mine = m.from === data.currentUserId;
          const swap = m.swapId ? data.swaps[m.swapId] : undefined;
          return (
            <View key={m.id} style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 6, marginVertical: swap && mine ? spacing.sm : 0 }}>
              {swap && mine ? (
                <Text variant="caption" color="textSecondary">
                  {m.text}
                </Text>
              ) : (
                <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                  <Text variant="body" style={{ color: mine ? colors.onPrimary : colors.text }}>
                    {m.text}
                  </Text>
                </View>
              )}
              {swap && mine ? (
                <View style={{ width: '90%' }}>
                  <SwapCard compact swap={swap} partner={partner} onPress={() => router.push({ pathname: '/swap/[id]', params: { id: swap.id } })} />
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      <View style={[styles.composerWrap, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
        {openSwap ? (
          <PressableScale
            onPress={() => router.push({ pathname: '/swap/[id]', params: { id: openSwap.id } })}
            style={styles.swapStrip}
            accessibilityRole="button"
            pressedStyle={{ transform: [] }}
          >
            <Feather name="repeat" size={15} color={colors.primary} />
            <Text variant="calloutStrong" color="primary" style={{ flex: 1 }}>
              {openSwap.status === 'active' ? 'Swap in progress' : 'Proposal pending'} · View swap
            </Text>
            <Feather name="chevron-right" size={16} color={colors.primary} />
          </PressableScale>
        ) : (
          <Button
            label="Propose a swap"
            icon="repeat"
            variant="secondary"
            size="sm"
            style={{ marginBottom: spacing.xs }}
            onPress={() => router.push({ pathname: '/proposal/new', params: { conversationId: id } })}
          />
        )}
        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={`Message ${partner.firstName}`}
            placeholderTextColor={colors.textTertiary}
            style={styles.input}
            multiline
            maxFontSizeMultiplier={maxFontScale}
            accessibilityLabel="Message"
          />
          <PressableScale
            onPress={send}
            disabled={!draft.trim()}
            accessibilityRole="button"
            accessibilityLabel="Send"
            style={[styles.send, !draft.trim() && { opacity: 0.4 }]}
          >
            <Feather name="arrow-up" size={20} color={colors.onPrimary} />
          </PressableScale>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  headerTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  list: { padding: spacing.lg, gap: spacing.md },
  notice: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    marginBottom: spacing.sm,
  },
  empty: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
  bubble: { maxWidth: '82%', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.lg },
  mine: { backgroundColor: colors.primary, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.surface, borderBottomLeftRadius: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  composerWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  swapStrip: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xs, marginBottom: spacing.xs },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    minHeight: 44,
    maxHeight: 120,
    paddingHorizontal: spacing.md,
    paddingTop: 11,
    paddingBottom: 11,
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
  },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
