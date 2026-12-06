import { Feather } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, layout, spacing } from '../theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

type IconName = keyof typeof Feather.glyphMap;

export type ListRowProps = {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  leadingIcon?: IconName;
  trailing?: ReactNode;
  chevron?: boolean;
  onPress?: () => void;
  destructive?: boolean;
};

/** Avatar/icon + title + subtitle + trailing action (reference: member lists, settings rows). */
export function ListRow({ title, subtitle, leading, leadingIcon, trailing, chevron, onPress, destructive }: ListRowProps) {
  const content = (
    <>
      {leading ??
        (leadingIcon ? (
          <View style={styles.iconWrap}>
            <Feather name={leadingIcon} size={20} color={destructive ? colors.danger : colors.text} />
          </View>
        ) : null)}
      <View style={styles.text}>
        <Text variant="bodyStrong" color={destructive ? 'danger' : 'text'} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="callout" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {chevron ? <Feather name="chevron-right" size={20} color={colors.textTertiary} /> : null}
    </>
  );

  if (onPress) {
    return (
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
        onPress={onPress}
        style={styles.row}
        pressedStyle={{ transform: [] }}
      >
        {content}
      </PressableScale>
    );
  }
  return <View style={styles.row}>{content}</View>;
}

export function Divider({ inset = 0 }: { inset?: number }) {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: inset }} />;
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.minTouch + 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
});
