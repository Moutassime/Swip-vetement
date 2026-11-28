// Direction artistique « nuit » : fond presque noir teinté violet, halo violet en haut,
// boutons en dégradé violet → rose, accents jaune et rose (maquette v2). Outfit.
export const COLORS = {
  background: '#0E0716',
  surface: '#1C1029',
  text: '#FFFFFF',
  textMuted: 'rgba(255,255,255,0.6)',
  accent: '#FDE047',
  ink: '#140A1F',
  like: '#34E3B0',
  dislike: '#F43F5E',
  superlike: '#3CA4FF',
  border: 'rgba(255,255,255,0.12)',
  glass: 'rgba(255,255,255,0.07)',
  glassBorder: 'rgba(255,255,255,0.14)',
  purple: '#8B5CF6',
  magenta: '#D946EF',
  pink: '#EC4899',
  danger: '#FFB3C8',
  tabBar: '#140A1F',
  button: '#8B5CF6',
  onButton: '#FFFFFF',
} as const;

export const GRADIENTS = {
  // Violet glow at the top fading into near-black.
  screen: 'linear-gradient(180deg, #2B1048 0%, #170A26 30%, #0E0716 60%, #0E0716 100%)',
  icon: 'linear-gradient(135deg, #8B5CF6, #EC4899)',
  button: 'linear-gradient(90deg, #8B5CF6, #EC4899)',
  bar: 'linear-gradient(90deg, #8B5CF6, #EC4899, #FDE047)',
  // ponytail: maquette uses conic-gradient (unsupported in RN); linear approximation, use an SVG ring if it shows.
  ring: 'linear-gradient(135deg, #FDE047, #EC4899, #8B5CF6)',
} as const;

export const FONTS = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semibold: 'Outfit_600SemiBold',
  bold: 'Outfit_700Bold',
  extrabold: 'Outfit_800ExtraBold',
  black: 'Outfit_900Black',
  display: 'BagelFatOne_400Regular',
} as const;

export const RADIUS = { card: 28, button: 16, pill: 999, tile: 22 } as const;

/** Full-screen background shared by every screen. */
export const SCREEN = { flex: 1, backgroundColor: COLORS.background, experimental_backgroundImage: GRADIENTS.screen } as const;

/** Main call to action: violet → pink gradient pill, white text. */
export const BUTTON = {
  backgroundColor: COLORS.button,
  borderRadius: RADIUS.pill,
  experimental_backgroundImage: GRADIENTS.button,
} as const;

/** Square glass button (menu / back) from the maquette. */
export const GLASS_BUTTON = {
  width: 48,
  height: 48,
  borderRadius: RADIUS.button,
  borderWidth: 1,
  borderColor: COLORS.glassBorder,
  backgroundColor: COLORS.glass,
  alignItems: 'center',
  justifyContent: 'center',
} as const;

/** Bold white page title. */
export const PAGE_TITLE = { fontFamily: FONTS.extrabold, fontSize: 28, color: COLORS.text, letterSpacing: -0.5 } as const;
