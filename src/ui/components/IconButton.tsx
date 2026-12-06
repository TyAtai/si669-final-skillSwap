import { Feather } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, elevation, layout, radius } from '../theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export type IconButtonProps = {
  icon: keyof typeof Feather.glyphMap;
  accessibilityLabel: string;
  onPress?: () => void;
  variant?: 'plain' | 'filled' | 'floating';
  badgeCount?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'plain',
  badgeCount,
  color = colors.text,
  style,
}: IconButtonProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={badgeCount ? `${accessibilityLabel}, ${badgeCount} new` : accessibilityLabel}
      onPress={onPress}
      hitSlop={6}
      style={[
        styles.base,
        variant === 'filled' && styles.filled,
        variant === 'floating' && [styles.floating, elevation.card],
        style,
      ]}
    >
      <Feather name={icon} size={22} color={color} />
      {badgeCount ? (
        <View style={styles.badge} accessibilityElementsHidden importantForAccessibility="no">
          <Text variant="caption" style={styles.badgeText}>
            {badgeCount > 9 ? '9+' : badgeCount}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    width: layout.minTouch,
    height: layout.minTouch,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: { backgroundColor: colors.surfaceMuted },
  floating: { backgroundColor: colors.surface },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.bg,
  },
  badgeText: { color: colors.textInverse, fontSize: 10, lineHeight: 12 },
});
