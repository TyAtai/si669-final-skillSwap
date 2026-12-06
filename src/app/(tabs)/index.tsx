import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { avatarImages, postImages } from '@/data/images';
import { CommunitySwitcher } from '@/features/community/CommunitySwitcher';
import { PostCard } from '@/features/posts/PostCard';
import { prefChips } from '@/features/posts/postView';
import { useActions } from '@/store/appStore';
import { useAppData, useFeed, useImpact, useMembers, useSession, useUnreadCount } from '@/store/selectors';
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
import { getGreeting, timeAgo } from '@/utils/time';
import { useNow } from '@/utils/useNow';

type Filter = 'forYou' | 'offers' | 'requests' | 'nearby';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'forYou', label: 'For You' },
  { key: 'offers', label: 'Offers' },
  { key: 'requests', label: 'Requests' },
  { key: 'nearby', label: 'Nearby' },
];

export default function DiscoverScreen() {
  const toast = useToast();
  const actions = useActions();
  const data = useAppData();
  const { me, community, myCommunities } = useSession();
  const feed = useFeed();
  const impact = useImpact();
  const members = useMembers();
  const unread = useUnreadCount();
  const [filter, setFilter] = useState<Filter>('forYou');
  const [query, setQuery] = useState('');
  const now = useNow();

  const posts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return feed.filter((p) => {
      if (p.authorId === me.id) return false;
      if (filter === 'offers' && p.kind !== 'offer') return false;
      if (filter === 'requests' && p.kind !== 'request') return false;
      const author = data.users[p.authorId]?.name ?? '';
      return !q || `${p.title} ${p.body} ${author}`.toLowerCase().includes(q);
    });
  }, [feed, filter, query, data.users, me.id]);

  const neighbors = useMemo(
    () => members.filter((u) => u.id !== me.id).slice(0, 4).map((u) => ({ name: u.name, source: u.avatarKey ? avatarImages[u.avatarKey] : undefined })),
    [members, me.id],
  );

  const switchCommunity = (id: string) => {
    const r = actions.setActiveCommunity(id);
    if (!r.ok) toast.show(r.error.message, 'error');
  };

  const comingSoon = (what: string) => toast.show(`${what} is coming in the next build phase.`, 'info');

  return (
    <Screen padded={false} bottomInset={spacing.xxl}>
      <View style={styles.gutter}>
        <View style={styles.topRow}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text variant="callout" color="textSecondary">
              {getGreeting(new Date(now).getHours())}, {me.name.split(' ')[0]} 👋
            </Text>
            <CommunitySwitcher communities={myCommunities} activeId={community.id} onChange={switchCommunity} />
          </View>
          <IconButton
            icon="bell"
            accessibilityLabel="Notifications"
            variant="floating"
            badgeCount={unread}
            onPress={() => comingSoon('Notifications')}
          />
        </View>

        <Text variant="title1" style={styles.headline}>
          Share what you have.{'\n'}Find what you need.
        </Text>

        <Card variant="muted" style={styles.summary}>
          <AvatarStack people={neighbors} size={32} />
          <Text variant="callout" style={{ flex: 1 }}>
            <Text variant="calloutStrong">{impact.completedExchanges.toLocaleString()} exchanges</Text> shared in {community.name}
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
          posts.map((p) => {
            const author = data.users[p.authorId]!;
            const first = author.name.split(' ')[0];
            return (
              <PostCard
                key={p.id}
                kind={p.kind}
                author={{
                  name: author.name,
                  avatar: author.avatarKey ? avatarImages[author.avatarKey] : undefined,
                  verified: author.verification === 'demo',
                }}
                communityName={community.name}
                title={p.title}
                body={p.body}
                timeAgo={timeAgo(p.createdAt, now)}
                availability={p.availability}
                area={p.area}
                prefs={prefChips(p.prefs)}
                image={p.imageKey ? postImages[p.imageKey] : undefined}
                saved={p.savedBy.includes(me.id)}
                thanksCount={p.thanksBy.length}
                onPress={() => comingSoon('Post details')}
                onPrimaryAction={() => comingSoon('Proposals')}
                onMessage={() => comingSoon('Messaging')}
                onToggleSave={() => {
                  const r = actions.toggleSave(p.id);
                  if (!r.ok) toast.show(r.error.message, 'error');
                }}
                onThank={() => {
                  const r = actions.thankPost(p.id);
                  if (r.ok) toast.show(`You thanked ${first} 💚`, 'success');
                  else if (r.error.code !== 'ALREADY_DONE') toast.show(r.error.message, 'error');
                }}
              />
            );
          })
        )}
        <Text variant="caption" color="textTertiary" align="center">
          Fictional demo neighbors · stored on this device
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
