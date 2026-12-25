// LaLaport Bukit Bintang City Centre: the mall that the link bridge of Hang Tuah leads into. See docs/places/hangtuah.md.
// PLACEHOLDER: a stack of boxes, so that the station file builds. The helper that builds the real one replaces this file.

import { KIND } from '../../world/build.js';

// The names on boards, and the pictures on fronts (a second sheet). Begin every name with `lala`.
export const BOARDS = {};
export const PICTURES = {};

// Seen from far away: the mall and its fronts.
export function* lalaport(t) {
  const { b } = t;
  b.use(0xd9dbd8, KIND.concrete, { night: 0.3 });
  for (let i = 0; i < (t.plain ? 6 : 16); i++) {
    const y = t.ground(-470, 1900) + i * 1.5;
    b.box(-530, -330, y, y + 1.5, 1830, 1990, 'xXyYzZ');
    if (i % 4 === 3) yield;
  }
}

// Only close by: what stands on its pavement.
export function* lalaportNear() {}
