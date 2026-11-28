// Direction artistique : maquette design/maquette (fond violet dégradé, Outfit + Bagel Fat One).
export const COLORS = {
  background: '#5A23C8',
  surface: '#2A0E5C',
  text: '#FFFFFF',
  textMuted: 'rgba(255,255,255,0.75)',
  accent: '#FFD23F',
  ink: '#1C0B45',
  like: '#2BE38B',
  dislike: '#FF3D6E',
  superlike: '#FFD23F',
  border: 'rgba(255,255,255,0.18)',
  glass: 'rgba(255,255,255,0.12)',
  glassBorder: 'rgba(255,255,255,0.22)',
  purple: '#833AB4',
  magenta: '#C13584',
  pink: '#E1306C',
  danger: '#FFB3C8',
  tabBar: '#3D158F',
} as const;

export const GRADIENTS = {
  screen:
    'radial-gradient(75% 40% at 100% 0%, rgba(255,92,150,0.85) 0%, rgba(255,92,150,0) 70%), ' +
    'radial-gradient(85% 45% at 0% 100%, rgba(225,48,170,0.75) 0%, rgba(225,48,170,0) 70%), ' +
    'linear-gradient(165deg, #7B3FF2 0%, #5A23C8 50%, #3D158F 100%)',
  button: 'linear-gradient(90deg, #833AB4 0%, #C13584 55%, #E1306C 100%)',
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
