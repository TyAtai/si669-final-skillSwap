import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { colors, elevation, layout, radius } from '../theme';
import { PressableScale } from './PressableScale';

type CardProps = ViewProps & {
  variant?: 'elevated' | 'outlined' | 'muted';
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Card({ variant = 'elevated', padded = true, onPress, style, children, ...rest }: CardProps) {
  const cardStyle = [
    styles.base,
    variant === 'elevated' && [styles.elevated, elevation.card],
    variant === 'outlined' && styles.outlined,
    variant === 'muted' && styles.muted,
    padded && styles.padded,
    style,
  ];
  if (onPress) {
    return (
      <PressableScale accessibilityRole="button" onPress={onPress} style={cardStyle} {...rest}>
        {children}
      </PressableScale>
    );
  }
  return (
    <View style={cardStyle} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.lg, overflow: 'visible' },
  elevated: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  outlined: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
  },
  muted: { backgroundColor: colors.surfaceMuted },
  padded: { padding: layout.cardPadding },
});
