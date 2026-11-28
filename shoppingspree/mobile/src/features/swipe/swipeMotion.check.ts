// @ts-nocheck -- plain Node script, outside the app bundle
// Run: node src/features/swipe/swipeMotion.check.ts
import assert from 'node:assert/strict';

import { swipeProgress, swipeZone, ZONE } from './swipeMotion.ts';

const T = 100;
assert.deepEqual(swipeProgress(0, 0, T), { like: 0, nope: 0, super: 0 });
assert.deepEqual(swipeProgress(50, 0, T), { like: 0.5, nope: 0, super: 0 });
assert.deepEqual(swipeProgress(-250, 10, T), { like: 0, nope: 1, super: 0 });
// Up and slightly right: vertical wins, no like badge.
assert.deepEqual(swipeProgress(30, -80, T), { like: 0, nope: 0, super: 0.8 });
// Down drag never shows superlike.
assert.equal(swipeProgress(0, 200, T).super, 0);

assert.equal(swipeZone(99, 0, T), ZONE.none);
assert.equal(swipeZone(100, 0, T), ZONE.like);
assert.equal(swipeZone(-140, 20, T), ZONE.nope);
assert.equal(swipeZone(40, -120, T), ZONE.super);
console.log('swipeMotion ok');
