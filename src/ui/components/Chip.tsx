import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing, tones, type Tone } from '../theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

type IconName = keyof typeof Feather.glyphMap;

/** Selectable filter chip (e.g. For You · Offers · Requests). */
export function FilterChip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
}) {
  const fg = selected ? colors.textInverse : colors.text;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.filter, selected ? styles.filterSelected : styles.filterIdle]}
    >
      {icon ? <Feather name={icon} size={15} color={fg} /> : null}
      <Text variant="calloutStrong" style={{ color: fg }}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Non-interactive tinted tag (post type, exchange preference, status). */
export function Tag({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const t = tones[tone];
  return (
    <View style={[styles.tag, { backgroundColor: t.bg }]}>
      {icon ? <Feather name={icon} size={13} color={t.fg} /> : null}
      <Text variant="caption" style={{ color: t.fg }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  filter: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs + 2,
  },
  filterIdle: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
  },
  filterSelected: { backgroundColor: colors.ink },
  tag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
});
