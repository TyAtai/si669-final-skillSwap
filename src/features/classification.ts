import type { Feather } from '@expo/vector-icons';

import type { MatchClassification } from '@/domain/types';
import type { tones } from '@/ui/theme';

export const CLASSIFICATION_META: Record<
  MatchClassification,
  { label: string; plural: string; tone: keyof typeof tones; icon: keyof typeof Feather.glyphMap; help: string }
> = {
  direct: {
    label: 'Direct match',
    plural: 'Direct matches',
    tone: 'direct',
    icon: 'repeat',
    help: 'Each of you is offering what the other is looking for.',
  },
  alternative: {
    label: 'Alternative match',
    plural: 'Alternative matches',
    tone: 'alternative',
    icon: 'shuffle',
    help: 'They can meet your need, and another skill on your profile fits what they need.',
  },
  partial: {
    label: 'Partial match',
    plural: 'Partial matches',
    tone: 'partial',
    icon: 'help-circle',
    help: 'They can meet your need. What you’d offer is based on their interests, not an active request.',
  },
  exploratory: {
    label: 'Exploratory match',
    plural: 'Exploratory matches',
    tone: 'exploratory',
    icon: 'compass',
    help: 'They can meet your need and are open to hearing what you could offer.',
  },
};
