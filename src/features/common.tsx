import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { avatarImages } from '@/data/images';
import type { ReputationSummary } from '@/domain/reputation';
import type { MatchClassification, Profile, SwapStatus } from '@/domain/types';
import { Avatar, Text } from '@/ui/components';
import { colors, radius, spacing, tones } from '@/ui/theme';

import { CLASSIFICATION_META } from './classification';

export function PersonAvatar({ person, size = 48 }: { person: Pick<Profile, 'name' | 'avatarKey'>; size?: number }) {
  return <Avatar name={person.name} size={size} source={person.avatarKey ? avatarImages[person.avatarKey] : undefined} />;
}

export { CLASSIFICATION_META };

/** Small, quiet classification label: colored glyph + text, no filled pill. */
export function ClassificationLabel({ value, size = 'md', plural }: { value: MatchClassification; size?: 'md' | 'lg'; plural?: boolean }) {
  const meta = CLASSIFICATION_META[value];
  const t = tones[meta.tone];
  const lg = size === 'lg';
  const box = lg ? 32 : 22;
  return (
    <View style={[styles.cls, lg && { gap: spacing.sm }]} accessibilityLabel={meta.label} accessibilityRole={lg ? 'header' : undefined}>
      <View style={[styles.clsIcon, { width: box, height: box, borderRadius: box / 2, backgroundColor: t.bg }]}>
        <Feather name={meta.icon} size={lg ? 16 : 12} color={t.fg} />
      </View>
      <Text variant={lg ? 'title3' : 'calloutStrong'} style={{ color: lg ? colors.text : t.fg }}>
        {plural ? meta.plural : meta.label}
      </Text>
    </View>
  );
}

export function RatingInline({ rep }: { rep: ReputationSummary | undefined }) {
  if (!rep || rep.isNew || rep.ratingAverage === null) {
    return (
      <Text variant="caption" color="textSecondary">
        New member
      </Text>
    );
  }
  return (
    <View style={styles.rating}>
      <Feather name="star" size={13} color={colors.text} />
      <Text variant="caption" color="text">
        {rep.ratingAverage.toFixed(1)}
      </Text>
      <Text variant="caption" color="textSecondary">
        · {rep.completedSwaps} {rep.completedSwaps === 1 ? 'swap' : 'swaps'}
      </Text>
    </View>
  );
}

export const SWAP_STATUS_META: Record<SwapStatus, { label: string; tone: keyof typeof tones }> = {
  proposed: { label: 'Waiting for agreement', tone: 'warning' },
  active: { label: 'In progress', tone: 'primary' },
  completed: { label: 'Completed', tone: 'neutral' },
  declined: { label: 'Declined', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

/**
 * The two directions of an exchange as two clear rows: what you receive (green) and what you provide.
 * `muted` marks a side that is unconfirmed (partial / exploratory matches).
 */
export function TradeRows({
  receive,
  provide,
  receiveLabel = 'You receive',
  provideLabel = 'You provide',
  provideMuted,
  size = 'md',
}: {
  receive: string;
  provide: string;
  receiveLabel?: string;
  provideLabel?: string;
  provideMuted?: boolean;
  size?: 'md' | 'lg';
}) {
  const icon = size === 'lg' ? 36 : 32;
  return (
    <View style={{ gap: size === 'lg' ? spacing.md : spacing.sm }}>
      <View style={styles.tradeRow}>
        <View style={[styles.tradeIcon, { width: icon, height: icon, borderRadius: icon / 2, backgroundColor: colors.primarySoft }]}>
          <Feather name="arrow-down-left" size={16} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="caption" color="textSecondary">
            {receiveLabel}
          </Text>
          <Text variant={size === 'lg' ? 'bodyStrong' : 'calloutStrong'} numberOfLines={2}>
            {receive}
          </Text>
        </View>
      </View>
      <View style={styles.tradeRow}>
        <View style={[styles.tradeIcon, { width: icon, height: icon, borderRadius: icon / 2, backgroundColor: colors.surfaceMuted }]}>
          <Feather name="arrow-up-right" size={16} color={colors.textSecondary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="caption" color="textSecondary">
            {provideLabel}
          </Text>
          <Text variant={size === 'lg' ? 'bodyStrong' : 'calloutStrong'} numberOfLines={2} color={provideMuted ? 'textSecondary' : 'text'}>
            {provide}
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Exchange summary on a detail screen (swap, match). */
export function ExchangeSummary({ give, get, giveLabel = 'You provide', getLabel = 'You receive' }: { give: string; get: string; giveLabel?: string; getLabel?: string }) {
  return (
    <View style={styles.summary}>
      <TradeRows receive={get} provide={give} receiveLabel={getLabel} provideLabel={giveLabel} size="lg" />
    </View>
  );
}

export function Stars({ value, onChange, size = 30, label }: { value: number; onChange?: (v: number) => void; size?: number; label: string }) {
  return (
    <View style={styles.stars} accessibilityRole="adjustable" accessibilityLabel={`${label}: ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Text
          key={n}
          onPress={onChange ? () => onChange(n) : undefined}
          accessibilityRole="button"
          accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
          style={{ fontSize: size, lineHeight: size + 6, color: n <= value ? colors.primary : colors.borderStrong, paddingHorizontal: 2 }}
        >
          ★
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  clsIcon: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  summary: { borderRadius: radius.lg, backgroundColor: colors.surface, padding: spacing.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  tradeRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  tradeIcon: { alignItems: 'center', justifyContent: 'center' },
  stars: { flexDirection: 'row' },
});
