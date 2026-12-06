import { Feather } from '@expo/vector-icons';
import { Image, type ImageSource } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getInitials, pickTint } from '../../utils/avatar';
import { colors, fontFamily } from '../theme';
import { Text } from './Text';

export type AvatarProps = {
  name: string;
  source?: ImageSource | number;
  size?: number;
  /** Shows a small check badge. Means "demo-verified community member" — never real ID verification. */
  verified?: boolean;
  ring?: boolean;
};

export function Avatar({ name, source, size = 44, verified, ring }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const tint = pickTint(name);
  const showImage = source != null && !failed;
  const badge = Math.max(14, Math.round(size * 0.32));

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={verified ? `${name}, community member` : name}
      style={{ width: size, height: size }}
    >
      <View
        style={[
          styles.circle,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: tint.bg },
          ring && styles.ring,
        ]}
      >
        {showImage ? (
          <Image
            source={source}
            style={{ width: size, height: size }}
            contentFit="cover"
            transition={150}
            onError={() => setFailed(true)}
          />
        ) : (
          <Text style={{ color: tint.fg, fontFamily: fontFamily.semibold, fontSize: size * 0.38, lineHeight: size * 0.46 }}>
            {size < 36 ? getInitials(name).charAt(0) : getInitials(name)}
          </Text>
        )}
      </View>
      {verified ? (
        <View
          style={[
            styles.badge,
            { width: badge, height: badge, borderRadius: badge / 2, right: -1, bottom: -1 },
          ]}
        >
          <Feather name="check" size={badge * 0.62} color={colors.onPrimary} />
        </View>
      ) : null}
    </View>
  );
}

/** Overlapping avatars for activity summaries. */
export function AvatarStack({ people, size = 28, max = 4 }: { people: AvatarProps[]; size?: number; max?: number }) {
  const shown = people.slice(0, max);
  return (
    <View style={{ flexDirection: 'row' }}>
      {shown.map((p, i) => (
        <View key={`${p.name}-${i}`} style={{ marginLeft: i === 0 ? 0 : -size * 0.25 }}>
          <Avatar {...p} size={size} ring />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  ring: { borderWidth: 2, borderColor: colors.surface },
  badge: {
    position: 'absolute',
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
