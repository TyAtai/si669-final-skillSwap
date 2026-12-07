/**
 * SkillSwap design tokens.
 * Derived from the Figma moodboard's visual language (see docs/DESIGN_SYSTEM.md) and normalized into an
 * original system. Screens must use these tokens instead of hardcoded values.
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  bg: '#FAF8F5',
  surface: '#FFFFFF',
  surfaceMuted: '#F2EFEA',
  surfacePressed: '#EAE6DF',
  border: '#E7E2DA',
  borderStrong: '#D6D0C6',

  text: '#1A1A1A',
  textSecondary: '#5F5B55',
  textTertiary: '#8A847C',
  textInverse: '#FFFFFF',

  primary: '#1F7A5A',
  primaryPressed: '#17634A',
  primarySoft: '#E3F1EA',
  onPrimary: '#FFFFFF',

  /** Match classification accents — used sparingly (a small label, never full cards). */
  direct: '#1F7A5A',
  directSoft: '#E3F1EA',
  alternative: '#2F5FA8',
  alternativeSoft: '#E7EEF8',
  partial: '#8A5200',
  partialSoft: '#FBF0DD',
  exploratory: '#5F5B55',
  exploratorySoft: '#F0EDE8',

  success: '#18794A',
  successSoft: '#E2F3E9',
  danger: '#C62828',
  dangerSoft: '#FCE8E8',
  warning: '#8A5200',
  warningSoft: '#FFF6E5',

  ink: '#111111',
  overlay: 'rgba(17,17,17,0.40)',
} as const;

export type ColorToken = keyof typeof colors;

/** Paired foreground/background tints for semantic chips and badges (contrast-checked ≥ 4.5:1). */
export const tones = {
  neutral: { fg: colors.textSecondary, bg: colors.surfaceMuted },
  primary: { fg: colors.primary, bg: colors.primarySoft },
  direct: { fg: colors.direct, bg: colors.directSoft },
  alternative: { fg: colors.alternative, bg: colors.alternativeSoft },
  partial: { fg: colors.partial, bg: colors.partialSoft },
  exploratory: { fg: colors.exploratory, bg: colors.exploratorySoft },
  success: { fg: colors.success, bg: colors.successSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
} as const;

export type Tone = keyof typeof tones;

export const spacing = {
  none: 0,
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const layout = {
  screenGutter: spacing.lg,
  cardPadding: spacing.md,
  minTouch: 44,
  tabBarHeight: 64,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

type TypeStyle = Pick<TextStyle, 'fontFamily' | 'fontSize' | 'lineHeight' | 'letterSpacing' | 'textTransform'>;

export const typography = {
  display: { fontFamily: fontFamily.bold, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  title1: { fontFamily: fontFamily.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  title2: { fontFamily: fontFamily.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  title3: { fontFamily: fontFamily.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.1 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 22 },
  callout: { fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 20 },
  calloutStrong: { fontFamily: fontFamily.semibold, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: fontFamily.medium, fontSize: 13, lineHeight: 18 },
  eyebrow: {
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  statNumber: { fontFamily: fontFamily.bold, fontSize: 40, lineHeight: 44, letterSpacing: -1 },
  button: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 20 },
  buttonSmall: { fontFamily: fontFamily.semibold, fontSize: 14, lineHeight: 18 },
} as const satisfies Record<string, TypeStyle>;

export type TypographyVariant = keyof typeof typography;

function shadow(opacity: number, y: number, blur: number, elevation: number): ViewStyle {
  return Platform.select<ViewStyle>({
    ios: { shadowColor: '#000', shadowOpacity: opacity, shadowOffset: { width: 0, height: y }, shadowRadius: blur / 2 },
    default: { elevation },
  });
}

export const elevation = {
  none: {} as ViewStyle,
  card: shadow(0.06, 2, 8, 1),
  raised: shadow(0.1, 6, 16, 4),
  sheet: shadow(0.14, -4, 24, 12),
} as const;

export const motion = {
  fast: 150,
  base: 220,
  pressedOpacity: 0.7,
  pressedScale: 0.98,
} as const;

/** Prevents extreme Dynamic Type sizes from breaking layouts while still honoring accessibility settings. */
export const maxFontScale = 1.4;
