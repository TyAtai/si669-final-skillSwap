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
export function ClassificationLabel({ value, size = 'md' }: { value: MatchClassification; size?: 'sm' | 'md' }) {
  const meta = CLASSIFICATION_META[value];
  const t = tones[meta.tone];
  return (
    <View style={styles.cls} accessibilityLabel={meta.label}>
      <View style={[styles.clsIcon, { backgroundColor: t.bg }]}>
        <Feather name={meta.icon} size={size === 'sm' ? 11 : 12} color={t.fg} />
      </View>
      <Text variant="caption" style={{ color: t.fg }}>
        {meta.label}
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

/** "You give / You get" two-line exchange summary used across cards. */
export function ExchangeSummary({ give, get, giveLabel = 'You give', getLabel = 'You get' }: { give: string; get: string; giveLabel?: string; getLabel?: string }) {
  return (
    <View style={styles.summary}>
      <View style={styles.summaryRow}>
        <Feather name="arrow-up-right" size={16} color={colors.textSecondary} style={styles.summaryIcon} />
        <View style={{ flex: 1 }}>
          <Text variant="caption" color="textSecondary">
            {giveLabel}
          </Text>
          <Text variant="callout" numberOfLines={2}>
            {give}
          </Text>
        </View>
      </View>
      <View style={styles.summaryDivider} />
      <View style={styles.summaryRow}>
        <Feather name="arrow-down-left" size={16} color={colors.primary} style={styles.summaryIcon} />
        <View style={{ flex: 1 }}>
          <Text variant="caption" color="textSecondary">
            {getLabel}
          </Text>
          <Text variant="callout" numberOfLines={2}>
            {get}
          </Text>
        </View>
      </View>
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
  summary: { borderRadius: radius.md, backgroundColor: colors.surfaceMuted, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  summaryRow: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xs, alignItems: 'flex-start' },
  summaryIcon: { marginTop: 2 },
  summaryDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 28 },
  stars: { flexDirection: 'row' },
});
