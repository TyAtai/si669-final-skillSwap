import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PreviewCommunity } from '@/features/preview/previewContent';
import { BottomSheet, Callout, Divider, ListRow, PressableScale, Text } from '@/ui/components';
import { colors, radius, spacing } from '@/ui/theme';

/** Pill showing the active community; opens a sheet to switch. */
export function CommunitySwitcher({
  communities,
  activeId,
  onChange,
}: {
  communities: PreviewCommunity[];
  activeId: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = communities.find((c) => c.id === activeId) ?? communities[0];
  if (!active) return null;

  return (
    <>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`Active community: ${active.name}. Switch community`}
        onPress={() => setOpen(true)}
        style={styles.pill}
      >
        <View style={styles.dot} />
        <Text variant="calloutStrong" numberOfLines={1} style={{ flexShrink: 1 }}>
          {active.name}
        </Text>
        <Feather name="chevron-down" size={18} color={colors.text} />
      </PressableScale>

      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Your communities">
        <View style={{ gap: spacing.sm }}>
          <Callout tone="primary" icon="refresh-cw">
            Each community has its own feed and its own time-credit wallet. Credits earned here stay here.
          </Callout>
          <View>
            {communities.map((c, i) => (
              <View key={c.id}>
                {i > 0 ? <Divider inset={52} /> : null}
                <ListRow
                  title={c.name}
                  subtitle={`${c.area} · ${c.members.toLocaleString()} members`}
                  leadingIcon={c.icon}
                  trailing={
                    c.id === activeId ? <Feather name="check-circle" size={22} color={colors.primary} /> : undefined
                  }
                  onPress={() => {
                    onChange(c.id);
                    setOpen(false);
                  }}
                />
              </View>
            ))}
          </View>
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    minHeight: 40,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
});
