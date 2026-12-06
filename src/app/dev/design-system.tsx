import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Avatar,
  AvatarStack,
  BarBreakdown,
  BottomSheet,
  Button,
  Callout,
  Card,
  CreditAmount,
  FilterChip,
  IconButton,
  ListRow,
  Screen,
  SearchField,
  SegmentedControl,
  SimulatedTag,
  Skeleton,
  StatTile,
  Tag,
  Text,
  TextField,
  useToast,
} from '@/ui/components';
import { colors, radius, spacing, typography, type TypographyVariant } from '@/ui/theme';

/** Living reference of tokens and primitives. Reached from Profile → Design system. */
export default function DesignSystemScreen() {
  const toast = useToast();
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [chip, setChip] = useState('forYou');
  const [sheet, setSheet] = useState(false);

  return (
    <Screen edges={[]} contentStyle={{ gap: spacing.xl, paddingTop: spacing.md }}>
      <Section title="Color">
        <View style={styles.swatches}>
          {(['primary', 'primarySoft', 'ink', 'bg', 'surfaceMuted', 'offerSoft', 'requestSoft', 'giftSoft', 'creditSoft', 'danger'] as const).map(
            (c) => (
              <View key={c} style={styles.swatchWrap}>
                <View style={[styles.swatch, { backgroundColor: colors[c] }]} />
                <Text variant="caption" color="textSecondary" style={{ fontSize: 11 }} numberOfLines={1}>
                  {c}
                </Text>
              </View>
            ),
          )}
        </View>
      </Section>

      <Section title="Typography · Inter">
        {(Object.keys(typography) as TypographyVariant[])
          .filter((v) => !v.startsWith('button'))
          .map((v) => (
            <Text key={v} variant={v} numberOfLines={1}>
              {v} — Share what you have
            </Text>
          ))}
      </Section>

      <Section title="Buttons">
        <View style={styles.wrapRow}>
          <Button label="Propose a swap" icon="repeat" />
          <Button label="Message" variant="secondary" icon="message-circle" />
          <Button label="Follow" variant="ink" />
          <Button label="Later" variant="ghost" />
          <Button label="Cancel exchange" variant="destructive" size="sm" />
          <Button label="Sending" loading />
        </View>
        <Button label="Confirm completion" size="lg" fullWidth onPress={() => toast.show('Exchange completed 🎉', 'success')} />
      </Section>

      <Section title="Chips & tags">
        <View style={styles.wrapRow}>
          {['forYou', 'offers', 'requests'].map((k) => (
            <FilterChip key={k} label={k} selected={chip === k} onPress={() => setChip(k)} />
          ))}
        </View>
        <View style={styles.wrapRow}>
          <Tag label="Offer" tone="offer" icon="heart" />
          <Tag label="Request" tone="request" icon="help-circle" />
          <Tag label="Just sharing" tone="gift" icon="gift" />
          <Tag label="Direct swap" tone="primary" icon="repeat" />
          <Tag label="Time credits" tone="credit" icon="clock" />
          <Tag label="Completed" tone="success" icon="check" />
          <SimulatedTag />
        </View>
      </Section>

      <Section title="Avatars">
        <View style={[styles.wrapRow, { alignItems: 'center' }]}>
          <Avatar name="Sarah Okafor" size={56} verified />
          <Avatar name="Diego Ramirez" size={44} />
          <Avatar name="Wei Zhang" size={36} />
          <AvatarStack people={[{ name: 'Amara Lewis' }, { name: 'Tom Becker' }, { name: 'Priya Nair' }, { name: 'Lena Park' }]} />
          <IconButton icon="bell" accessibilityLabel="Notifications" variant="floating" badgeCount={3} />
          <IconButton icon="x" accessibilityLabel="Close" variant="filled" />
        </View>
      </Section>

      <Section title="Inputs">
        <SearchField placeholder="Search skills, items, neighbors" />
        <TextField label="Title" placeholder="e.g. Extra banana bread" helper="Keep it friendly and short." />
        <TextField label="What would you like in return?" placeholder="Anything helps!" error="Please add a short note." />
        <SegmentedControl
          value={seg}
          onChange={setSeg}
          options={[
            { value: 'a', label: 'Messages' },
            { value: 'b', label: 'Proposals' },
            { value: 'c', label: 'Exchanges' },
          ]}
        />
      </Section>

      <Section title="Cards, rows & stats">
        <Card>
          <ListRow title="Rohan Mehta" subtitle="Cooks a mean dal · North Campus" leading={<Avatar name="Rohan Mehta" />} chevron onPress={() => {}} />
        </Card>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <StatTile value="148" label="Exchanges" icon="repeat" tone="primary" />
          <StatTile value="212" label="Hours shared" icon="clock" tone="credit" />
        </View>
        <Card>
          <BarBreakdown
            title="How neighbors exchanged"
            segments={[
              { label: 'Swaps', count: 71, tone: 'primary' },
              { label: 'Credits', count: 49, tone: 'credit' },
              { label: 'Gifts', count: 28, tone: 'gift' },
            ]}
          />
        </Card>
        <View style={[styles.wrapRow, { alignItems: 'center' }]}>
          <CreditAmount minor={150} />
          <CreditAmount minor={100} size="sm" />
          <CreditAmount minor={250} size="lg" />
        </View>
      </Section>

      <Section title="Feedback">
        <Callout title="How credits work">
          Credits help when a direct swap isn&apos;t possible. They can&apos;t be bought or cashed out.
        </Callout>
        <Callout tone="primary" icon="zap" title="Smart match">
          Sarah has extra banana bread and needs computer help — which you offer.
        </Callout>
        <View style={{ gap: spacing.xs }}>
          <Skeleton width="60%" />
          <Skeleton height={80} rounded={radius.lg} />
        </View>
        <Button label="Open bottom sheet" variant="secondary" onPress={() => setSheet(true)} />
      </Section>

      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Bottom sheet">
        <Text variant="body" color="textSecondary">
          Used for the community switcher, filters, and proposal steps.
        </Text>
      </BottomSheet>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="eyebrow" color="textSecondary">
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatchWrap: { width: 96, gap: 4 },
  swatch: {
    height: 44,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
