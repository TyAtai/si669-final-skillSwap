import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { PersonAvatar, Stars } from '@/features/common';
import { useAppStore, type LearningSummary } from '@/store/appStore';
import { useData } from '@/store/selectors';
import { Button, EmptyState, Screen, Text, TextField, useToast } from '@/ui/components';
import { colors, radius, spacing } from '@/ui/theme';

export default function ReviewScreen() {
  const { swapId } = useLocalSearchParams<{ swapId: string }>();
  const data = useData();
  const submitReview = useAppStore((s) => s.submitReview);
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [reliability, setReliability] = useState(5);
  const [communication, setCommunication] = useState(5);
  const [asAgreed, setAsAgreed] = useState(true);
  const [comment, setComment] = useState('');
  const [learning, setLearning] = useState<LearningSummary | null>(null);

  const swap = data.swaps[swapId];
  const partner = swap ? data.profiles[swap.partnerId] : undefined;
  if (!swap || !partner) return <EmptyState title="Swap not found" />;

  if (learning) return <LearningResult learning={learning} />;

  const submit = () => {
    try {
      const result = submitReview(swap.id, { rating, reliability, communication, completedAsAgreed: asAgreed, comment: comment.trim() || undefined });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setLearning(result);
    } catch (e) {
      toast.show((e as Error).message, 'error');
    }
  };

  return (
    <Screen edges={[]} contentStyle={{ paddingTop: spacing.lg }} footer={<Button label="Submit review" size="lg" fullWidth onPress={submit} />}>
      <View style={styles.who}>
        <PersonAvatar person={partner} size={64} />
        <Text variant="title2" align="center">
          How was your swap with {partner.firstName}?
        </Text>
        <Text variant="callout" color="textSecondary" align="center">
          {swap.terms.userGives} ⇄ {swap.terms.partnerGives}
        </Text>
      </View>

      <RatingRow label="Overall" value={rating} onChange={setRating} />
      <RatingRow label="Reliability" value={reliability} onChange={setReliability} />
      <RatingRow label="Communication" value={communication} onChange={setCommunication} />

      <View style={styles.toggle}>
        <Text variant="bodyStrong" style={{ flex: 1 }}>
          Completed as agreed
        </Text>
        <Switch value={asAgreed} onValueChange={setAsAgreed} trackColor={{ true: colors.primary, false: colors.borderStrong }} />
      </View>

      <TextField label="A few words (optional, public)" value={comment} onChangeText={setComment} placeholder={`What was it like swapping with ${partner.firstName}?`} multiline />
      <Text variant="caption" color="textSecondary" style={{ marginTop: spacing.sm }}>
        Only people who completed a swap together can review each other.
      </Text>
    </Screen>
  );
}

function RatingRow({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <View style={styles.ratingRow}>
      <Text variant="bodyStrong" style={{ flex: 1 }}>
        {label}
      </Text>
      <Stars value={value} onChange={onChange} size={28} label={label} />
    </View>
  );
}

function LearningResult({ learning }: { learning: LearningSummary }) {
  const data = useData();
  const partner = data.profiles[learning.partnerId]!;
  const ups = learning.rankChanges.filter((r) => r.after < r.before).sort((a, b) => a.after - b.after).slice(0, 3);
  return (
    <Screen edges={[]} contentStyle={{ paddingTop: spacing.xl }} footer={<Button label="Done" size="lg" fullWidth onPress={() => router.dismissAll()} />}>
      <View style={styles.doneIcon}>
        <Feather name="check" size={30} color={colors.primary} />
      </View>
      <Text variant="title1" align="center">
        Thanks for the review
      </Text>
      <Text variant="body" color="textSecondary" align="center" style={{ marginTop: spacing.xs, marginBottom: spacing.xl }}>
        {partner.firstName}’s reputation is updated. Here’s what SkillSwap learned from this swap.
      </Text>

      <Text variant="title3" style={{ marginBottom: spacing.sm }}>
        Your preferences
      </Text>
      <View style={styles.card}>
        {learning.preferenceChanges.slice(0, 4).map((c) => (
          <View key={c.label} style={styles.prefRow}>
            <Text variant="body" style={{ flex: 1 }}>
              {c.label}
            </Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${Math.round(Math.max(0, c.after) * 100)}%` }]} />
            </View>
            <Text variant="caption" color="textSecondary" style={{ width: 44, textAlign: 'right' }}>
              {c.after > 0 ? '+' : ''}
              {c.after.toFixed(2)}
            </Text>
          </View>
        ))}
        <Text variant="caption" color="textSecondary" style={{ marginTop: spacing.xs }}>
          Weights start at 0 and stay between −1 and +1. Your explicit requests always come first.
        </Text>
      </View>

      {ups.length > 0 ? (
        <>
          <Text variant="title3" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
            People who could use your skills
          </Text>
          <View style={styles.card}>
            {ups.map((r) => {
              const p = data.profiles[r.candidateId]!;
              return (
                <View key={r.candidateId} style={styles.rankRow}>
                  <PersonAvatar person={p} size={36} />
                  <Text variant="body" style={{ flex: 1 }}>
                    {p.firstName}
                  </Text>
                  <Text variant="callout" color="textSecondary">
                    #{r.before}
                  </Text>
                  <Feather name="arrow-right" size={14} color={colors.textSecondary} />
                  <Text variant="calloutStrong" color="primary">
                    #{r.after}
                  </Text>
                </View>
              );
            })}
            <Text variant="caption" color="textSecondary" style={{ marginTop: spacing.xs }}>
              Rankings are recalculated from the updated weights.
            </Text>
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xl },
  ratingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  toggle: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, marginBottom: spacing.lg },
  doneIcon: { alignSelf: 'center', width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, gap: spacing.xs },
  prefRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
  barTrack: { width: 80, height: 6, borderRadius: 3, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
});
