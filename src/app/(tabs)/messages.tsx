import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { PersonAvatar } from '@/features/common';
import { useConversations } from '@/store/selectors';
import { EmptyState, PressableScale, Screen, Text } from '@/ui/components';
import { colors, fontFamily, spacing } from '@/ui/theme';
import { timeAgo } from '@/utils/time';
import { useNow } from '@/utils/useNow';

export default function MessagesScreen() {
  const convs = useConversations();
  const now = useNow();

  return (
    <Screen padded={false}>
      <Text variant="title1" style={{ paddingTop: spacing.md, paddingBottom: spacing.md, paddingHorizontal: spacing.lg }}>
        Messages
      </Text>
      {convs.length === 0 ? (
        <EmptyState icon="message-circle" title="No conversations yet" message="Message someone from your matches to start talking about a swap." />
      ) : (
        convs.map(({ conversation, partner, last, unread }) => (
          <PressableScale
            key={conversation.id}
            onPress={() => router.push({ pathname: '/chat/[id]', params: { id: conversation.id } })}
            accessibilityRole="button"
            accessibilityLabel={`${partner.name}${unread ? `, ${unread} unread` : ''}`}
            style={styles.row}
            pressedStyle={{ transform: [], backgroundColor: colors.surfacePressed }}
          >
            <PersonAvatar person={partner} size={52} />
            <View style={styles.body}>
              <View style={styles.top}>
                <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                  {partner.name}
                </Text>
                {last ? (
                  <Text variant="caption" color="textTertiary">
                    {timeAgo(last.at, now)}
                  </Text>
                ) : null}
              </View>
              <View style={styles.top}>
                <Text
                  variant="callout"
                  color={unread ? 'text' : 'textSecondary'}
                  numberOfLines={2}
                  style={[{ flex: 1 }, unread ? { fontFamily: fontFamily.medium } : null]}
                >
                  {last ? last.text : 'New conversation'}
                </Text>
                {unread ? <View style={styles.dot} /> : null}
              </View>
            </View>
          </PressableScale>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, alignItems: 'center' },
  body: { flex: 1, gap: 2, paddingBottom: spacing.md, marginBottom: -spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
});
