import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import type { ExchangeFormat } from '@/domain/types';
import { useAppStore } from '@/store/appStore';
import { useData, useMe } from '@/store/selectors';
import { Button, FilterChip, Screen, SegmentedControl, Text, TextField } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

const FORMATS: { value: ExchangeFormat; label: string }[] = [
  { value: 'in_person', label: 'In person' },
  { value: 'either', label: 'Either' },
  { value: 'remote', label: 'Video call' },
];

export default function NewRequestScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useData();
  const existing = id ? data.requests[id] : undefined;
  const me = useMe();
  const createRequest = useAppStore((s) => s.createRequest);
  const updateRequest = useAppStore((s) => s.updateRequest);

  const [need, setNeed] = useState(existing?.need ?? '');
  const [offers, setOffers] = useState<string[]>(existing?.offers.length ? existing.offers : ['']);
  const [details, setDetails] = useState(existing?.details ?? '');
  const [timing, setTiming] = useState(existing?.timing ?? '');
  const [format, setFormat] = useState<ExchangeFormat>(existing?.format ?? 'either');
  const [openToAlternatives, setOpen] = useState(existing?.openToAlternatives ?? true);

  const offerable = me.skills.filter((s) => s.willingness === 'available');
  const cleanOffers = offers.map((o) => o.trim()).filter(Boolean);
  const canSubmit = need.trim().length > 2 && cleanOffers.length > 0;

  const setOffer = (i: number, v: string) => setOffers((list) => list.map((o, j) => (j === i ? v : o)));
  const addSuggestion = (label: string) => {
    const text = label === 'Piano' ? 'Beginner piano lessons' : label;
    setOffers((list) => {
      if (list.some((o) => o.toLowerCase() === text.toLowerCase())) return list;
      const emptyIdx = list.findIndex((o) => !o.trim());
      if (emptyIdx >= 0) return list.map((o, j) => (j === emptyIdx ? text : o));
      return [...list, text];
    });
  };

  const submit = () => {
    const payload = {
      need: need.trim(),
      offers: cleanOffers,
      details: details.trim() || undefined,
      timing: timing.trim() || undefined,
      format,
      openToAlternatives,
    };
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (existing) {
      updateRequest(existing.id, payload);
      router.back();
    } else {
      const newId = createRequest(payload);
      router.dismiss();
      router.push({ pathname: '/request/[id]', params: { id: newId } });
    }
  };

  return (
    <Screen
      edges={[]}
      contentStyle={{ paddingTop: spacing.md }}
      footer={
        <Button
          label={existing ? 'Save and update matches' : 'Find matches'}
          icon={existing ? undefined : 'search'}
          size="lg"
          fullWidth
          disabled={!canSubmit}
          onPress={submit}
        />
      }
    >
      <View style={styles.block}>
        <Text variant="title2">What do you need?</Text>
        <Text variant="callout" color="textSecondary">
          Say it the way you’d say it to a friend.
        </Text>
        <TextField
          value={need}
          onChangeText={setNeed}
          placeholder="e.g. Conversational English practice"
          multiline
          style={{ minHeight: 64 }}
          accessibilityLabel="What you need"
        />
      </View>

      <View style={styles.block}>
        <Text variant="title2">What can you offer in return?</Text>
        <Text variant="callout" color="textSecondary">
          No prices or hours to match. You and your partner decide what feels fair.
        </Text>
        {offers.map((o, i) => (
          <TextField
            key={i}
            value={o}
            onChangeText={(v) => setOffer(i, v)}
            placeholder={i === 0 ? 'e.g. Beginner piano lessons' : 'Another offer (optional)'}
            accessibilityLabel={i === 0 ? 'Your offer' : `Additional offer ${i}`}
            trailingIcon={i > 0 ? 'x' : undefined}
            trailingLabel="Remove offer"
            onTrailingPress={() => setOffers((list) => list.filter((_, j) => j !== i))}
          />
        ))}
        <View style={styles.chips}>
          {offerable.map((s) => (
            <FilterChip key={s.id} label={s.label} icon="plus" onPress={() => addSuggestion(s.label)} />
          ))}
        </View>
        {offers.length < 3 ? (
          <Button label="Add another offer" icon="plus" variant="ghost" size="sm" onPress={() => setOffers((l) => [...l, ''])} />
        ) : null}
      </View>

      <View style={styles.toggleRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyStrong">Open to other offers</Text>
          <Text variant="callout" color="textSecondary">
            Also show people who need something else on your profile, like Python or computer help.
          </Text>
        </View>
        <Switch
          value={openToAlternatives}
          onValueChange={setOpen}
          trackColor={{ true: colors.primary, false: colors.borderStrong }}
          accessibilityLabel="Open to alternative offers"
        />
      </View>

      <View style={styles.block}>
        <Text variant="bodyStrong">How would you like to meet?</Text>
        <SegmentedControl options={FORMATS} value={format} onChange={setFormat} />
      </View>

      <View style={styles.block}>
        <TextField label="Timing (optional)" value={timing} onChangeText={setTiming} placeholder="e.g. Weekday evenings" />
        <TextField
          label="Anything else? (optional)"
          value={details}
          onChangeText={setDetails}
          placeholder="Level, goals, where you’re based…"
          multiline
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.sm, marginBottom: spacing.xl },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xl,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
