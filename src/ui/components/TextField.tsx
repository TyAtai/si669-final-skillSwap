import { Feather } from '@expo/vector-icons';
import { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { colors, layout, maxFontScale, radius, spacing, typography } from '../theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

type IconName = keyof typeof Feather.glyphMap;

export type TextFieldProps = TextInputProps & {
  label?: string;
  helper?: string;
  error?: string;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  onTrailingPress?: () => void;
  trailingLabel?: string;
};

export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField(
  { label, helper, error, leadingIcon, trailingIcon, onTrailingPress, trailingLabel, multiline, style, onFocus, onBlur, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <View style={styles.wrap}>
      {label ? (
        <Text variant="calloutStrong" style={styles.label}>
          {label}
        </Text>
      ) : null}
      <View style={[styles.field, multiline && styles.multiline, { borderColor }]}>
        {leadingIcon ? <Feather name={leadingIcon} size={18} color={colors.textSecondary} /> : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label ?? rest.placeholder}
          placeholderTextColor={colors.textTertiary}
          maxFontSizeMultiplier={maxFontScale}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, multiline && styles.inputMultiline, style]}
          {...rest}
        />
        {trailingIcon ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={trailingLabel ?? 'Field action'}
            onPress={onTrailingPress}
            hitSlop={10}
          >
            <Feather name={trailingIcon} size={18} color={colors.textSecondary} />
          </PressableScale>
        ) : null}
      </View>
      {error || helper ? (
        <Text variant="caption" color={error ? 'danger' : 'textSecondary'}>
          {error ?? helper}
        </Text>
      ) : null}
    </View>
  );
});

/** Rounded, muted search bar (reference: Headspace/Explore search). */
export function SearchField(props: Omit<TextFieldProps, 'leadingIcon' | 'label'>) {
  return (
    <TextField
      leadingIcon="search"
      returnKeyType="search"
      clearButtonMode="while-editing"
      autoCorrect={false}
      {...props}
      style={[{ paddingVertical: 0 }, props.style]}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { color: colors.text },
  field: {
    minHeight: layout.minTouch + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  multiline: { alignItems: 'flex-start', paddingVertical: spacing.sm },
  input: { flex: 1, ...typography.body, color: colors.text, paddingVertical: spacing.sm },
  inputMultiline: { minHeight: 96, paddingVertical: 0 },
});
