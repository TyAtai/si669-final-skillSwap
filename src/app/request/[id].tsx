import { Feather } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CLASSIFICATION_ORDER } from '@/domain/recommend';
import { CLASSIFICATION_META, ClassificationLabel } from '@/features/common';
import { MatchCard } from '@/features/MatchCard';
import { useData, useRecommendations, useReputations } from '@/store/selectors';
import { Button, EmptyState, PressableScale, Screen, Text } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

const FORMAT_LABEL = { in_person: 'In person', remote: 'Video call', either: 'In person or video' } as const;

export default function RequestMatchesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const request = data.requests[id];
  const run = useRecommendations(id);
  const reps = useReputations();

  if (!request || !run) return <EmptyState title="Request not found" />;

  const filtered = run.excluded.filter((e) => e.reason !== 'self');

  return (
    <Screen edges={[]} contentStyle={{ paddingTop: spacing.xs }}>
      <Stack.Screen
        options={{
          title: 'Matches',
          headerRight: () => (
            <Button label="Edit" variant="ghost" size="sm" onPress={() => router.push({ pathname: '/request/new', params: { id } })} />
          ),
        }}
      />

      <View style={styles.summary}>
        <Text variant="title1">{request.need}</Text>
        <Text variant="body" color="textSecondary">
          In return: {request.offers.join(' or ').toLowerCase()}
          {request.openToAlternatives ? ', or another skill on your profile' : ''}
        </Text>
        <Text variant="callout" color="textTertiary">
          {run.results.length} {run.results.length === 1 ? 'person' : 'people'} · {FORMAT_LABEL[request.format]}
        </Text>
      </View>

      {run.results.length === 0 ? (
        <EmptyState
          icon="search"
          title="No matches yet"
          message="Try describing your need differently, or turn on “Open to other offers”."
          actionLabel="Edit request"
          onAction={() => router.push({ pathname: '/request/new', params: { id } })}
        />
      ) : (
        CLASSIFICATION_ORDER.map((cls) => {
          const group = run.results.filter((r) => r.classification === cls);
          if (group.length === 0) return null;
          const meta = CLASSIFICATION_META[cls];
          return (
            <View key={cls} style={styles.group}>
              <ClassificationLabel value={cls} size="lg" plural={group.length > 1} />
              <Text variant="callout" color="textSecondary" style={styles.help}>
                {meta.help}
              </Text>
              <View style={{ gap: spacing.md }}>
                {group.map((rec) => (
                  <MatchCard
                    key={rec.candidateId}
                    rec={rec}
                    person={data.profiles[rec.candidateId]!}
                    rep={reps[rec.candidateId]}
                    showClassification={false}
                    onPress={() =>
                      router.push({ pathname: '/match/[requestId]/[userId]', params: { requestId: id, userId: rec.candidateId } })
                    }
                  />
                ))}
              </View>
            </View>
          );
        })
      )}

      {filtered.length > 0 ? (
        <PressableScale
          onPress={() => router.push({ pathname: '/dev/inspect', params: { requestId: id } })}
          accessibilityRole="button"
          style={styles.filtered}
          pressedStyle={{ transform: [] }}
        >
          <Feather name="filter" size={16} color={colors.textSecondary} />
          <Text variant="callout" color="textSecondary" style={{ flex: 1 }}>
            {filtered.length} people nearby weren’t a fit for this request
          </Text>
          <Feather name="chevron-right" size={18} color={colors.textTertiary} />
        </PressableScale>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing.xs, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  group: { marginTop: spacing.xxl },
  help: { marginTop: spacing.xs, marginBottom: spacing.md, marginLeft: 40 },
  filtered: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
