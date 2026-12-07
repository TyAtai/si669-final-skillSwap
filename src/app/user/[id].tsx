import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { ProfileView } from '@/features/ProfileView';
import { useAppStore } from '@/store/appStore';
import { useData, useReputations } from '@/store/selectors';
import { Button, EmptyState, Screen, useToast } from '@/ui/components';
import { spacing } from '@/ui/theme';

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const reps = useReputations();
  const toast = useToast();
  const startConversation = useAppStore((s) => s.startConversation);
  const setBlocked = useAppStore((s) => s.setBlocked);
  const person = data.profiles[id];
  if (!person) return <EmptyState title="Person not found" />;
  const blocked = data.blocked.includes(id);

  return (
    <Screen edges={[]}>
      <ProfileView
        person={person}
        rep={reps[person.id]}
        reviews={data.reviews.filter((r) => r.subjectId === person.id)}
        profiles={data.profiles}
        actions={
          <Button
            label={`Message ${person.firstName}`}
            icon="message-circle"
            fullWidth
            disabled={blocked}
            onPress={() => {
              const convId = startConversation(person.id);
              router.push({ pathname: '/chat/[id]', params: { id: convId } });
            }}
          />
        }
      />
      <View style={{ paddingVertical: spacing.md }}>
        <Button
          label={blocked ? `Unblock ${person.firstName}` : `Block ${person.firstName}`}
          variant="ghost"
          size="sm"
          style={{ alignSelf: 'center' }}
          onPress={() => {
            setBlocked(person.id, !blocked);
            toast.show(blocked ? 'Unblocked' : `${person.firstName} won’t appear in your recommendations`);
          }}
        />
      </View>
    </Screen>
  );
}
