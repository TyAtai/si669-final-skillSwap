import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { conceptPhrase } from '@/domain/matching/concepts';
import type { ReputationSummary } from '@/domain/reputation';
import type { Profile, Recommendation } from '@/domain/types';
import { Card, Text } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

import { ClassificationLabel, PersonAvatar, RatingInline } from './common';

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** What each side brings, phrased from the evidence (never claims an unconfirmed offer). */
export function matchTrade(rec: Recommendation): { theyGive: string; youGive: string } {
  const fwd = rec.evidence.find((e) => e.direction === 'forward')!;
  const rev = rec.evidence.find((e) => e.direction === 'reverse');
  const theyGive = capitalize(conceptPhrase(fwd.candidateConcept, fwd.candidateText));
  let youGive: string;
  if (!rev) youGive = 'Open — suggest something';
  else {
    const phrase = capitalize(conceptPhrase(rev.userConcept, rev.userText));
    youGive = rec.classification === 'partial' ? `${phrase}?` : phrase;
  }
  return { theyGive, youGive };
}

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
  const { theyGive, youGive } = matchTrade(rec);
  return (
    <Card onPress={onPress} accessibilityLabel={`${person.name}. ${rec.explanations[0] ?? ''}`} style={styles.card}>
      <View style={styles.header}>
        <PersonAvatar person={person} size={52} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="title3" numberOfLines={1}>
            {person.name}
          </Text>
          <View style={styles.meta}>
            <RatingInline rep={rep} />
            <Text variant="caption" color="textSecondary">
              · {rec.proximityLabel}
            </Text>
          </View>
        </View>
        <Feather name="chevron-right" size={20} color={colors.textTertiary} />
      </View>

      {showClassification ? <ClassificationLabel value={rec.classification} /> : null}

      <Text variant="callout" color="text" style={styles.reason}>
        {rec.explanations[0]}
      </Text>

      <View style={styles.trade}>
        <View style={styles.tradeCol}>
          <Text variant="caption" color="textSecondary">
            {person.firstName} offers
          </Text>
          <Text variant="calloutStrong" numberOfLines={2}>
            {theyGive}
          </Text>
        </View>
        <View style={styles.tradeDivider} />
        <View style={styles.tradeCol}>
          <Text variant="caption" color="textSecondary">
            You could offer
          </Text>
          <Text variant="calloutStrong" numberOfLines={2} color={rec.classification === 'exploratory' ? 'textSecondary' : 'text'}>
            {youGive}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  reason: { lineHeight: 21 },
  trade: { flexDirection: 'row', paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  tradeCol: { flex: 1, gap: 2 },
  tradeDivider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: spacing.sm },
});
