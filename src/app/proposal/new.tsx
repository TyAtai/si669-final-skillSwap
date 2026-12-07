import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ExchangeFormat } from '@/domain/types';
import { PersonAvatar } from '@/features/common';
import { useAppStore } from '@/store/appStore';
import { useData, useMe, useRecommendations } from '@/store/selectors';
import { Button, Callout, EmptyState, FilterChip, Screen, SegmentedControl, Text, TextField, useToast } from '@/ui/components';
import { spacing } from '@/ui/theme';

const FORMATS: { value: ExchangeFormat; label: string }[] = [
  { value: 'in_person', label: 'In person' },
  { value: 'remote', label: 'Video call' },
  { value: 'either', label: 'Either' },
];
const PLACES = ['Shapiro Library', 'Duderstadt Center', 'Pierpont Commons', 'Comet Coffee'];

export default function ProposalScreen() {
  const { conversationId, swapId } = useLocalSearchParams<{ conversationId?: string; swapId?: string }>();
  const data = useData();
  const me = useMe();
  const toast = useToast();
  const propose = useAppStore((s) => s.proposeSwap);
  const revise = useAppStore((s) => s.reviseSwap);

  const existing = swapId ? data.swaps[swapId] : undefined;
  const convId = existing?.conversationId ?? conversationId ?? '';
  const conv = data.conversations[convId];
  const partner = conv ? data.profiles[conv.partnerId] : undefined;
  const request = conv?.requestId ? data.requests[conv.requestId] : undefined;
  const run = useRecommendations(conv?.requestId);
  const rec = run?.results.find((r) => r.candidateId === conv?.partnerId);

  const suggestedGive = rec?.suggestedAlternativeOffers[0]?.label ?? request?.offers[0] ?? '';
  const [userGives, setUserGives] = useState(
    existing?.terms.userGives ?? (suggestedGive ? (suggestedGive === 'Python programming' ? 'Python help for your problem sets' : suggestedGive) : ''),
  );
  const [partnerGives, setPartnerGives] = useState(existing?.terms.partnerGives ?? request?.need ?? '');
  const [details, setDetails] = useState(existing?.terms.details ?? '');
  const [format, setFormat] = useState<ExchangeFormat>(existing?.terms.format ?? 'in_person');
  const [location, setLocation] = useState(existing?.terms.location ?? '');
  const [timing, setTiming] = useState(existing?.terms.timing ?? '');

  if (!conv || !partner) return <EmptyState title="Conversation not found" />;

  const offerChips = [...new Set([...(request?.offers ?? []), ...me.skills.filter((s) => s.willingness !== 'unavailable').map((s) => s.label)])];
  const canSubmit = userGives.trim() && partnerGives.trim();

  const submit = () => {
    const terms = {
      userGives: userGives.trim(),
      partnerGives: partnerGives.trim(),
      details: details.trim() || undefined,
      format,
      location: format === 'remote' ? 'Video call' : location.trim() || undefined,
      timing: timing.trim() || undefined,
    };
    if (existing) revise(existing.id, terms);
    else propose(conv.id, terms);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    toast.show(existing ? 'Updated proposal sent' : `Proposal sent to ${partner.firstName}`, 'success');
    router.back();
  };

  return (
    <Screen
      edges={[]}
      contentStyle={{ paddingTop: spacing.md }}
      footer={<Button label={existing ? 'Send updated proposal' : 'Send proposal'} size="lg" fullWidth disabled={!canSubmit} onPress={submit} />}
    >
      <View style={styles.who}>
        <PersonAvatar person={me} size={40} />
        <Text variant="title3">⇄</Text>
        <PersonAvatar person={partner} size={40} />
        <Text variant="callout" color="textSecondary" style={{ flex: 1 }}>
          A swap between you and {partner.firstName}
        </Text>
      </View>

      {existing ? (
        <Callout title="Changing the terms" tone="warning" icon="alert-circle">
          {`${partner.firstName} will need to accept the new version. Earlier acceptance doesn’t carry over.`}
        </Callout>
      ) : null}

      <View style={styles.block}>
        <TextField label="You’ll provide" value={userGives} onChangeText={setUserGives} placeholder="What you’ll do for them" multiline />
        <View style={styles.chips}>
          {offerChips.slice(0, 5).map((o) => (
            <FilterChip key={o} label={o} selected={userGives === o} onPress={() => setUserGives(o)} />
          ))}
        </View>
      </View>

      <View style={styles.block}>
        <TextField
          label={`${partner.firstName} will provide`}
          value={partnerGives}
          onChangeText={setPartnerGives}
          placeholder="What they’ll do for you"
          multiline
        />
      </View>

      <Text variant="caption" color="textSecondary" style={{ marginBottom: spacing.lg }}>
        No prices, credits or hours to match. Fairness is whatever you both agree to.
      </Text>

      <View style={styles.block}>
        <Text variant="calloutStrong">Format</Text>
        <SegmentedControl options={FORMATS} value={format} onChange={setFormat} />
      </View>

      {format !== 'remote' ? (
        <View style={styles.block}>
          <TextField label="Where (optional)" value={location} onChangeText={setLocation} placeholder="A public spot works best" />
          <View style={styles.chips}>
            {PLACES.map((p) => (
              <FilterChip key={p} label={p} selected={location === p} onPress={() => setLocation(p)} />
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.block}>
        <TextField label="When (optional)" value={timing} onChangeText={setTiming} placeholder="e.g. Thursday evenings, starting this week" />
        <TextField label="Details (optional)" value={details} onChangeText={setDetails} placeholder="Anything you want to agree on up front" multiline />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  block: { gap: spacing.sm, marginBottom: spacing.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
