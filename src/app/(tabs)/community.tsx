import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { previewCommunities } from '@/features/preview/previewContent';
import { BarBreakdown, Button, Card, SectionHeader, StatTile, Tag, Text, Screen, useToast } from '@/ui/components';
import { colors, radius, spacing } from '@/ui/theme';

export default function CommunityScreen() {
  const toast = useToast();
  const community = previewCommunities[0]!;

  return (
    <Screen>
      {/* Cover: replaced by a licensed local photo once the image set is approved (see assets/images/ATTRIBUTIONS.md). */}
      <View style={styles.cover} accessibilityLabel={`${community.name} cover`}>
        <Feather name="map" size={40} color={colors.primary} />
      </View>

      <View style={styles.titleBlock}>
        <Tag label="Member" tone="primary" icon="check" />
        <Text variant="title1">{community.name}</Text>
        <Text variant="callout" color="textSecondary">
          {community.area} · {community.members.toLocaleString()} members
        </Text>
        <Text variant="body" color="textSecondary" style={{ marginTop: spacing.xs }}>
          Neighbors around North Campus sharing rides, meals, skills, and a helping hand.
        </Text>
      </View>

      <SectionHeader title="Community impact" />
      <View style={styles.row}>
        <StatTile value="148" label="Exchanges completed" icon="repeat" tone="primary" />
        <StatTile value="212" label="Hours shared" icon="clock" tone="credit" />
      </View>
      <View style={[styles.row, { marginTop: spacing.sm }]}>
        <StatTile value="63" label="Surplus items shared" icon="gift" tone="gift" />
        <StatTile value="97" label="New connections" icon="users" tone="request" />
      </View>

      <Card style={{ marginTop: spacing.md }}>
        <BarBreakdown
          title="How neighbors exchanged"
          segments={[
            { label: 'Direct swaps', count: 71, tone: 'primary' },
            { label: 'Credit-assisted', count: 49, tone: 'credit' },
            { label: 'Gifts', count: 28, tone: 'gift' },
          ]}
        />
      </Card>

      <Text variant="caption" color="textTertiary" style={{ marginTop: spacing.sm }}>
        Illustrative demo data · not real-world impact
      </Text>

      <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
        <Button
          label="Browse other communities"
          variant="secondary"
          icon="compass"
          fullWidth
          onPress={() => toast.show('Community browsing is coming in Phase 5.')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: {
    height: 160,
    marginTop: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.xl },
  row: { flexDirection: 'row', gap: spacing.sm },
});
