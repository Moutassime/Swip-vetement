/** Drag feedback math, shared by the UI thread (worklets) and the release logic. */

export const ZONE = { none: 0, like: 1, nope: 2, super: 3 } as const;

const clamp01 = (v: number) => {
  'worklet';
  return Math.min(1, Math.max(0, v));
};

/** Progress (0..1) toward each action. Vertical drag wins over horizontal, as on release. */
export function swipeProgress(tx: number, ty: number, threshold: number) {
  'worklet';
  const vertical = -ty > Math.abs(tx);
  return {
    like: vertical ? 0 : clamp01(tx / threshold),
    nope: vertical ? 0 : clamp01(-tx / threshold),
    super: vertical ? clamp01(-ty / threshold) : 0,
  };
}

/** The action that would fire if the finger lifted now (ignoring fling velocity). */
export function swipeZone(tx: number, ty: number, threshold: number): number {
  'worklet';
  const p = swipeProgress(tx, ty, threshold);
  if (p.super >= 1) return ZONE.super;
  if (p.like >= 1) return ZONE.like;
  if (p.nope >= 1) return ZONE.nope;
  return ZONE.none;
}
