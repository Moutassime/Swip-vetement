export function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(price);
}

/** 'brand:Nike' -> 'Nike' */
export function tagLabel(tag: string): string {
  return tag.slice(tag.indexOf(':') + 1);
}
