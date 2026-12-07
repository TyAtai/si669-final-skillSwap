import { StyleSheet, View } from 'react-native';

import { conceptPhrase } from '@/domain/matching/concepts';
import type { ReputationSummary } from '@/domain/reputation';
import type { Profile, Recommendation } from '@/domain/types';
import { Card, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';

import { ClassificationLabel, PersonAvatar, RatingInline, TradeRows } from './common';

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** What each side brings, phrased from the evidence (never claims an unconfirmed offer). */
export function matchTrade(rec: Recommendation): { theyGive: string; youGive: string; youGiveUnconfirmed: boolean } {
  const fwd = rec.evidence.find((e) => e.direction === 'forward')!;
  const rev = rec.evidence.find((e) => e.direction === 'reverse');
  const theyGive = capitalize(conceptPhrase(fwd.candidateConcept, fwd.candidateText));
  if (!rev) return { theyGive, youGive: 'Open: suggest something', youGiveUnconfirmed: true };
  const phrase = capitalize(conceptPhrase(rev.userConcept, rev.userText));
  return rec.classification === 'partial'
    ? { theyGive, youGive: `${phrase}, if they’re interested`, youGiveUnconfirmed: true }
    : { theyGive, youGive: phrase, youGiveUnconfirmed: false };
}

/** Full-width recommendation card used in results lists. */
export function MatchCard({
  rec,
  person,
  rep,
  onPress,
  showClassification = true,
}: {
  showClassification?: boolean;
  rec: Recommendation;
  person: Profile;
  rep?: ReputationSummary;
  onPress: () => void;
}) {
  const { theyGive, youGive, youGiveUnconfirmed } = matchTrade(rec);
  return (
    <Card onPress={onPress} accessibilityLabel={`${person.name}. ${rec.explanations[0] ?? ''}`} style={styles.card}>
      <View style={styles.header}>
        <PersonAvatar person={person} size={60} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text variant="title3" numberOfLines={1}>
            {person.name}
          </Text>
          <RatingInline rep={rep} />
        </View>
      </View>

      {showClassification ? <ClassificationLabel value={rec.classification} /> : null}

      <Text variant="body" style={styles.reason}>
        {/* Inside a "Direct matches" section the generic first line repeats the heading; use the specific one. */}
        {!showClassification && rec.classification === 'direct' ? rec.explanations[1] ?? rec.explanations[0] : rec.explanations[0]}
      </Text>

      <TradeRows receive={theyGive} provide={youGive} provideMuted={youGiveUnconfirmed} />
    </Card>
  );
}

/** Compact, person-first preview for horizontal carousels on Home. */
export function MatchPreview({ rec, person, onPress }: { rec: Recommendation; person: Profile; onPress: () => void }) {
  const { theyGive, youGive, youGiveUnconfirmed } = matchTrade(rec);
  return (
    <Card onPress={onPress} accessibilityLabel={`${person.name}, ${rec.classification} match`} style={styles.preview}>
      <PersonAvatar person={person} size={72} />
      <View style={{ gap: 4 }}>
        <Text variant="title3" numberOfLines={1}>
          {person.firstName}
        </Text>
        <ClassificationLabel value={rec.classification} />
      </View>
      <View style={{ gap: spacing.sm, marginTop: spacing.xxs }}>
        <View>
          <Text variant="caption" color="textSecondary">
            Offers
          </Text>
          <Text variant="calloutStrong" numberOfLines={2}>
            {theyGive}
          </Text>
        </View>
        <View>
          <Text variant="caption" color="textSecondary">
            Could use
          </Text>
          <Text variant="calloutStrong" numberOfLines={2} color={youGiveUnconfirmed ? 'textSecondary' : 'text'}>
            {youGiveUnconfirmed && !rec.evidence.some((e) => e.direction === 'reverse') ? 'Open to offers' : youGive.replace(', if they’re interested', '?')}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  reason: { lineHeight: 23 },
  preview: { width: 216, gap: spacing.sm, padding: spacing.lg },
});
