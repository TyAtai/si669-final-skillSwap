import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Avatar, Card, CreditAmount, Divider, ListRow, Screen, Tag, Text, useToast } from '@/ui/components';
import { avatarImages } from '@/data/images';
import { formatMinor } from '@/domain/format';
import { useSession, useWallet } from '@/store/selectors';
import { spacing } from '@/ui/theme';

export default function ProfileScreen() {
  const toast = useToast();
  const soon = (what: string) => toast.show(`${what} is coming in a later build phase.`);
  const { me, community } = useSession();
  const wallet = useWallet();

  return (
    <Screen>
      <View style={styles.header}>
        <Avatar
          name={me.name}
          source={me.avatarKey ? avatarImages[me.avatarKey] : undefined}
          size={84}
          verified={me.verification === 'demo'}
        />
        <Text variant="title1" style={{ marginTop: spacing.sm }}>
          {me.name}
        </Text>
        <Text variant="callout" color="textSecondary">
          {me.area}
        </Text>
        <View style={styles.tags}>
          <Tag label="Community member (demo)" tone="primary" icon="check" />
        </View>
      </View>

      <Card onPress={() => soon('The wallet')} accessibilityLabel="Open wallet" style={{ marginTop: spacing.lg }}>
        <Text variant="eyebrow" color="textSecondary">
          {community.name} wallet
        </Text>
        <View style={styles.walletRow}>
          <CreditAmount minor={wallet.available} size="lg" />
          <Text variant="caption" color="textSecondary">
            {wallet.reserved > 0
              ? `Available · ${formatMinor(wallet.reserved)} reserved until an exchange is confirmed`
              : 'Credits stay in this community'}
          </Text>
        </View>
      </Card>

      <Card style={{ marginTop: spacing.md }} padded={false}>
        <View style={{ paddingHorizontal: spacing.md }}>
          <ListRow title="Edit profile" leadingIcon="edit-3" chevron onPress={() => soon('Profile editing')} />
          <Divider inset={52} />
          <ListRow
            title="Design system"
            subtitle="Tokens and components preview"
            leadingIcon="layers"
            chevron
            onPress={() => router.push('/dev/design-system')}
          />
          <Divider inset={52} />
          <ListRow
            title="Demo settings"
            subtitle="Reset demo, demo controls"
            leadingIcon="sliders"
            chevron
            onPress={() => router.push('/demo')}
          />
        </View>
      </Card>
      <Text variant="caption" color="textTertiary" align="center" style={{ marginTop: spacing.md }}>
        Balances are derived from this device’s community ledger · no cash value
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', marginTop: spacing.lg },
  tags: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
  walletRow: { gap: spacing.xxs, marginTop: spacing.xs },
});
