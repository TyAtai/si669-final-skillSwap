import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AREA_IDS, AREAS } from '@/domain/location';
import type { Capability, ExchangeFormat, TimeSlot, Willingness } from '@/domain/types';
import { useAppStore } from '@/store/appStore';
import { useMe } from '@/store/selectors';
import { Button, FilterChip, Screen, SegmentedControl, Text, TextField, useToast } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

const SLOTS: { value: TimeSlot; label: string }[] = [
  { value: 'weekday_mornings', label: 'Weekday mornings' },
  { value: 'weekday_afternoons', label: 'Weekday afternoons' },
  { value: 'weekday_evenings', label: 'Weekday evenings' },
  { value: 'weekends', label: 'Weekends' },
];
const WILL: { value: Willingness; label: string }[] = [
  { value: 'available', label: 'Available' },
  { value: 'ask_first', label: 'Ask first' },
  { value: 'unavailable', label: 'Unavailable' },
];

export default function EditProfileScreen() {
  const me = useMe();
  const update = useAppStore((s) => s.updateProfile);
  const toast = useToast();
  const [bio, setBio] = useState(me.bio);
  const [area, setArea] = useState(me.area);
  const [availability, setAvailability] = useState<TimeSlot[]>(me.availability);
  const [format, setFormat] = useState<ExchangeFormat>(me.preferredFormat);
  const [openToAlternatives, setOpen] = useState(me.openToAlternatives);
  const [discoverable, setDiscoverable] = useState(me.discoverable);
  const [skills, setSkills] = useState<Capability[]>(me.skills);
  const [interests, setInterests] = useState(me.interests.map((i) => i.label).join(', '));
  const [newSkill, setNewSkill] = useState('');

  const save = () => {
    update({
      bio: bio.trim(),
      area,
      availability,
      preferredFormat: format,
      openToAlternatives,
      discoverable,
      skills,
      interests: interests
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((label, i) => ({ id: me.interests.find((x) => x.label === label)?.id ?? `int_me_${i}_${label}`, label })),
    });
    toast.show('Profile saved. Recommendations updated.', 'success');
    router.back();
  };

  return (
    <Screen edges={[]} contentStyle={{ paddingTop: spacing.md }} footer={<Button label="Save" size="lg" fullWidth onPress={save} />}>
      <View style={styles.block}>
        <TextField label="About you" value={bio} onChangeText={setBio} multiline />
      </View>

      <View style={styles.block}>
        <Text variant="title3">Skills</Text>
        <Text variant="callout" color="textSecondary">
          Having a skill doesn’t mean you have to offer it. Unavailable skills are never suggested.
        </Text>
        {skills.map((s, i) => (
          <View key={s.id} style={styles.skill}>
            <Text variant="bodyStrong">{s.label}</Text>
            <SegmentedControl
              options={WILL}
              value={s.willingness}
              onChange={(w) => setSkills((list) => list.map((x, j) => (j === i ? { ...x, willingness: w } : x)))}
            />
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <TextField value={newSkill} onChangeText={setNewSkill} placeholder="Add a skill, e.g. Guitar" />
          </View>
          <Button
            label="Add"
            variant="secondary"
            disabled={!newSkill.trim()}
            onPress={() => {
              setSkills((l) => [...l, { id: `cap_me_${Date.now()}`, kind: 'skill', label: newSkill.trim(), willingness: 'available' }]);
              setNewSkill('');
            }}
          />
        </View>
      </View>

      <View style={styles.block}>
        <TextField label="Interests" value={interests} onChangeText={setInterests} helper="Separate with commas" />
      </View>

      <View style={styles.block}>
        <Text variant="title3">Approximate area</Text>
        <Text variant="callout" color="textSecondary">
          Only the area is shown, never an address.
        </Text>
        <View style={styles.chips}>
          {AREA_IDS.map((a) => (
            <FilterChip key={a} label={AREAS[a].short} selected={area === a} onPress={() => setArea(a)} />
          ))}
        </View>
      </View>

      <View style={styles.block}>
        <Text variant="title3">Usually free</Text>
        <View style={styles.chips}>
          {SLOTS.map((s) => (
            <FilterChip
              key={s.value}
              label={s.label}
              selected={availability.includes(s.value)}
              onPress={() => setAvailability((l) => (l.includes(s.value) ? l.filter((x) => x !== s.value) : [...l, s.value]))}
            />
          ))}
        </View>
      </View>

      <View style={styles.block}>
        <Text variant="title3">Preferred format</Text>
        <SegmentedControl
          options={[
            { value: 'in_person', label: 'In person' },
            { value: 'either', label: 'Either' },
            { value: 'remote', label: 'Video' },
          ]}
          value={format}
          onChange={setFormat}
        />
      </View>

      <ToggleRow label="Open to alternative proposals" help="People can suggest swaps involving other skills on your profile." value={openToAlternatives} onChange={setOpen} />
      <ToggleRow label="Let people invite me" help="Appear in recommendations even when you have no active request." value={discoverable} onChange={setDiscoverable} />
    </Screen>
  );
}

function ToggleRow({ label, help, value, onChange }: { label: string; help: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.toggle}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{label}</Text>
        <Text variant="callout" color="textSecondary">
          {help}
        </Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.borderStrong }} accessibilityLabel={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.sm, marginBottom: spacing.xl },
  skill: { gap: spacing.xs, paddingVertical: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
