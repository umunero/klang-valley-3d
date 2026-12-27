// The ceiling of the raised hall of AG13: the beams of the Ampang look, but they stop at the door of the way on foot.
//
// The beams of the look run along the walls and across, 0.4 m deep. The board on the frame of a door hangs between the door (2.55 m) and the
// ceiling, so it reaches into the zone of the beams (2.93 m up): a beam along the wall hides its upper half, and the beam across at 18 m ends
// right in it. The shared `beams` do not know the doors of a way on foot (`plan.doors`), so this wrapper cuts the beams at the door.
// The sheet of the ceiling stays whole. Written down in docs/handover/maluri.md, "Needed from the shared code".

// ceiling: the `inside.ceiling` of a look (a function of the tools and the facts of the room). Returns one that leaves the beams out over
// the doors of the way on foot in the walls of the hall.
export const aboveDoors = (ceiling) => typeof ceiling !== 'function' ? ceiling : function* (t, facts) {
  const doors = t.s?.passage?.plan?.doors ?? [], { z0, z1, clear } = facts, across = z1 - z0;
  if (!doors.length) return yield* ceiling(t, facts);
  // Which windows of `clear` are for beams: the thin ones along a wall (side -1 at z0, 1 at z1), and the ones across the whole hall.
  const along = (a, c) => (c - a > 0.3 ? 0 : a < z0 + 0.3 ? -1 : c > z1 - 0.3 ? 1 : 0);
  const cut = (free, [p, q]) => free.flatMap(([x, y]) => [[x, Math.min(y, p)], [Math.max(x, q), y]]).filter(([x, y]) => y - x > 0.02);
  yield* ceiling(t, {
    ...facts,
    clear: (a, c) => {
      const free = clear(a, c), side = along(a, c), whole = c - a > across - 0.5;
      if (!side && !whole) return free;
      return doors.filter(([k]) => whole || k === side).reduce((out, [, u0, u1]) => cut(out, [u0, u1]), free);
    },
  });
};
