import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { SwapCard } from '@/features/SwapCard';
import { useData, useMyRequests, useSwaps } from '@/store/selectors';
import { Card, EmptyState, Screen, SegmentedControl, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';
import { recommendationsFor } from '@/store/derive';

type Tab = 'active' | 'pending' | 'done';

export default function SwapsScreen() {
  const data = useData();
  const swaps = useSwaps();
  const requests = useMyRequests();
  const [tab, setTab] = useState<Tab>('active');

  const active = swaps.filter((s) => s.status === 'active');
  const pending = swaps.filter((s) => s.status === 'proposed');
  const done = swaps.filter((s) => s.status === 'completed' || s.status === 'declined' || s.status === 'cancelled');
  const list = tab === 'active' ? active : tab === 'pending' ? pending : done;

  return (
    <Screen>
      <Text variant="title1" style={{ paddingTop: spacing.md, paddingBottom: spacing.lg }}>
        Swaps
      </Text>
      <SegmentedControl<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'active', label: `In progress${active.length ? ` · ${active.length}` : ''}` },
          { value: 'pending', label: `Pending${pending.length ? ` · ${pending.length}` : ''}` },
          { value: 'done', label: 'Completed' },
        ]}
      />

      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        {list.length === 0 ? (
          <EmptyState
            icon={tab === 'done' ? 'archive' : 'repeat'}
            title={tab === 'active' ? 'No swaps in progress' : tab === 'pending' ? 'No pending proposals' : 'No completed swaps yet'}
            message={tab === 'done' ? undefined : 'When you and a partner agree on a proposal, it shows up here.'}
          />
        ) : (
          list.map((s) => (
            <SwapCard key={s.id} swap={s} partner={data.profiles[s.partnerId]!} onPress={() => router.push({ pathname: '/swap/[id]', params: { id: s.id } })} />
          ))
        )}
      </View>

      {requests.length > 0 ? (
        <View style={{ marginTop: spacing.xxl, gap: spacing.sm }}>
          <Text variant="title3">Active requests</Text>
          {requests.map((r) => {
            const n = recommendationsFor(data, r.id)?.results.length ?? 0;
            return (
              <Card key={r.id} variant="muted" onPress={() => router.push({ pathname: '/request/[id]', params: { id: r.id } })}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {r.need}
                </Text>
                <Text variant="callout" color="textSecondary">
                  {n} {n === 1 ? 'match' : 'matches'} · Offering {r.offers[0]?.toLowerCase()}
                </Text>
              </Card>
            );
          })}
        </View>
      ) : null}
    </Screen>
  );
}
