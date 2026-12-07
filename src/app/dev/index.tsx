import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { defaultProvider } from '@/domain/matching/semantic';
import { WEIGHTS } from '@/domain/recommend';
import { useAppStore } from '@/store/appStore';
import { useData, useMyRequests, useOpportunities } from '@/store/selectors';
import { Button, Card, ListRow, Screen, Text, useToast } from '@/ui/components';
import { spacing } from '@/ui/theme';
import { Mono } from '@/features/Mono';

/** Development / demo tools. Reached from the bottom of Profile; not part of the normal product flow. */
export default function DevScreen() {
  const data = useData();
  const reset = useAppStore((s) => s.resetDemo);
  const toast = useToast();
  const requests = useMyRequests();
  const opps = useOpportunities();
  const p = data.preferences;

  return (
    <Screen edges={[]} contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }}>
      <Card variant="outlined" style={{ gap: spacing.sm }}>
        <Text variant="title3">Reset demo</Text>
        <Text variant="callout" color="textSecondary">
          Restores the seeded community, clears your requests, messages, swaps, reviews and learned preferences.
        </Text>
        <Button
          label="Reset to seeded state"
          variant="destructive"
          icon="rotate-ccw"
          onPress={() => {
            reset();
            toast.show('Demo data reset', 'success');
            router.dismissAll();
            router.navigate('/');
          }}
        />
      </Card>

      <View>
        <Text variant="title3" style={styles.h}>
          Inspect recommendations
        </Text>
        <Card padded={false}>
          {requests.map((r) => (
            <ListRow key={r.id} title={r.need} subtitle={`Offers: ${r.offers.join(', ')}`} chevron onPress={() => router.push({ pathname: '/dev/inspect', params: { requestId: r.id } })} />
          ))}
        </Card>
      </View>

      <View>
        <Text variant="title3" style={styles.h}>
          Preference model
        </Text>
        <Card style={{ gap: 4 }}>
          <Mono>{`events applied: ${p.eventCount}`}</Mono>
          <Mono>{`offerCategory:   ${JSON.stringify(p.offerCategory)}`}</Mono>
          <Mono>{`requestCategory: ${JSON.stringify(p.requestCategory)}`}</Mono>
          <Mono>{`format:          ${JSON.stringify(p.format)}`}</Mono>
          <Mono>{`closeness:       ${p.closeness}`}</Mono>
          <Mono>{`recent events:   ${data.events.slice(-6).map((e) => e.type).join(', ') || '—'}`}</Mono>
        </Card>
      </View>

      <View>
        <Text variant="title3" style={styles.h}>
          “People who could use your skills” ranking
        </Text>
        <Card style={{ gap: 4 }}>
          {opps.slice(0, 6).map((o) => (
            <Mono key={o.requestId}>
              {`#${o.rank} ${data.profiles[o.candidateId]!.firstName.padEnd(8)} score ${o.score.toFixed(3)}  core ${o.strength.toFixed(2)}  pers ${o.secondary.personalization.toFixed(2)}  prox ${o.secondary.proximity.toFixed(2)}`}
            </Mono>
          ))}
        </Card>
      </View>

      <View>
        <Text variant="title3" style={styles.h}>
          Engine
        </Text>
        <Card style={{ gap: 4 }}>
          <Mono>{`similarity: ${defaultProvider.id}`}</Mono>
          <Text variant="caption" color="textSecondary">
            {defaultProvider.description}
          </Text>
          <Mono>{`weights: ${JSON.stringify(WEIGHTS)}`}</Mono>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ h: { marginBottom: spacing.sm } });
