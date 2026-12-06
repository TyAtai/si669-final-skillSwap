import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { CommunitySwitcher } from '@/features/community/CommunitySwitcher';
import { PostCard } from '@/features/posts/PostCard';
import { previewCommunities, previewPosts } from '@/features/preview/previewContent';
import {
  AvatarStack,
  Card,
  EmptyState,
  FilterChip,
  IconButton,
  Screen,
  SearchField,
  Text,
  useToast,
} from '@/ui/components';
import { layout, spacing } from '@/ui/theme';
import { getGreeting } from '@/utils/time';

type Filter = 'forYou' | 'offers' | 'requests' | 'nearby';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'forYou', label: 'For You' },
  { key: 'offers', label: 'Offers' },
  { key: 'requests', label: 'Requests' },
  { key: 'nearby', label: 'Nearby' },
];

export default function DiscoverScreen() {
  const toast = useToast();
  const [communityId, setCommunityId] = useState(previewCommunities[0]!.id);
  const [filter, setFilter] = useState<Filter>('forYou');
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [thanked, setThanked] = useState<Record<string, boolean>>({});

  const community = previewCommunities.find((c) => c.id === communityId)!;
  const posts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return previewPosts.filter((p) => {
      if (filter === 'offers' && p.kind !== 'offer') return false;
      if (filter === 'requests' && p.kind !== 'request') return false;
      return !q || `${p.title} ${p.body} ${p.author}`.toLowerCase().includes(q);
    });
  }, [filter, query]);

  const comingSoon = (what: string) => toast.show(`${what} is coming in the next build phase.`, 'info');

  return (
    <Screen padded={false} bottomInset={spacing.xxl}>
      <View style={styles.gutter}>
        <View style={styles.topRow}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text variant="callout" color="textSecondary">
              {getGreeting(new Date().getHours())}, Jordan 👋
            </Text>
            <CommunitySwitcher communities={previewCommunities} activeId={communityId} onChange={setCommunityId} />
          </View>
          <IconButton
            icon="bell"
            accessibilityLabel="Notifications"
            variant="floating"
            badgeCount={3}
            onPress={() => comingSoon('Notifications')}
          />
        </View>

        <Text variant="title1" style={styles.headline}>
          Share what you have.{'\n'}Find what you need.
        </Text>

        <Card variant="muted" style={styles.summary}>
          <AvatarStack
            people={[{ name: 'Sarah Okafor' }, { name: 'Diego Ramirez' }, { name: 'Wei Zhang' }, { name: 'Amara Lewis' }]}
            size={32}
          />
          <Text variant="callout" style={{ flex: 1 }}>
            <Text variant="calloutStrong">12 exchanges</Text> in {community.name} this week
          </Text>
        </Card>

        <SearchField placeholder="Search skills, items, neighbors" value={query} onChangeText={setQuery} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        style={{ flexGrow: 0 }}
      >
        {FILTERS.map((f) => (
          <FilterChip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </ScrollView>

      <View style={[styles.gutter, { gap: spacing.md }]}>
        {posts.length === 0 ? (
          <EmptyState
            icon="search"
            title="Nothing matches yet"
            message="Try a different word, or ask your neighbors — someone might have exactly what you need."
            actionLabel="Clear search"
            onAction={() => {
              setQuery('');
              setFilter('forYou');
            }}
          />
        ) : (
          posts.map((p) => (
            <PostCard
              key={p.id}
              kind={p.kind}
              author={{ name: p.author, verified: true }}
              communityName={community.name}
              title={p.title}
              body={p.body}
              timeAgo={p.timeAgo}
              availability={p.availability}
              area={p.area}
              prefs={p.prefs}
              saved={!!saved[p.id]}
              thanksCount={p.thanks + (thanked[p.id] ? 1 : 0)}
              onPress={() => comingSoon('Post details')}
              onPrimaryAction={() => comingSoon('Proposals')}
              onMessage={() => comingSoon('Messaging')}
              onToggleSave={() => setSaved((s) => ({ ...s, [p.id]: !s[p.id] }))}
              onThank={() => {
                if (!thanked[p.id]) toast.show(`You thanked ${p.author.split(' ')[0]} 💚`, 'success');
                setThanked((s) => ({ ...s, [p.id]: true }));
              }}
            />
          ))
        )}
        <Text variant="caption" color="textTertiary" align="center">
          Design preview content · fictional neighbors
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gutter: { paddingHorizontal: layout.screenGutter },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingTop: spacing.sm },
  headline: { marginTop: spacing.lg, marginBottom: spacing.md },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  filters: { gap: spacing.xs, paddingHorizontal: layout.screenGutter, paddingVertical: spacing.md },
});
