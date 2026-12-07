import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import type { Profile, Swap } from '@/domain/types';
import { Card, Tag, Text } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

import { PersonAvatar, SWAP_STATUS_META, TradeRows } from './common';

export function SwapCard({ swap, partner, onPress, compact }: { swap: Swap; partner: Profile; onPress?: () => void; compact?: boolean }) {
  const status = SWAP_STATUS_META[swap.status];
  const waitingOnPartner = swap.status === 'proposed' && swap.acceptedVersion.user === swap.version;
  const waitingCompletion = swap.status === 'active' && swap.completionConfirmed.user && !swap.completionConfirmed.partner;
  return (
    <Card onPress={onPress} style={{ gap: spacing.md, padding: spacing.lg }}>
      <View style={styles.header}>
        {compact ? (
          <View style={styles.icon}>
            <Feather name="repeat" size={16} color={colors.primary} />
          </View>
        ) : (
          <PersonAvatar person={partner} size={40} />
        )}
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{compact ? (swap.status === 'proposed' ? 'Swap proposal' : `Swap · ${status.label.toLowerCase()}`) : `Swap with ${partner.firstName}`}</Text>
          <Text variant="caption" color="textSecondary">
            {swap.version > 1 ? `Version ${swap.version} · ` : ''}
            {waitingOnPartner
              ? `Waiting for ${partner.firstName} to accept`
              : waitingCompletion
                ? `Waiting for ${partner.firstName} to confirm`
                : swap.terms.timing ?? swap.terms.location ?? 'Details to be arranged'}
          </Text>
        </View>
        {compact ? null : <Tag label={status.label} tone={status.tone} />}
      </View>
      <TradeRows receive={swap.terms.partnerGives} provide={swap.terms.userGives} receiveLabel={`${partner.firstName} gives you`} />
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  icon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
