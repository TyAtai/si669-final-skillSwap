import { Feather } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Callout, Card, IconButton, Screen, Text, useToast } from '@/ui/components';
import { colors, spacing, tones } from '@/ui/theme';

export default function NewPostScreen() {
  const toast = useToast();
  const soon = () => toast.show('The post form is coming in Phase 3.');

  return (
    <Screen edges={[]} contentStyle={{ paddingTop: spacing.md, gap: spacing.md }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton icon="x" accessibilityLabel="Close" variant="filled" onPress={() => router.back()} />
          ),
        }}
      />
      <Text variant="title2">What would you like to do?</Text>
      <Choice
        icon="heart"
        tone="offer"
        title="Offer something"
        body="Share a skill, some spare time, extra food, or a tool you're not using."
        onPress={soon}
      />
      <Choice
        icon="help-circle"
        tone="request"
        title="Ask for something"
        body="Let neighbors know what you need — a hand, a lesson, or something to borrow."
        onPress={soon}
      />
      <Callout tone="primary" icon="users">
        You decide what you&apos;d like in return: nothing at all, a direct swap, or time credits.
      </Callout>
    </Screen>
  );
}

function Choice({
  icon,
  tone,
  title,
  body,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  tone: 'offer' | 'request';
  title: string;
  body: string;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress} accessibilityLabel={title} style={styles.choice}>
      <View style={[styles.icon, { backgroundColor: tones[tone].bg }]}>
        <Feather name={icon} size={24} color={tones[tone].fg} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="title3">{title}</Text>
        <Text variant="callout" color="textSecondary">
          {body}
        </Text>
      </View>
      <Feather name="chevron-right" size={22} color={colors.textTertiary} />
    </Card>
  );
}

const styles = StyleSheet.create({
  choice: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  icon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
