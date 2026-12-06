import { Feather } from '@expo/vector-icons';
import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Avatar, Button, Card, PressableScale, Tag, Text } from '@/ui/components';
import { colors, radius, spacing, type Tone } from '@/ui/theme';

export type ExchangePref = 'gift' | 'swap' | 'credits' | 'open';

export const PREF_META: Record<ExchangePref, { label: string; tone: Tone; icon: keyof typeof Feather.glyphMap }> = {
  gift: { label: 'Just sharing', tone: 'gift', icon: 'gift' },
  swap: { label: 'Direct swap', tone: 'primary', icon: 'repeat' },
  credits: { label: 'Time credits', tone: 'credit', icon: 'clock' },
  open: { label: 'Open to offers', tone: 'neutral', icon: 'smile' },
};

export type PostCardProps = {
  kind: 'offer' | 'request';
  author: { name: string; avatar?: ImageSource | number; verified?: boolean };
  communityName: string;
  title: string;
  body: string;
  timeAgo: string;
  availability?: string;
  area: string;
  prefs: ExchangePref[];
  image?: ImageSource | number;
  saved?: boolean;
  thanksCount?: number;
  onPress?: () => void;
  onPrimaryAction?: () => void;
  onMessage?: () => void;
  onToggleSave?: () => void;
  onThank?: () => void;
};

/** A neighbor's post in the Discover feed. Copy is conversational; CTAs depend on post kind. */
export function PostCard(p: PostCardProps) {
  const isOffer = p.kind === 'offer';
  const primaryLabel = isOffer ? "I'm interested" : 'Offer to help';

  return (
    <Card padded={false} onPress={p.onPress} accessibilityLabel={`${p.author.name}: ${p.title}`}>
      <View style={styles.header}>
        <Avatar name={p.author.name} source={p.author.avatar} size={40} verified={p.author.verified} />
        <View style={{ flex: 1 }}>
          <Text variant="calloutStrong" numberOfLines={1}>
            {p.author.name}
          </Text>
          <Text variant="caption" color="textSecondary" numberOfLines={1}>
            {p.timeAgo} · {p.communityName}
          </Text>
        </View>
        <Tag label={isOffer ? 'Offer' : 'Request'} tone={isOffer ? 'offer' : 'request'} icon={isOffer ? 'heart' : 'help-circle'} />
      </View>

      {p.image ? <Image source={p.image} style={styles.image} contentFit="cover" transition={150} accessibilityIgnoresInvertColors /> : null}

      <View style={styles.body}>
        <Text variant="title3">{p.title}</Text>
        <Text variant="body" color="textSecondary" numberOfLines={3}>
          {p.body}
        </Text>

        <View style={styles.meta}>
          {p.availability ? <MetaItem icon="calendar" text={p.availability} /> : null}
          <MetaItem icon="map-pin" text={p.area} />
        </View>

        <View style={styles.prefs}>
          {p.prefs.map((k) => (
            <Tag key={k} label={PREF_META[k].label} tone={PREF_META[k].tone} icon={PREF_META[k].icon} />
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Button label={primaryLabel} size="sm" onPress={p.onPrimaryAction} />
        <Button label="Message" size="sm" variant="secondary" icon="message-circle" onPress={p.onMessage} />
        <View style={{ flex: 1 }} />
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Thank ${p.author.name}${p.thanksCount ? `, ${p.thanksCount} thanks` : ''}`}
          onPress={p.onThank}
          hitSlop={8}
          style={styles.iconAction}
        >
          <Feather name="thumbs-up" size={19} color={colors.textSecondary} />
          {p.thanksCount ? (
            <Text variant="caption" color="textSecondary">
              {p.thanksCount}
            </Text>
          ) : null}
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={p.saved ? 'Remove from saved' : 'Save post'}
          accessibilityState={{ selected: !!p.saved }}
          onPress={p.onToggleSave}
          hitSlop={8}
          style={styles.iconAction}
        >
          <Feather name="bookmark" size={19} color={p.saved ? colors.primary : colors.textSecondary} />
        </PressableScale>
      </View>
    </Card>
  );
}

function MetaItem({ icon, text }: { icon: keyof typeof Feather.glyphMap; text: string }) {
  return (
    <View style={styles.metaItem}>
      <Feather name={icon} size={14} color={colors.textSecondary} />
      <Text variant="caption" color="textSecondary">
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, paddingBottom: spacing.sm },
  image: { height: 180, marginHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  body: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.xs },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: 2 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  prefs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xxs },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.md,
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  iconAction: {
    minWidth: 40,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});
