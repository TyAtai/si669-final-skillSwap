import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { formatCredits } from '../../utils/credits';
import { colors, radius, spacing, tones, type Tone } from '../theme';
import { Text } from './Text';

type IconName = keyof typeof Feather.glyphMap;

/** Big-number stat tile (reference: profile stats cards). */
export function StatTile({
  value,
  label,
  icon,
  tone = 'neutral',
}: {
  value: string;
  label: string;
  icon?: IconName;
  tone?: Tone;
}) {
  const t = tones[tone];
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${value} ${label}`}>
      {icon ? (
        <View style={[styles.tileIcon, { backgroundColor: t.bg }]}>
          <Feather name={icon} size={16} color={t.fg} />
        </View>
      ) : null}
      <Text variant="statNumber" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text variant="callout" color="textSecondary">
        {label}
      </Text>
    </View>
  );
}

export type BarSegment = { label: string; count: number; tone: Tone };

/** Horizontal stacked bar with legend — plain Views, no chart dependency. */
export function BarBreakdown({ segments, title }: { segments: BarSegment[]; title?: string }) {
  const total = segments.reduce((s, x) => s + x.count, 0);
  const summary = segments.map((s) => `${s.label} ${s.count}`).join(', ');
  return (
    <View style={{ gap: spacing.sm }} accessible accessibilityLabel={`${title ?? 'Breakdown'}: ${summary}`}>
      {title ? <Text variant="calloutStrong">{title}</Text> : null}
      <View style={styles.bar}>
        {total === 0 ? (
          <View style={{ flex: 1, backgroundColor: colors.surfaceMuted }} />
        ) : (
          segments
            .filter((s) => s.count > 0)
            .map((s) => <View key={s.label} style={{ flex: s.count, backgroundColor: tones[s.tone].fg }} />)
        )}
      </View>
      <View style={styles.legend}>
        {segments.map((s) => (
          <View key={s.label} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: tones[s.tone].fg }]} />
            <Text variant="caption" color="textSecondary">
              {s.label} <Text variant="caption">{s.count}</Text>
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Formats integer minor units as credits with a consistent icon. */
export function CreditAmount({
  minor,
  size = 'md',
  tone = 'credit',
}: {
  minor: number;
  size?: 'sm' | 'md' | 'lg';
  tone?: Tone;
}) {
  const t = tones[tone];
  const variant = size === 'lg' ? 'display' : size === 'md' ? 'bodyStrong' : 'caption';
  const label = formatCredits(minor);
  return (
    <View style={styles.credit} accessible accessibilityLabel={label}>
      <Feather name="clock" size={size === 'lg' ? 24 : size === 'md' ? 16 : 13} color={t.fg} />
      <Text variant={variant} style={{ color: size === 'lg' ? colors.text : t.fg }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  tileIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  bar: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', gap: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  credit: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
