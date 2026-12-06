/**
 * Registry of bundled, license-cleared photos (see assets/images/ATTRIBUTIONS.md).
 * Keys are stable ids used by seed data; components fall back to initials / tinted covers when a key is absent.
 * Example once approved: `sarah: require('../../assets/images/avatars/sarah.jpg')`.
 */
export const avatarImages: Record<string, number> = {};
export const communityCovers: Record<string, number> = {};
export const postImages: Record<string, number> = {};
