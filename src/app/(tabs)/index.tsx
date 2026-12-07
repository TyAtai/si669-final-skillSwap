import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { avatarImages } from '@/data/images';
import { AREAS } from '@/domain/location';
import type { ExchangeRequest } from '@/domain/types';
import { PersonAvatar } from '@/features/common';
import { MatchPreview } from '@/features/MatchCard';
import { useAppStore } from '@/store/appStore';
import { useData, useMe, useMyRequests, useOpportunities, useRecommendations } from '@/store/selectors';
import { AvatarStack, Button, Card, IconButton, PressableScale, Screen, Text } from '@/ui/components';
import { colors, layout, radius, spacing } from '@/ui/theme';
import { getGreeting } from '@/utils/time';

export default function HomeScreen() {
  const me = useMe();
  const requests = useMyRequests();
  const latest = requests[0];

  return (
    <Screen bottomInset={spacing.xxxl}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="title3" color="textSecondary" style={{ fontFamily: 'Inter_500Medium' }}>
            {getGreeting(new Date().getHours())},
          </Text>
          <Text variant="display">{me.firstName}</Text>
          <View style={styles.area}>
            <Feather name="map-pin" size={14} color={colors.textSecondary} />
            <Text variant="callout" color="textSecondary">
              {AREAS[me.area].label}
            </Text>
          </View>
        </View>
        <PressableScale onPress={() => router.navigate('/profile')} accessibilityRole="button" accessibilityLabel="Your profile">
          <PersonAvatar person={me} size={60} />
        </PressableScale>
      </View>

      <View style={styles.hero}>
        <Text variant="title2">What do you need help with?</Text>
        <Text variant="body" color="textSecondary">
          We’ll find people who want what you can offer.
        </Text>
        <Button label="Start a request" icon="plus" size="lg" onPress={() => router.push('/request/new')} style={{ marginTop: spacing.sm }} />
      </View>

      <LearningBanner />

      {requests.length > 0 ? (
        <Section title="Your requests">
          <Card padded={false}>
            {requests.map((r, i) => (
              <RequestRow key={r.id} request={r} first={i === 0} />
            ))}
          </Card>
        </Section>
      ) : null}

      {latest ? <TopMatches request={latest} /> : null}

      <SkillsInDemand />
    </Screen>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text variant="title2" accessibilityRole="header" style={{ flex: 1 }}>
          {title}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

function RequestRow({ request, first }: { request: ExchangeRequest; first: boolean }) {
  const run = useRecommendations(request.id);
  const data = useData();
  const results = run?.results ?? [];
  return (
    <PressableScale
      onPress={() => router.push({ pathname: '/request/[id]', params: { id: request.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${request.need}, ${results.length} matches`}
      style={[styles.requestRow, !first && styles.divider]}
      pressedStyle={{ transform: [], backgroundColor: colors.surfacePressed }}
    >
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {request.need}
        </Text>
        <View style={styles.requestMeta}>
          {results.length > 0 ? (
            <AvatarStack
              size={26}
              people={results.slice(0, 3).map((r) => {
                const p = data.profiles[r.candidateId]!;
                return { name: p.name, source: p.avatarKey ? avatarImages[p.avatarKey] : undefined };
              })}
            />
          ) : null}
          <Text variant="callout" color={results.length ? 'primary' : 'textSecondary'} style={{ fontFamily: 'Inter_600SemiBold' }}>
            {results.length === 0 ? 'No matches yet' : `${results.length} ${results.length === 1 ? 'match' : 'matches'}`}
          </Text>
        </View>
      </View>
      <Feather name="chevron-right" size={20} color={colors.textTertiary} />
    </PressableScale>
  );
}

function TopMatches({ request }: { request: ExchangeRequest }) {
  const run = useRecommendations(request.id);
  const data = useData();
  const top = (run?.results ?? []).slice(0, 5);
  if (top.length === 0) return null;
  return (
    <Section
      title="Recommended for you"
      action={<Button label="See all" variant="ghost" size="sm" onPress={() => router.push({ pathname: '/request/[id]', params: { id: request.id } })} />}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={216 + spacing.sm}
        decelerationRate="fast"
        style={{ marginHorizontal: -layout.screenGutter }}
        contentContainerStyle={{ paddingHorizontal: layout.screenGutter, gap: spacing.sm, paddingBottom: spacing.xxs }}
      >
        {top.map((rec) => (
          <MatchPreview
            key={rec.candidateId}
            rec={rec}
            person={data.profiles[rec.candidateId]!}
            onPress={() => router.push({ pathname: '/match/[requestId]/[userId]', params: { requestId: request.id, userId: rec.candidateId } })}
          />
        ))}
      </ScrollView>
    </Section>
  );
}

function SkillsInDemand() {
  const opps = useOpportunities().slice(0, 4);
  const data = useData();
  if (opps.length === 0) return null;
  return (
    <Section title="People who could use your skills">
      <Card padded={false}>
        {opps.map((o, i) => {
          const p = data.profiles[o.candidateId]!;
          return (
            <PressableScale
              key={o.requestId}
              onPress={() => router.push({ pathname: '/user/[id]', params: { id: p.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${p.name} needs ${o.need}`}
              style={[styles.oppRow, i > 0 && styles.divider]}
              pressedStyle={{ transform: [], backgroundColor: colors.surfacePressed }}
            >
              <PersonAvatar person={p} size={52} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text variant="bodyStrong">{p.firstName}</Text>
                <Text variant="callout" color="textSecondary" numberOfLines={2}>
                  {o.need}
                </Text>
                <Text variant="caption" color="primary">
                  Matches your {o.yourSkill}
                  {o.willingness === 'ask_first' ? ' · ask first' : ''}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </Card>
    </Section>
  );
}

function LearningBanner() {
  const learning = useAppStore((s) => s.data.lastLearning);
  const clear = useAppStore((s) => s.clearLearning);
  const data = useData();
  if (!learning) return null;
  const partner = data.profiles[learning.partnerId];
  const moved = learning.rankChanges.filter((r) => r.after < r.before).sort((a, b) => a.after - b.after)[0];
  const top = learning.preferenceChanges[0];
  return (
    <View style={styles.learning}>
      <View style={styles.learningIcon}>
        <Feather name="trending-up" size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="bodyStrong">Learned from your swap with {partner?.firstName}</Text>
        <Text variant="callout" color="textSecondary">
          {top ? `${top.label} now counts a little more.` : ''}
          {moved ? ` ${data.profiles[moved.candidateId]?.firstName} moved from #${moved.before} to #${moved.after} below.` : ''}
        </Text>
      </View>
      <IconButton icon="x" accessibilityLabel="Dismiss" onPress={clear} color={colors.textSecondary} style={{ marginTop: -10, marginRight: -10 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: spacing.lg, paddingBottom: spacing.xl },
  area: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: spacing.xxs },
  hero: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.xs,
  },
  section: { marginTop: spacing.xxl },
  sectionHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  requestRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  requestMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  oppRow: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, alignItems: 'center' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  learning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  learningIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
