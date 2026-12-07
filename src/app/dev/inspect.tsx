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
    <Screen edges={[]} contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }}>
      <Text variant="body" color="textSecondary">
        For “{request.need}” in exchange for {request.offers.join(' or ').toLowerCase()}
        {request.openToAlternatives ? ', or another skill on your profile' : ''}.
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

function Bar({ label, help, value, display, weight }: { label: string; help?: string; value: number | null; display?: string; weight?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }}>
        <Text variant="calloutStrong" style={{ flex: 1 }}>
          {label}
          {weight ? <Text variant="caption" color="textSecondary">{`  ${weight}`}</Text> : null}
        </Text>
        <Text variant="calloutStrong" color={value === null ? 'textSecondary' : 'text'}>
          {display ?? (value === null ? 'Unknown' : value.toFixed(2))}
        </Text>
      </View>
      <View style={styles.track}>{value !== null ? <View style={[styles.fill, { width: `${Math.round(value * 100)}%` }]} /> : null}</View>
      {help ? (
        <Text variant="caption" color="textSecondary">
          {help}
        </Text>
      ) : null}
    </View>
  );
}

function Breakdown({ rec, name }: { rec: Recommendation; name: string }) {
  const first = name.split(' ')[0];
  const R = rec.reverse.kind === 'confirmed' || rec.reverse.kind === 'inferred' ? rec.reverse.score : null;
  const reverseHelp =
    rec.reverse.kind === 'confirmed'
      ? rec.reverse.basis === 'explicit_offer'
        ? 'Based on something you explicitly offered.'
        : 'Based on another skill on your profile.'
      : rec.reverse.kind === 'inferred'
        ? `Inferred from ${first}’s interests, not a request.`
        : rec.reverse.kind === 'unknown'
          ? `${first} hasn’t said what they need. Treated as unknown, not zero.`
          : `${first}’s stated needs don’t match what you offer.`;
  return (
    <Card style={{ gap: spacing.lg, padding: spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text variant="title3" style={{ flex: 1 }}>
          #{rec.rank} {name}
        </Text>
        <Text variant="calloutStrong" color="textSecondary">
          {CLASSIFICATION_META[rec.classification].label}
        </Text>
      </View>

      <View style={{ gap: spacing.md }}>
        <Text variant="eyebrow" color="textSecondary">
          Both directions
        </Text>
        <Bar label={`${first} → you`} help={`How well ${first} can meet your need.`} value={rec.forward} />
        <Bar label={`You → ${first}`} help={reverseHelp} value={R} />
        <Bar
          label="Exchange fit"
          help={rec.reciprocal !== null ? 'Harmonic mean of both directions. A lopsided exchange scores low.' : `Reverse is unknown, so fit = ${EXPLORATORY_DISCOUNT} × (${first} → you).`}
          value={rec.core}
        />
      </View>

      <View style={{ gap: spacing.md }}>
        <Text variant="eyebrow" color="textSecondary">
          Ranking within {CLASSIFICATION_META[rec.classification].plural.toLowerCase()}
        </Text>
        <Bar label="Exchange fit" weight={`${Math.round(WEIGHTS.core * 100)}%`} value={rec.core} />
        <Bar label="Learned preferences" weight={`${Math.round(WEIGHTS.personalization * 100)}%`} value={rec.secondary.personalization} />
        <Bar label="Proximity" weight={`${Math.round(WEIGHTS.proximity * 100)}%`} value={rec.secondary.proximity} />
        <Bar label="Availability overlap" weight={`${Math.round(WEIGHTS.availability * 100)}%`} value={rec.secondary.availability} />
        <Bar label="Reputation" weight={`${Math.round(WEIGHTS.reputation * 100)}%`} value={rec.secondary.reputation} />
        <View style={styles.total}>
          <Text variant="bodyStrong" style={{ flex: 1 }}>
            Ranking score
          </Text>
          <Text variant="bodyStrong">{rec.score.toFixed(3)}</Text>
        </View>
      </View>

      <View style={styles.evidence}>
        <Text variant="eyebrow" color="textSecondary">
          Evidence
        </Text>
        {rec.evidence.map((e, i) => (
          <View key={i} style={{ gap: 2 }}>
            <Text variant="callout">
              {e.direction === 'forward' ? `${first} offers` : `${first} ${e.candidateSource === 'interest' ? 'is interested in' : 'needs'}`} “{e.candidateText}”
              {e.direction === 'forward' ? ' ↔ your need ' : ' ↔ your '}“{e.userText}”
            </Text>
            <Mono>{`concept ${e.candidateConcept ?? '—'} / ${e.userConcept ?? '—'} · similarity ${e.similarity.toFixed(2)} → strength ${e.strength.toFixed(2)}${e.tentative ? ' · tentative' : ''}`}</Mono>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  exRow: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  evidence: { gap: spacing.sm, backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: spacing.md },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
  total: { flexDirection: 'row', paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
