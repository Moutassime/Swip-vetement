// Direction « Plein écran » : le vêtement occupe l'écran, l'interface est noire et blanche,
// la couleur vient des photos. Seuls les retours de swipe sont colorés. Schibsted Grotesk.
export const COLORS = {
  background: '#0B0B0B',
  surface: '#1A1A1A',
  text: '#FFFFFF',
  textMuted: '#B9B9B9',
  /** Emphasis on the dark ground: white, with `ink` on top of it. */
  accent: '#FFFFFF',
  ink: '#0B0B0B',
  like: '#2BE38B',
  dislike: '#FF4458',
  superlike: '#3CA4FF',
  border: 'rgba(255,255,255,0.16)',
  glass: '#1F1F1F',
  glassBorder: 'rgba(255,255,255,0.16)',
  danger: '#FF8A96',
  tabBar: '#0B0B0B',
  button: '#FFFFFF',
  onButton: '#0B0B0B',
  /** White sheet rising over the photo (product page). */
  sheet: '#FFFFFF',
  onSheet: '#0B0B0B',
  onSheetMuted: '#555555',
  sheetChip: '#EFEFEF',
} as const;

/** Dark veil under text laid on a photo: the only gradient in the app, kept for legibility. */
export const SCRIM = 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.6) 45%, rgba(0,0,0,0.92) 100%)';

export const FONTS = {
  regular: 'SchibstedGrotesk_400Regular',
  medium: 'SchibstedGrotesk_500Medium',
  semibold: 'SchibstedGrotesk_600SemiBold',
  bold: 'SchibstedGrotesk_700Bold',
  extrabold: 'SchibstedGrotesk_800ExtraBold',
  black: 'SchibstedGrotesk_900Black',
  display: 'SchibstedGrotesk_800ExtraBold',
} as const;

export const RADIUS = { card: 28, button: 28, pill: 999, tile: 0 } as const;

/** Full-screen background shared by every screen. */
export const SCREEN = { flex: 1, backgroundColor: COLORS.background } as const;

/** Main call to action: flat white pill on the black ground. */
export const BUTTON = { backgroundColor: COLORS.button, borderRadius: RADIUS.button } as const;

/** Round black action button laid over a photo (rail, back). */
export const RAIL_BUTTON = {
  width: 48,
  height: 48,
  borderRadius: 24,
  backgroundColor: COLORS.background,
  alignItems: 'center',
  justifyContent: 'center',
} as const;

export const PAGE_TITLE = { fontFamily: FONTS.display, fontSize: 30, letterSpacing: -0.8, color: COLORS.text } as const;
