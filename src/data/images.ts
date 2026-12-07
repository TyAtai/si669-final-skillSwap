/**
 * Bundled photo registry. Keys match `Profile.avatarKey`. Any person without a photo falls back to an
 * initials avatar. Only add license-cleared images and record them in assets/images/ATTRIBUTIONS.md.
 */
import type { ImageSource } from 'expo-image';

export const avatarImages: Record<string, ImageSource | number> = {};
