import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { motion } from '../theme';

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  pressedStyle?: StyleProp<ViewStyle>;
};

/** Base pressable with restrained press feedback (slight scale + opacity). */
export function PressableScale({ style, pressedStyle, disabled, ...rest }: PressableScaleProps) {
  return (
    <Pressable
      disabled={disabled}
      style={({ pressed }) => [
        style,
        pressed && !disabled
          ? [{ opacity: motion.pressedOpacity, transform: [{ scale: motion.pressedScale }] }, pressedStyle]
          : null,
      ]}
      {...rest}
    />
  );
}
