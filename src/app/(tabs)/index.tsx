import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AREAS } from '@/domain/location';
import type { ExchangeRequest } from '@/domain/types';
import { PersonAvatar } from '@/features/common';
import { MatchCard } from '@/features/MatchCard';
import { useAppStore } from '@/store/appStore';
import { useData, useMe, useMyRequests, useOpportunities, useRecommendations, useReputations } from '@/store/selectors';
import { AvatarStack, Card, IconButton, PressableScale, Screen, SectionHeader, Text } from '@/ui/components';
import { colors, radius, spacing } from '@/ui/theme';
import { avatarImages } from '@/data/images';
import { getGreeting } from '@/utils/time';

export default function HomeScreen() {
  const me = useMe();
  const requests = useMyRequests();
  const latest = requests[0];

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text variant="callout" color="textSecondary">
            {getGreeting(new Date().getHours())}
          </Text>
          <Text variant="title1">{me.firstName}</Text>
        </View>
        <PressableScale onPress={() => router.navigate('/profile')} accessibilityRole="button" accessibilityLabel="Your profile">
          <PersonAvatar person={me} size={44} />
        </PressableScale>
      </View>

      <PressableScale
        onPress={() => router.push('/request/new')}
        accessibilityRole="button"
        accessibilityLabel="Create a request. What do you need help with?"
        style={styles.ask}
      >
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="title3" style={{ color: colors.onPrimary }}>
            What do you need help with?
          </Text>
          <Text variant="callout" style={{ color: 'rgba(255,255,255,0.85)' }}>
            Tell us what you need and what you can offer. We’ll find people who fit both sides.
          </Text>
        </View>
        <View style={styles.askIcon}>
          <Feather name="plus" size={24} color={colors.primary} />
        </View>
      </PressableScale>

      <LearningBanner />

      {requests.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title="Your requests" />
          <View style={{ gap: spacing.sm }}>
            {requests.map((r) => (
              <RequestRow key={r.id} request={r} />
            ))}
          </View>
        </View>
      ) : null}

      {latest ? <TopMatches request={latest} /> : null}

      <SkillsInDemand />

      <Text variant="caption" color="textTertiary" align="center" style={{ marginTop: spacing.xl }}>
        {AREAS[me.area].label} · Ann Arbor
      </Text>
    </Screen>
  );
}

function RequestRow({ request }: { request: ExchangeRequest }) {
  const run = useRecommendations(request.id);
  const data = useData();
  const results = run?.results ?? [];
  return (
    <Card onPress={() => router.push({ pathname: '/request/[id]', params: { id: request.id } })} style={{ gap: spacing.sm }}>
      <View style={{ gap: 2 }}>
        <Text variant="caption" color="textSecondary">
          You need
        </Text>
        <Text variant="bodyStrong" numberOfLines={2}>
          {request.need}
        </Text>
      </View>
      <Text variant="callout" color="textSecondary" numberOfLines={1}>
        In return: {request.offers.join(', ')}
      </Text>
      <View style={styles.requestFooter}>
        {results.length > 0 ? (
          <AvatarStack
            size={28}
            people={results.slice(0, 4).map((r) => {
              const p = data.profiles[r.candidateId]!;
              return { name: p.name, source: p.avatarKey ? avatarImages[p.avatarKey] : undefined };
            })}
          />
        ) : null}
        <Text variant="calloutStrong" color="primary" style={{ flex: 1 }}>
          {results.length === 0 ? 'No matches yet' : `${results.length} ${results.length === 1 ? 'match' : 'matches'}`}
        </Text>
        <Feather name="chevron-right" size={20} color={colors.textTertiary} />
      </View>
    </Card>
  );
}

function TopMatches({ request }: { request: ExchangeRequest }) {
  const run = useRecommendations(request.id);
  const data = useData();
  const reps = useReputations();
  const top = (run?.results ?? []).slice(0, 2);
  if (top.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader
        title="Recommended partners"
        actionLabel="See all"
        onAction={() => router.push({ pathname: '/request/[id]', params: { id: request.id } })}
      />
      <Text variant="callout" color="textSecondary" style={{ marginBottom: spacing.sm }} numberOfLines={1}>
        For “{request.need}”
      </Text>
      <View style={{ gap: spacing.sm }}>
        {top.map((rec) => (
          <MatchCard
            key={rec.candidateId}
            rec={rec}
            person={data.profiles[rec.candidateId]!}
            rep={reps[rec.candidateId]}
            onPress={() => router.push({ pathname: '/match/[requestId]/[userId]', params: { requestId: request.id, userId: rec.candidateId } })}
          />
        ))}
      </View>
    </View>
  );
}

function SkillsInDemand() {
  const opps = useOpportunities().slice(0, 4);
  const data = useData();
  const learned = useAppStore((s) => s.data.lastLearning);
  if (opps.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader title="People who could use your skills" />
      <Text variant="callout" color="textSecondary" style={{ marginBottom: spacing.sm }}>
        Open requests your profile could help with{learned ? ', ranked with what you’ve enjoyed lately' : ''}.
      </Text>
      <Card padded={false}>
        {opps.map((o, i) => {
          const p = data.profiles[o.candidateId]!;
          return (
            <PressableScale
              key={o.requestId}
              onPress={() => router.push({ pathname: '/user/[id]', params: { id: p.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${p.name} needs ${o.need}`}
              style={[styles.oppRow, i > 0 && styles.oppDivider]}
              pressedStyle={{ transform: [] }}
            >
              <PersonAvatar person={p} size={44} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyStrong">{p.firstName}</Text>
                <Text variant="callout" numberOfLines={2}>
                  {o.need}
                </Text>
                <Text variant="caption" color="textSecondary">
                  Your {o.yourSkill.toLowerCase()}
                  {o.willingness === 'ask_first' ? ' (ask first)' : ''} · {o.proximityLabel}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </Card>
    </View>
  );
}

function LearningBanner() {
  const learning = useAppStore((s) => s.data.lastLearning);
  const clear = useAppStore((s) => s.clearLearning);
  const data = useData();
  if (!learning) return null;
  const partner = data.profiles[learning.partnerId];
  const top = learning.preferenceChanges.slice(0, 2);
  const moved = learning.rankChanges.filter((r) => r.after < r.before).sort((a, b) => a.after - b.after)[0];
  return (
    <Card variant="outlined" style={styles.learning}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
        <View style={styles.learningIcon}>
          <Feather name="trending-up" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="bodyStrong">Updated from your swap with {partner?.firstName}</Text>
          <Text variant="callout" color="textSecondary">
            {top.map((t) => t.label).join(' and ')} now count a little more when we rank suggestions.
            {moved ? ` ${data.profiles[moved.candidateId]?.firstName} moved from #${moved.before} to #${moved.after} below.` : ''}
          </Text>
        </View>
        <IconButton icon="x" accessibilityLabel="Dismiss" onPress={clear} color={colors.textSecondary} style={{ marginTop: -10, marginRight: -10 }} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: spacing.md, paddingBottom: spacing.lg },
  ask: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  askIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  section: { marginTop: spacing.xl },
  requestFooter: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  oppRow: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, alignItems: 'flex-start' },
  oppDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  learning: { marginTop: spacing.md, borderColor: colors.primary, backgroundColor: colors.primarySoft },
  learningIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
