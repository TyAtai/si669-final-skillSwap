import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ExchangeSummary, PersonAvatar, Stars, SWAP_STATUS_META } from '@/features/common';
import { useAppStore } from '@/store/appStore';
import { useData } from '@/store/selectors';
import { Button, EmptyState, Screen, Tag, Text } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

const FORMAT_LABEL = { in_person: 'In person', remote: 'Video call', either: 'In person or video' } as const;

export default function SwapDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const accept = useAppStore((s) => s.acceptSwap);
  const decline = useAppStore((s) => s.declineSwap);
  const cancel = useAppStore((s) => s.cancelSwap);
  const markComplete = useAppStore((s) => s.markComplete);

  const swap = data.swaps[id];
  const partner = swap ? data.profiles[swap.partnerId] : undefined;
  if (!swap || !partner) return <EmptyState title="Swap not found" />;

  const status = SWAP_STATUS_META[swap.status];
  const myReview = data.reviews.find((r) => r.swapId === swap.id && r.authorId === data.currentUserId);
  const theirReview = data.reviews.find((r) => r.swapId === swap.id && r.authorId === partner.id);
  const iAccepted = swap.acceptedVersion.user === swap.version;

  let footer: ReactNode = null;
  if (swap.status === 'proposed' && !iAccepted) {
    footer = (
      <View style={styles.row}>
        <Button label="Decline" variant="secondary" size="lg" onPress={() => decline(swap.id)} />
        <Button label={`Accept version ${swap.version}`} size="lg" style={{ flex: 1 }} onPress={() => accept(swap.id)} />
      </View>
    );
  } else if (swap.status === 'proposed') {
    footer = (
      <View style={{ gap: spacing.xs }}>
        <Text variant="callout" color="textSecondary" align="center">
          Waiting for {partner.firstName} to accept version {swap.version}
        </Text>
        <Button
          label="Edit terms"
          variant="secondary"
          size="lg"
          fullWidth
          onPress={() => router.push({ pathname: '/proposal/new', params: { swapId: swap.id } })}
        />
      </View>
    );
  } else if (swap.status === 'active') {
    footer = swap.completionConfirmed.user ? (
      <Text variant="callout" color="textSecondary" align="center" style={{ paddingVertical: spacing.sm }}>
        You marked it complete. Waiting for {partner.firstName} to confirm…
      </Text>
    ) : (
      <Button
        label="Mark as complete"
        icon="check"
        size="lg"
        fullWidth
        onPress={() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          markComplete(swap.id);
        }}
      />
    );
  } else if (swap.status === 'completed' && !myReview) {
    footer = (
      <Button label={`Review ${partner.firstName}`} icon="star" size="lg" fullWidth onPress={() => router.push({ pathname: '/review/[swapId]', params: { swapId: swap.id } })} />
    );
  }

  return (
    <Screen edges={[]} footer={footer}>
      <View style={styles.header}>
        <PersonAvatar person={partner} size={56} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="title2">Swap with {partner.firstName}</Text>
          <Tag label={status.label} tone={status.tone} />
        </View>
      </View>

      <View style={styles.section}>
        <ExchangeSummary give={swap.terms.userGives} get={swap.terms.partnerGives} getLabel={`${partner.firstName} gives you`} />
        <View style={styles.facts}>
          <Fact icon={swap.terms.format === 'remote' ? 'video' : 'users'} label={FORMAT_LABEL[swap.terms.format]} />
          {swap.terms.location ? <Fact icon="map-pin" label={swap.terms.location} /> : null}
          {swap.terms.timing ? <Fact icon="clock" label={swap.terms.timing} /> : null}
        </View>
        {swap.terms.details ? (
          <Text variant="callout" color="textSecondary" style={{ marginTop: spacing.sm }}>
            {swap.terms.details}
          </Text>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text variant="title3" style={{ marginBottom: spacing.sm }}>
          Agreement
        </Text>
        <AgreeRow label="You" ok={iAccepted || swap.status === 'active' || swap.status === 'completed'} />
        <AgreeRow label={partner.firstName} ok={swap.acceptedVersion.partner === swap.version} />
        <Text variant="caption" color="textSecondary" style={{ marginTop: spacing.xs }}>
          Both of you must accept the same version. Editing the terms resets acceptance.
        </Text>
      </View>

      <View style={styles.section}>
        <Text variant="title3" style={{ marginBottom: spacing.sm }}>
          Timeline
        </Text>
        {swap.history.map((h, i) => (
          <View key={`${h.at}-${i}`} style={styles.timelineRow}>
            <View style={[styles.dot, i === swap.history.length - 1 && { backgroundColor: colors.primary }]} />
            <Text variant="callout" style={{ flex: 1 }}>
              {h.label}
            </Text>
            <Text variant="caption" color="textTertiary">
              {new Date(h.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </Text>
          </View>
        ))}
      </View>

      {myReview || theirReview ? (
        <View style={styles.section}>
          <Text variant="title3" style={{ marginBottom: spacing.sm }}>
            Reviews
          </Text>
          {myReview ? <ReviewBlock title={`You reviewed ${partner.firstName}`} rating={myReview.rating} comment={myReview.comment} /> : null}
          {theirReview ? <ReviewBlock title={`${partner.firstName} reviewed you`} rating={theirReview.rating} comment={theirReview.comment} /> : null}
        </View>
      ) : null}

      <View style={[styles.section, styles.row]}>
        <Button label={`Message ${partner.firstName}`} variant="ghost" size="sm" icon="message-circle" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: swap.conversationId } })} />
        {swap.status === 'proposed' || swap.status === 'active' ? (
          <Button label="Cancel swap" variant="ghost" size="sm" onPress={() => cancel(swap.id)} style={{ marginLeft: 'auto' }} />
        ) : null}
      </View>
    </Screen>
  );
}

function Fact({ icon, label }: { icon: keyof typeof Feather.glyphMap; label: string }) {
  return (
    <View style={styles.fact}>
      <Feather name={icon} size={15} color={colors.textSecondary} />
      <Text variant="callout">{label}</Text>
    </View>
  );
}

function AgreeRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <View style={styles.agree}>
      <Feather name={ok ? 'check-circle' : 'circle'} size={18} color={ok ? colors.primary : colors.textTertiary} />
      <Text variant="body" style={{ flex: 1 }}>
        {label}
      </Text>
      <Text variant="caption" color={ok ? 'primary' : 'textTertiary'}>
        {ok ? 'Accepted' : 'Not yet'}
      </Text>
    </View>
  );
}

function ReviewBlock({ title, rating, comment }: { title: string; rating: number; comment?: string }) {
  return (
    <View style={{ gap: 2, marginBottom: spacing.md }}>
      <Text variant="calloutStrong">{title}</Text>
      <Stars value={rating} size={18} label="Rating" />
      {comment ? (
        <Text variant="callout" color="textSecondary">
          “{comment}”
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  section: { paddingVertical: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.md },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  agree: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 },
  timelineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.borderStrong },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
