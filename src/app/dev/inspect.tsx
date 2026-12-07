import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EXPLORATORY_DISCOUNT, WEIGHTS } from '@/domain/recommend';
import type { Recommendation } from '@/domain/types';
import { CLASSIFICATION_META } from '@/features/classification';
import { useData, useRecommendations } from '@/store/selectors';
import { Card, EmptyState, Screen, Text } from '@/ui/components';
import { colors, radius, spacing } from '@/ui/theme';

import { Mono } from '@/features/Mono';

const REASON_LABEL: Record<string, string> = {
  cannot_meet_need: 'Can’t meet the need',
  skill_unavailable: 'Matching skill marked unavailable',
  no_reciprocal_opportunity: 'No reciprocal opportunity',
  not_discoverable: 'Not accepting invitations',
  format_incompatible: 'Format doesn’t work',
  blocked: 'Blocked',
  dismissed: 'Dismissed by you',
};

export default function InspectScreen() {
  const { requestId, userId } = useLocalSearchParams<{ requestId: string; userId?: string }>();
  const data = useData();
  const run = useRecommendations(requestId);
  const request = data.requests[requestId];
  if (!run || !request) return <EmptyState title="Nothing to inspect" />;

  const shown = userId ? run.results.filter((r) => r.candidateId === userId) : run.results;

  return (
    <Screen edges={[]} contentStyle={{ paddingTop: spacing.md, gap: spacing.md }}>
      <Text variant="callout" color="textSecondary">
        Request: “{request.need}” ⇄ {request.offers.join(', ')}
        {request.openToAlternatives ? ' (open to alternatives)' : ''}
      </Text>
      <Text variant="caption" color="textSecondary">
        score = {WEIGHTS.core}·core + {WEIGHTS.personalization}·personal + {WEIGHTS.proximity}·proximity + {WEIGHTS.availability}·availability + {WEIGHTS.reputation}·reputation. Ranked by classification first, then score. core = harmonic mean of F and R; exploratory core = {EXPLORATORY_DISCOUNT}·F (reverse unknown).
      </Text>

      {shown.map((r) => (
        <Breakdown key={r.candidateId} rec={r} name={data.profiles[r.candidateId]!.name} />
      ))}

      {!userId ? (
        <View style={{ gap: spacing.sm }}>
          <Text variant="title3">Filtered out</Text>
          <Card padded={false}>
            {run.excluded
              .filter((e) => e.reason !== 'self')
              .map((e, i) => (
                <View key={e.candidateId} style={[styles.exRow, i > 0 && styles.divider]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="bodyStrong">{data.profiles[e.candidateId]?.name}</Text>
                    <Text variant="callout" color="textSecondary">
                      {e.detail}
                    </Text>
                  </View>
                  <Text variant="caption" color="textSecondary" style={{ maxWidth: 120, textAlign: 'right' }}>
                    {REASON_LABEL[e.reason] ?? e.reason}
                    {e.bestForward !== undefined ? `\nbest F ${e.bestForward.toFixed(2)}` : ''}
                  </Text>
                </View>
              ))}
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

function Breakdown({ rec, name }: { rec: Recommendation; name: string }) {
  const rev =
    rec.reverse.kind === 'confirmed' || rec.reverse.kind === 'inferred'
      ? `${rec.reverse.score.toFixed(3)} (${rec.reverse.kind}, ${rec.reverse.basis})`
      : rec.reverse.kind === 'unknown'
        ? 'unknown, no stated needs'
        : 'incompatible: stated needs don’t match';
  return (
    <Card style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text variant="bodyStrong" style={{ flex: 1 }}>
          #{rec.rank} {name}
        </Text>
        <Text variant="caption" color="textSecondary">
          {CLASSIFICATION_META[rec.classification].label}
        </Text>
      </View>
      <Mono>{`F (they → you)  ${rec.forward.toFixed(3)}`}</Mono>
      <Mono>{`R (you → them)  ${rev}`}</Mono>
      <Mono>{`C harmonic      ${rec.reciprocal === null ? 'n/a' : rec.reciprocal.toFixed(3)}`}</Mono>
      <Mono>{`core            ${rec.core.toFixed(3)}`}</Mono>
      <Mono>{`personal ${rec.secondary.personalization.toFixed(2)}  prox ${rec.secondary.proximity.toFixed(2)}  avail ${rec.secondary.availability.toFixed(2)}  rep ${rec.secondary.reputation.toFixed(2)}`}</Mono>
      <Mono>{`score           ${rec.score.toFixed(3)}`}</Mono>
      <View style={styles.evidence}>
        {rec.evidence.map((e, i) => (
          <Text key={i} variant="caption" color="textSecondary">
            {e.direction === 'forward' ? 'They offer' : 'They need'} “{e.candidateText}” ({e.candidateSource.replace('_', ' ')}) ↔ you: “{e.userText}” ·
            concept {e.candidateConcept ?? '—'}/{e.userConcept ?? '—'} · sim {e.similarity.toFixed(2)} → strength {e.strength.toFixed(2)}
            {e.tentative ? ' · tentative' : ''}
          </Text>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  exRow: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  evidence: { gap: 4, backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: spacing.sm, marginTop: spacing.xs },
});
