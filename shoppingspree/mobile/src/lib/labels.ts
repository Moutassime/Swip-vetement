/** French labels and swatches for catalogue values (keys: lowercase colour names). */
export const SWATCHES: Record<string, string> = {
  beige: '#D6C6A9', black: '#292824', blue: '#547493', brown: '#785A42',
  copper: '#A46549', gold: '#B89B58', green: '#748365', grey: '#92918B',
  lavender: '#A795C1', maroon: '#77404C', mustard: '#B49A45', 'navy blue': '#33475E',
  olive: '#79805A', orange: '#C47742', pink: '#D7A3A6', purple: '#80648A',
  red: '#A74F57', silver: '#A5A7A4', white: '#FDFBF5', yellow: '#C1A748',
};
export const COLOR_NAMES: Record<string, string> = {
  beige: 'Beige', black: 'Noir', blue: 'Bleu', brown: 'Marron', copper: 'Cuivre', gold: 'Or',
  green: 'Vert', grey: 'Gris', lavender: 'Lavande', maroon: 'Bordeaux', mustard: 'Moutarde',
  'navy blue': 'Bleu marine', olive: 'Kaki', orange: 'Orange', pink: 'Rose', purple: 'Violet',
  red: 'Rouge', silver: 'Argent', white: 'Blanc', yellow: 'Jaune',
};
export const CATEGORY_NAMES: Record<string, string> = {
  Topwear: 'Hauts', Bottomwear: 'Bas', Dress: 'Robes', Shoes: 'Chaussures',
  Sandal: 'Sandales', Bags: 'Sacs', Watches: 'Montres', Eyewear: 'Lunettes', Headwear: 'Casquettes',
};
/** Catalogue style tags (style:Casual…) shown to the user. */
export const STYLE_NAMES: Record<string, string> = {
  Casual: 'Casual', Formal: 'Chic', Sports: 'Sport', Party: 'Soirée', Travel: 'Voyage',
};
/** Colours offered when tagging a wardrobe piece, as catalogue names (most common first). */
export const WARDROBE_COLORS = [
  'Black', 'White', 'Grey', 'Beige', 'Navy Blue', 'Blue', 'Brown', 'Red', 'Pink', 'Green',
  'Olive', 'Purple', 'Yellow', 'Maroon',
];

export const colorName = (color: string) => COLOR_NAMES[color.toLowerCase()] ?? color;
export const swatch = (color: string) => SWATCHES[color.toLowerCase()] ?? '#999999';
