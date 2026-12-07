/**
 * Bundled photo registry. Keys match `Profile.avatarKey`. Anyone without a photo falls back to an initials
 * avatar. Photos are Unsplash License images; see assets/images/ATTRIBUTIONS.md.
 */
import type { ImageSource } from 'expo-image';

export const avatarImages: Record<string, ImageSource | number> = {
  aisha: require('../../assets/images/avatars/aisha.jpg'),
  alex: require('../../assets/images/avatars/alex.jpg'),
  ben: require('../../assets/images/avatars/ben.jpg'),
  chloe: require('../../assets/images/avatars/chloe.jpg'),
  daniel: require('../../assets/images/avatars/daniel.jpg'),
  emily: require('../../assets/images/avatars/emily.jpg'),
  ethan: require('../../assets/images/avatars/ethan.jpg'),
  grace: require('../../assets/images/avatars/grace.jpg'),
  hana: require('../../assets/images/avatars/hana.jpg'),
  isabella: require('../../assets/images/avatars/isabella.jpg'),
  jordan: require('../../assets/images/avatars/jordan.jpg'),
  kenji: require('../../assets/images/avatars/kenji.jpg'),
  liam: require('../../assets/images/avatars/liam.jpg'),
  lucia: require('../../assets/images/avatars/lucia.jpg'),
  marcus: require('../../assets/images/avatars/marcus.jpg'),
  maya: require('../../assets/images/avatars/maya.jpg'),
  noah: require('../../assets/images/avatars/noah.jpg'),
  omar: require('../../assets/images/avatars/omar.jpg'),
  priya: require('../../assets/images/avatars/priya.jpg'),
  ruth: require('../../assets/images/avatars/ruth.jpg'),
  sam: require('../../assets/images/avatars/sam.jpg'),
  sarah: require('../../assets/images/avatars/sarah.jpg'),
  zoe: require('../../assets/images/avatars/zoe.jpg'),
};
