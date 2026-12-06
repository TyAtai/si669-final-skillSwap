import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale, Text } from '@/ui/components';
import { colors, elevation, layout, spacing } from '@/ui/theme';

type IconName = keyof typeof Feather.glyphMap;

const TAB_META: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Discover', icon: 'compass' },
  community: { label: 'Community', icon: 'users' },
  create: { label: 'Create', icon: 'plus' },
  activity: { label: 'Activity', icon: 'message-circle' },
  profile: { label: 'Profile', icon: 'user' },
};

/**
 * Custom bottom tab bar: four destinations plus a raised center "Create" action that opens the
 * creation modal instead of switching tabs.
 */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.xs) }]}>
      {state.routes.map((route, index) => {
        const meta = TAB_META[route.name];
        if (!meta) return null;
        const focused = state.index === index;

        if (route.name === 'create') {
          return (
            <View key={route.key} style={styles.item}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Create a post"
                accessibilityHint="Offer something or ask your community for help"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  router.push('/post/new');
                }}
                style={[styles.create, elevation.raised]}
              >
                <Feather name="plus" size={28} color={colors.onPrimary} />
              </PressableScale>
            </View>
          );
        }

        const color = focused ? colors.primary : colors.textTertiary;
        return (
          <PressableScale
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={meta.label}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={styles.item}
            pressedStyle={{ transform: [] }}
          >
            <Feather name={meta.icon} size={23} color={color} />
            <Text variant="caption" style={{ color, fontSize: 11, lineHeight: 14 }}>
              {meta.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.xs,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  item: {
    flex: 1,
    minHeight: layout.minTouch + 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  create: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    borderWidth: 4,
    borderColor: colors.surface,
  },
});
