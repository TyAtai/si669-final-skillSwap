import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CATEGORY_LABELS, type CategoryId } from '@/domain/matching/concepts';
import { ProfileView, Section } from '@/features/ProfileView';
import { useData, useMe, useReputations } from '@/store/selectors';
import { Button, ListRow, Screen, Text } from '@/ui/components';
import { colors, radius, spacing } from '@/ui/theme';

export default function ProfileScreen() {
  const me = useMe();
  const data = useData();
  const reps = useReputations();
  const reviews = data.reviews.filter((r) => r.subjectId === me.id);
  const completed = Object.values(data.swaps).filter((s) => s.status === 'completed').length;

  return (
    <Screen>
      <ProfileView
        person={me}
        rep={reps[me.id]}
        reviews={reviews}
        profiles={data.profiles}
        actions={<Button label="Edit profile" icon="edit-2" variant="secondary" fullWidth onPress={() => router.push('/profile/edit')} />}
        extra={
          <>
            <Section title="Exchange history">
              <Text variant="body" color="textSecondary">
                {reps[me.id]?.completedSwaps ?? 0} completed swaps in total, {completed} on this device.
              </Text>
              <Button label="See your swaps" variant="ghost" size="sm" style={{ marginLeft: -spacing.sm }} onPress={() => router.navigate('/swaps')} />
            </Section>
            <LearnedPreferences />
          </>
        }
      />

      <View style={styles.footer}>
        <ListRow leadingIcon="sliders" title="Demo & diagnostics" subtitle="Reset demo data, inspect recommendations" chevron onPress={() => router.push('/dev')} />
      </View>
    </Screen>
  );
}

function LearnedPreferences() {
  const prefs = useData().preferences;
  const rows: { label: string; v: number }[] = [
    ...Object.entries(prefs.offerCategory).map(([k, v]) => ({ label: `Sharing ${CATEGORY_LABELS[k as CategoryId].toLowerCase()}`, v: v ?? 0 })),
    ...Object.entries(prefs.requestCategory).map(([k, v]) => ({ label: `Learning ${CATEGORY_LABELS[k as CategoryId].toLowerCase()}`, v: v ?? 0 })),
    { label: 'In-person swaps', v: prefs.format.in_person },
    { label: 'Partners close by', v: prefs.closeness },
  ]
    .filter((r) => Math.abs(r.v) >= 0.01)
    .sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
    .slice(0, 5);

  return (
    <Section title="What SkillSwap has learned">
      {rows.length === 0 ? (
        <Text variant="callout" color="textSecondary">
          Nothing yet. Everyone starts neutral. As you save, contact, and complete swaps, suggestions adapt a little. Your explicit requests always
          come first.
        </Text>
      ) : (
        <View style={styles.prefCard}>
          {rows.map((r) => (
            <View key={r.label} style={styles.prefRow}>
              <Feather name={r.v >= 0 ? 'trending-up' : 'trending-down'} size={15} color={r.v >= 0 ? colors.primary : colors.textSecondary} />
              <Text variant="body" style={{ flex: 1 }}>
                {r.label}
              </Text>
              <Text variant="calloutStrong" color={r.v >= 0 ? 'primary' : 'textSecondary'}>
                {r.v > 0 ? '+' : ''}
                {r.v.toFixed(2)}
              </Text>
            </View>
          ))}
          <Text variant="caption" color="textSecondary">
            Learned from saves, contacts and completed swaps, never from your messages.
          </Text>
        </View>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  footer: { marginTop: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: spacing.sm },
  prefCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: spacing.xs, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  prefRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 2 },
});
