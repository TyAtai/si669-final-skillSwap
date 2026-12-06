import { Feather } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing, tones, type Tone } from '../theme';
import { Button } from './Button';
import { Text } from './Text';

type IconName = keyof typeof Feather.glyphMap;

/** Tinted info box for explainers and safety notes (reference: Rover-style notice). */
export function Callout({
  title,
  children,
  tone = 'warning',
  icon = 'info',
}: {
  title?: string;
  children: ReactNode;
  tone?: Tone;
  icon?: IconName;
}) {
  const t = tones[tone];
  return (
    <View style={[styles.callout, { backgroundColor: t.bg }]} accessibilityRole="summary">
      <Feather name={icon} size={18} color={t.fg} style={{ marginTop: 2 }} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? (
          <Text variant="calloutStrong" color="text">
            {title}
          </Text>
        ) : null}
        {typeof children === 'string' ? (
          <Text variant="callout" color="textSecondary">
            {children}
          </Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

export function EmptyState({
  icon = 'sun',
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Feather name={icon} size={26} color={colors.primary} />
      </View>
      <Text variant="title3" align="center">
        {title}
      </Text>
      {message ? (
        <Text variant="callout" color="textSecondary" align="center">
          {message}
        </Text>
      ) : null}
      {actionLabel ? <Button label={actionLabel} onPress={onAction} variant="secondary" style={{ alignSelf: 'center' }} /> : null}
    </View>
  );
}

/** Marks an action performed by a demo control on behalf of a fictional member. */
export function SimulatedTag({ label = 'Simulated' }: { label?: string }) {
  return (
    <View style={styles.sim} accessibilityLabel={`${label} demo action`}>
      <Feather name="cpu" size={11} color={colors.textSecondary} />
      <Text variant="caption" color="textSecondary" style={{ fontSize: 11, lineHeight: 14 }}>
        {label}
      </Text>
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.section}>
      <Text variant="title3" accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </Text>
      {actionLabel ? <Button label={actionLabel} variant="ghost" size="sm" onPress={onAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  callout: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  empty: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xxl, paddingHorizontal: spacing.xl },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  sim: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
  },
  section: { flexDirection: 'row', alignItems: 'center', minHeight: 36 },
});
