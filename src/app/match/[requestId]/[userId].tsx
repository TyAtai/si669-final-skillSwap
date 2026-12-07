import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { AREAS } from '@/domain/location';
import { CLASSIFICATION_META } from '@/features/classification';
import { ClassificationLabel, ExchangeSummary, PersonAvatar, RatingInline } from '@/features/common';
import { recommendationContext } from '@/features/eventContext';
import { matchTrade } from '@/features/MatchCard';
import { useAppStore } from '@/store/appStore';
import { useData, useRecommendations, useReputations } from '@/store/selectors';
import { Button, EmptyState, IconButton, PressableScale, Screen, Text, useToast } from '@/ui/components';
import { colors, radius, spacing } from '@/ui/theme';

export default function MatchDetailScreen() {
  const { requestId, userId } = useLocalSearchParams<{ requestId: string; userId: string }>();
  const data = useData();
  const run = useRecommendations(requestId);
  const reps = useReputations();
  const toast = useToast();
  const logEvent = useAppStore((s) => s.logEvent);
  const toggleSave = useAppStore((s) => s.toggleSave);
  const dismiss = useAppStore((s) => s.dismiss);
  const startConversation = useAppStore((s) => s.startConversation);

  const rec = run?.results.find((r) => r.candidateId === userId);
  const person = data.profiles[userId];
  const viewed = useRef(false);

  useEffect(() => {
    if (rec && !viewed.current) {
      viewed.current = true;
      logEvent('view', rec.candidateId, recommendationContext(rec));
    }
  }, [rec, logEvent]);

  if (!person) return <EmptyState title="Person not found" />;
  if (!rec) {
    return <EmptyState icon="info" title="No longer a match" message="This suggestion changed after your request was updated." />;
  }

  const { theyGive, youGive } = matchTrade(rec);
  const saved = data.saved.includes(person.id);
  const rep = reps[person.id];
  const ctx = recommendationContext(rec);

  const message = () => {
    const convId = startConversation(person.id, { requestId, classification: rec.classification, ctx });
    router.push({ pathname: '/chat/[id]', params: { id: convId } });
  };

  return (
    <Screen
      edges={[]}
      footer={
        <View style={styles.footer}>
          <IconButton
            icon="bookmark"
            variant="filled"
            accessibilityLabel={saved ? 'Saved' : 'Save'}
            color={saved ? colors.primary : colors.text}
            onPress={() => {
              toggleSave(person.id);
              toast.show(saved ? 'Removed from saved' : `Saved ${person.firstName}`, 'success');
            }}
          />
          <IconButton
            icon="x"
            variant="filled"
            accessibilityLabel="Not a fit"
            onPress={() => {
              dismiss(requestId, person.id, ctx);
              toast.show(`We won’t suggest ${person.firstName} for this request`);
              router.back();
            }}
          />
          <Button label={`Message ${person.firstName}`} icon="message-circle" size="lg" style={{ flex: 1 }} onPress={message} />
        </View>
      }
    >
      <View style={styles.hero}>
        <PersonAvatar person={person} size={112} />
        <Text variant="title1" align="center">
          {person.name}
        </Text>
        <Text variant="callout" color="textSecondary" align="center">
          {person.tagline}
        </Text>
        <View style={styles.heroMeta}>
          <RatingInline rep={rep} />
          <Text variant="caption" color="textSecondary">
            · {AREAS[person.area].label}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <ClassificationLabel value={rec.classification} />
        <Text variant="callout" color="textSecondary" style={{ marginTop: spacing.xs }}>
          {CLASSIFICATION_META[rec.classification].help}
        </Text>
      </View>

      <View style={styles.section}>
        <Text variant="title3" style={styles.h}>
          Why we suggested {person.firstName}
        </Text>
        <View style={{ gap: spacing.sm }}>
          {rec.explanations.map((e) => (
            <View key={e} style={styles.reason}>
              <Feather name="check" size={18} color={colors.primary} style={{ marginTop: 2 }} />
              <Text variant="body" style={{ flex: 1 }}>
                {e}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text variant="title3" style={styles.h}>
          A possible swap
        </Text>
        <ExchangeSummary give={youGive} get={theyGive} getLabel={`${person.firstName} could give you`} giveLabel="You could give" />
        <Text variant="caption" color="textSecondary" style={{ marginTop: spacing.xs }}>
          {rec.classification === 'direct'
            ? 'A starting point. You two agree on the details in chat.'
            : 'Not agreed yet. Talk it through, then propose terms you’re both happy with.'}
        </Text>
      </View>

      <View style={[styles.section, styles.facts]}>
        <Fact icon="map-pin" label={rec.proximityLabel} />
        <Fact icon="calendar" label={rec.availabilityLabel} />
      </View>

      <View style={styles.section}>
        <Text variant="title3" style={styles.h}>
          About {person.firstName}
        </Text>
        <Text variant="body" color="textSecondary">
          {person.bio}
        </Text>
        <Button
          label="View full profile"
          variant="ghost"
          size="sm"
          style={{ marginTop: spacing.xs, marginLeft: -spacing.sm }}
          onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}
        />
      </View>

      <PressableScale
        onPress={() => router.push({ pathname: '/dev/inspect', params: { requestId, userId } })}
        accessibilityRole="button"
        style={styles.inspect}
        pressedStyle={{ transform: [] }}
      >
        <Feather name="sliders" size={15} color={colors.textTertiary} />
        <Text variant="caption" color="textTertiary">
          How this was calculated
        </Text>
      </PressableScale>
    </Screen>
  );
}

function Fact({ icon, label }: { icon: keyof typeof Feather.glyphMap; label: string }) {
  return (
    <View style={styles.fact}>
      <Feather name={icon} size={16} color={colors.textSecondary} />
      <Text variant="callout" color="text">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.xs, paddingTop: spacing.md, paddingBottom: spacing.xl },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xxs },
  section: { paddingVertical: spacing.xl, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  h: { marginBottom: spacing.md },
  reason: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', paddingVertical: 2 },
  facts: { flexDirection: 'row', gap: spacing.lg, flexWrap: 'wrap' },
  fact: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.surfaceMuted, borderRadius: radius.md, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  inspect: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: spacing.md },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
