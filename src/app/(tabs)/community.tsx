import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { useImpact, useSession } from '@/store/selectors';
import { BarBreakdown, Button, Card, SectionHeader, StatTile, Tag, Text, Screen, useToast } from '@/ui/components';
import { colors, radius, spacing } from '@/ui/theme';

export default function CommunityScreen() {
  const toast = useToast();
  const { community } = useSession();
  const impact = useImpact();
  const hours = Math.round(impact.minutesShared / 60);

  return (
    <Screen>
      {/* Cover: replaced by a licensed local photo once the image set is approved (see assets/images/ATTRIBUTIONS.md). */}
      <View style={styles.cover} accessibilityLabel={`${community.name} cover`}>
        <Feather name={community.icon} size={40} color={colors.primary} />
      </View>

      <View style={styles.titleBlock}>
        <Tag label="Member" tone="primary" icon="check" />
        <Text variant="title1">{community.name}</Text>
        <Text variant="callout" color="textSecondary">
          {community.area} · {community.displayMemberCount.toLocaleString()} members
        </Text>
        <Text variant="body" color="textSecondary" style={{ marginTop: spacing.xs }}>
          {community.description}
        </Text>
      </View>

      <SectionHeader title="Community impact" />
      <View style={styles.row}>
        <StatTile value={impact.completedExchanges.toLocaleString()} label="Exchanges completed" icon="repeat" tone="primary" />
        <StatTile value={hours.toLocaleString()} label="Hours shared" icon="clock" tone="credit" />
      </View>
      <View style={[styles.row, { marginTop: spacing.sm }]}>
        <StatTile value={impact.surplusItems.toLocaleString()} label="Surplus items shared" icon="gift" tone="gift" />
        <StatTile value={impact.uniqueConnections.toLocaleString()} label="Neighbor connections" icon="users" tone="request" />
      </View>

      <Card style={{ marginTop: spacing.md }}>
        <BarBreakdown
          title="How neighbors exchanged"
          segments={[
            { label: 'Direct swaps', count: impact.byMethod.swap, tone: 'primary' },
            { label: 'Credit-assisted', count: impact.byMethod.credit, tone: 'credit' },
            { label: 'Gifts', count: impact.byMethod.gift, tone: 'gift' },
          ]}
        />
      </Card>

      <Text variant="caption" color="textTertiary" style={{ marginTop: spacing.sm }}>
        Illustrative demo baseline plus exchanges recorded in this app ({impact.recorded.completedExchanges} so far) · not real-world impact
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
