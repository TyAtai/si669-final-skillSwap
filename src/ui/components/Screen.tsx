import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { colors, layout, spacing } from '../theme';

type ScreenProps = {
  children: ReactNode;
  /** Scrollable content (default) or a fixed view (e.g. lists that scroll themselves). */
  scroll?: boolean;
  /** Safe-area edges to pad. Tab screens typically use ['top']; stack screens with a header use []. */
  edges?: Edge[];
  /** Horizontal gutter for content. */
  padded?: boolean;
  /** Extra bottom space, e.g. to clear the floating tab bar. */
  bottomInset?: number;
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  background?: string;
};

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  padded = true,
  bottomInset = spacing.xxl,
  footer,
  contentStyle,
  background = colors.bg,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const pad = {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingLeft: edges.includes('left') ? insets.left : 0,
    paddingRight: edges.includes('right') ? insets.right : 0,
  };
  const gutter = padded ? { paddingHorizontal: layout.screenGutter } : null;
  const bottom = (edges.includes('bottom') ? insets.bottom : 0) + bottomInset;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.flex, pad]}>
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[gutter, { paddingBottom: bottom }, contentStyle]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, gutter, contentStyle]}>{children}</View>
        )}
        {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>{footer}</View> : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: {
    paddingHorizontal: layout.screenGutter,
    paddingTop: spacing.sm,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
