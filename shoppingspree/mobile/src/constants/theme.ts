// Violet Instagram / Y2K theme, see shoppingspree/maquette.
export const COLORS = {
  background: '#5A23C8',
  surface: 'rgba(255,255,255,0.12)',
  text: '#FFFFFF',
  textMuted: 'rgba(255,255,255,0.75)',
  accent: '#E1306C',
  like: '#2BE38B',
  dislike: '#FF3D6E',
  superlike: '#FFD23F',
  border: 'rgba(255,255,255,0.22)',
  yellow: '#FFD23F',
} as const;

export const GRADIENTS = {
  screen:
    'radial-gradient(75% 40% at 100% 0%, rgba(255,92,150,0.85) 0%, rgba(255,92,150,0) 70%), radial-gradient(85% 45% at 0% 100%, rgba(225,48,170,0.75) 0%, rgba(225,48,170,0) 70%), linear-gradient(165deg, #7B3FF2 0%, #5A23C8 50%, #3D158F 100%)',
  instagram: 'linear-gradient(135deg, #833AB4 0%, #C13584 55%, #E1306C 100%)',
} as const;

export const HEADER_OPTIONS = {
  headerStyle: { backgroundColor: COLORS.background },
  headerTintColor: COLORS.text,
  headerShadowVisible: false,
  contentStyle: { backgroundColor: COLORS.background },
} as const;

export const FONTS ={ title: 'BagelFatOne_400Regular' } as const;

export const RADIUS = { card: 28, pill: 999, tile: 18 } as const;

export const SHADOW = {
  card: '0 12px 32px rgba(17,17,17,0.3)',
  button: '0 6px 16px rgba(17,17,17,0.2)',
} as const;
