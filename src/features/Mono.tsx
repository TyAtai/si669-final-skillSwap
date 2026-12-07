import { Text } from '@/ui/components';
import { colors } from '@/ui/theme';

/** Monospace diagnostic line for the developer inspection screens. */
export function Mono({ children }: { children: string }) {
  return (
    <Text variant="caption" style={{ fontFamily: 'Menlo', fontSize: 12, lineHeight: 17, color: colors.text }}>
      {children}
    </Text>
  );
}
