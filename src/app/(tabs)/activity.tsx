import { useState } from 'react';
import { View } from 'react-native';

import { EmptyState, Screen, SegmentedControl, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';

type Section = 'messages' | 'proposals' | 'exchanges';

const EMPTY: Record<Section, { icon: 'message-circle' | 'send' | 'repeat'; title: string; message: string }> = {
  messages: {
    icon: 'message-circle',
    title: 'No conversations yet',
    message: 'When you message a neighbor about a post, your conversation shows up here.',
  },
  proposals: {
    icon: 'send',
    title: 'No proposals yet',
    message: 'Swap proposals you send or receive will appear here, ready to accept, counter, or decline.',
  },
  exchanges: {
    icon: 'repeat',
    title: 'No exchanges in progress',
    message: 'Accepted swaps move here until you and your neighbor both confirm they are done.',
  },
};

export default function ActivityScreen() {
  const [section, setSection] = useState<Section>('messages');
  const e = EMPTY[section];
  return (
    <Screen>
      <Text variant="title1" accessibilityRole="header" style={{ marginTop: spacing.sm, marginBottom: spacing.md }}>
        Activity
      </Text>
      <SegmentedControl
        value={section}
        onChange={setSection}
        options={[
          { value: 'messages', label: 'Messages' },
          { value: 'proposals', label: 'Proposals' },
          { value: 'exchanges', label: 'Exchanges' },
        ]}
      />
      <View style={{ marginTop: spacing.xl }}>
        <EmptyState icon={e.icon} title={e.title} message={e.message} />
      </View>
    </Screen>
  );
}
