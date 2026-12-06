import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatMinor } from '@/domain/format';
import { getBalance } from '@/domain/ledger';
import { useActions, useAppStore } from '@/store/appStore';
import { useAppData, useSession } from '@/store/selectors';
import { Button, Callout, Card, Divider, ListRow, Screen, SectionHeader, Text, useToast } from '@/ui/components';
import { spacing } from '@/ui/theme';

const NOTE = {
  seeded: 'Fresh demo data',
  restored: 'Restored from this device',
  recovered: 'Saved data was unreadable — started fresh',
} as const;

/** Presenter controls. Everything here is local to this device; nothing is sent anywhere. */
export default function DemoSettingsScreen() {
  const toast = useToast();
  const actions = useActions();
  const data = useAppData();
  const { me, myCommunities } = useSession();
  const note = useAppStore((s) => s.hydrationNote);
  const [confirming, setConfirming] = useState(false);

  const reset = () => {
    actions.resetDemo();
    setConfirming(false);
    toast.show('Demo reset to its starting point', 'success');
    router.back();
  };

  return (
    <Screen>
      <Callout tone="primary" icon="smartphone" title="Local demo mode">
        SkillSwap is running entirely on this device with fictional neighbors. There is no server, and actions by
        other members are simulated and labeled as such.
      </Callout>

      <SectionHeader title="Wallets" />
      <Card padded={false}>
        <View style={{ paddingHorizontal: spacing.md }}>
          {myCommunities.map((c, i) => {
            const b = getBalance(data, c.id, me.id);
            return (
              <View key={c.id}>
                {i > 0 ? <Divider inset={52} /> : null}
                <ListRow
                  title={c.name}
                  subtitle={b.reserved > 0 ? `${formatMinor(b.reserved)} reserved` : 'Nothing reserved'}
                  leadingIcon={c.icon}
                  trailing={<Text variant="bodyStrong">{formatMinor(b.available)}</Text>}
                />
              </View>
            );
          })}
        </View>
      </Card>

      <SectionHeader title="Data" />
      <Card style={styles.dataCard}>
        <Text variant="callout" color="textSecondary">
          Status: {note ? NOTE[note] : '—'} · {Object.keys(data.exchanges).length} exchanges ·{' '}
          {data.ledger.length} ledger entries
        </Text>
        {confirming ? (
          <View style={{ gap: spacing.sm }}>
            <Text variant="bodyStrong">Reset everything to the starting demo?</Text>
            <Text variant="callout" color="textSecondary">
              This clears new posts, proposals, exchanges, reservations, and messages on this device.
            </Text>
            <Button label="Yes, reset demo" variant="destructive" icon="rotate-ccw" fullWidth onPress={reset} />
            <Button label="Keep my changes" variant="ghost" fullWidth onPress={() => setConfirming(false)} />
          </View>
        ) : (
          <Button label="Reset demo data" variant="secondary" icon="rotate-ccw" fullWidth onPress={() => setConfirming(true)} />
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dataCard: { gap: spacing.md },
});
