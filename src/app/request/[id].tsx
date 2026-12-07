import { Feather } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CLASSIFICATION_ORDER } from '@/domain/recommend';
import { CLASSIFICATION_META } from '@/features/common';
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
        <Text variant="caption" color="textSecondary">
          You need
        </Text>
        <Text variant="title2">{request.need}</Text>
        <Text variant="callout" color="textSecondary" style={{ marginTop: spacing.xs }}>
          You offer {request.offers.join(' or ').toLowerCase()} · {FORMAT_LABEL[request.format]}
          {request.openToAlternatives ? ' · Open to other offers' : ''}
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
              <Text variant="title3" accessibilityRole="header">
                {group.length > 1 ? meta.plural : meta.label}
              </Text>
              <Text variant="callout" color="textSecondary" style={{ marginBottom: spacing.sm }}>
                {meta.help}
              </Text>
              <View style={{ gap: spacing.sm }}>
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
  summary: { paddingBottom: spacing.lg, marginBottom: spacing.xs, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  group: { marginTop: spacing.lg },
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
