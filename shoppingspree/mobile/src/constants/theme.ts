// Direction artistique : fond violet d'une seule teinte (réf. Calm), boutons en aplat (réf. Vivid),
// actions de swipe aux couleurs bien distinctes (réf. Tinder). Outfit + Bagel Fat One.
export const COLORS = {
  background: '#6A0FAA',
  surface: '#3B0A6E',
  text: '#FFFFFF',
  textMuted: 'rgba(255,255,255,0.75)',
  accent: '#FFD23F',
  ink: '#1C0B45',
  like: '#2BE38B',
  dislike: '#FF3D6E',
  superlike: '#3CA4FF',
  border: 'rgba(255,255,255,0.18)',
  glass: 'rgba(255,255,255,0.12)',
  glassBorder: 'rgba(255,255,255,0.22)',
  purple: '#833AB4',
  magenta: '#C13584',
  pink: '#E1306C',
  danger: '#FFB3C8',
  tabBar: '#4A0880',
  button: '#FFFFFF',
  onButton: '#5B21B6',
} as const;

export const GRADIENTS = {
  // One hue, top to bottom: bright at both ends, deep in the middle.
  screen: 'linear-gradient(180deg, #A035E6 0%, #7A12B8 28%, #5A0A99 55%, #7A12B8 80%, #A83AE0 100%)',
  icon: 'linear-gradient(135deg, #833AB4, #E1306C)',
  bar: 'linear-gradient(90deg, #833AB4, #E1306C, #FFD23F)',
  // ponytail: maquette uses conic-gradient (unsupported in RN); linear approximation, use an SVG ring if it shows.
  ring: 'linear-gradient(135deg, #FFD23F, #E1306C, #833AB4)',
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

/** Main call to action: flat white on the violet background, never a gradient. */
export const BUTTON = { backgroundColor: COLORS.button, borderRadius: RADIUS.button } as const;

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

/** Bagel Fat One yellow page title. */
export const PAGE_TITLE = { fontFamily: FONTS.display, fontSize: 30, color: COLORS.accent } as const;
