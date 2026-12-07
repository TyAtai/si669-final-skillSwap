import { Feather } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AREAS } from '@/domain/location';
import type { ReputationSummary } from '@/domain/reputation';
import type { Capability, Profile, Review, Willingness } from '@/domain/types';
import { Text } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

import { PersonAvatar, RatingInline, Stars } from './common';

export const WILLINGNESS_META: Record<Willingness, { label: string; color: string; icon: keyof typeof Feather.glyphMap }> = {
  available: { label: 'Available for swaps', color: colors.primary, icon: 'check-circle' },
  ask_first: { label: 'Ask me first', color: colors.partial, icon: 'help-circle' },
  unavailable: { label: 'Unavailable', color: colors.textTertiary, icon: 'slash' },
};

const SLOT_LABEL = {
  weekday_mornings: 'Weekday mornings',
  weekday_afternoons: 'Weekday afternoons',
  weekday_evenings: 'Weekday evenings',
  weekends: 'Weekends',
} as const;
const FORMAT_LABEL = { in_person: 'In person', remote: 'Video calls', either: 'In person or video' } as const;

export function ProfileView({
  person,
  rep,
  reviews,
  profiles,
  actions,
  extra,
}: {
  person: Profile;
  rep?: ReputationSummary;
  reviews: Review[];
  profiles: Record<string, Profile>;
  actions?: ReactNode;
  extra?: ReactNode;
}) {
  const caps = [...person.skills, ...person.resources];
  return (
    <View>
      <View style={styles.hero}>
        <PersonAvatar person={person} size={96} />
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
        {actions ? <View style={{ marginTop: spacing.md, alignSelf: 'stretch' }}>{actions}</View> : null}
      </View>

      <Section title="About">
        <Text variant="body" color="textSecondary">
          {person.bio}
        </Text>
      </Section>

      <Section title="Skills & resources">
        {caps.length === 0 ? (
          <Text variant="callout" color="textSecondary">
            Nothing listed yet.
          </Text>
        ) : (
          caps.map((c) => <CapabilityRow key={c.id} cap={c} />)
        )}
      </Section>

      {person.interests.length > 0 ? (
        <Section title="Interests">
          <Text variant="body">{person.interests.map((i) => i.label).join('  ·  ')}</Text>
        </Section>
      ) : null}

      <Section title="Availability & preferences">
        <InfoRow icon="calendar" label={person.availability.map((s) => SLOT_LABEL[s]).join(', ')} />
        <InfoRow icon="video" label={FORMAT_LABEL[person.preferredFormat]} />
        <InfoRow icon="map-pin" label={`Around ${AREAS[person.area].label} (approximate)`} />
        <InfoRow icon="shuffle" label={person.openToAlternatives ? 'Open to alternative swap proposals' : 'Prefers swaps that match their listing'} />
      </Section>

      {extra}

      <Section title={rep && rep.ratingCount > 0 ? `Reviews · ${rep.ratingAverage?.toFixed(1)} from ${rep.ratingCount}` : 'Reviews'}>
        {reviews.length === 0 ? (
          <Text variant="callout" color="textSecondary">
            {rep?.isNew ? 'New member. No reviews yet.' : 'Earlier reviews are summarized in the rating above.'}
          </Text>
        ) : (
          reviews
            .slice()
            .sort((a, b) => b.at - a.at)
            .map((r) => {
              const author = profiles[r.authorId];
              return (
                <View key={r.id} style={styles.review}>
                  <View style={styles.reviewHead}>
                    {author ? <PersonAvatar person={author} size={28} /> : null}
                    <Text variant="calloutStrong" style={{ flex: 1 }}>
                      {author?.firstName ?? 'Member'}
                    </Text>
                    <Stars value={r.rating} size={14} label="Rating" />
                  </View>
                  {r.comment ? (
                    <Text variant="callout" color="textSecondary">
                      {r.comment}
                    </Text>
                  ) : null}
                </View>
              );
            })
        )}
      </Section>
    </View>
  );
}

export function CapabilityRow({ cap, trailing }: { cap: Capability; trailing?: ReactNode }) {
  const w = WILLINGNESS_META[cap.willingness];
  return (
    <View style={styles.capRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" color={cap.willingness === 'unavailable' ? 'textTertiary' : 'text'}>
          {cap.label}
          {cap.kind === 'resource' ? <Text variant="caption" color="textSecondary">{'  '}to lend</Text> : null}
        </Text>
        {cap.description ? (
          <Text variant="callout" color="textSecondary">
            {cap.description}
          </Text>
        ) : null}
      </View>
      {trailing ?? (
        <View style={styles.will}>
          <Feather name={w.icon} size={14} color={w.color} />
          <Text variant="caption" style={{ color: w.color }}>
            {w.label}
          </Text>
        </View>
      )}
    </View>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text variant="title3" accessibilityRole="header" style={{ flex: 1 }}>
          {title}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

function InfoRow({ icon, label }: { icon: keyof typeof Feather.glyphMap; label: string }) {
  return (
    <View style={styles.info}>
      <Feather name={icon} size={17} color={colors.textSecondary} />
      <Text variant="body" style={{ flex: 1 }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.xxs, paddingTop: spacing.md, paddingBottom: spacing.lg },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xxs },
  section: { paddingVertical: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, gap: spacing.sm },
  sectionHead: { flexDirection: 'row', alignItems: 'center' },
  capRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.xs },
  will: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  info: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
  review: { gap: 4, paddingVertical: spacing.xs },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
