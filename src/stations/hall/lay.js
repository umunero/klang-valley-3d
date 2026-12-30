// How a flight of an escalator or of stairs lies, in numbers only. The page knows the ways of Bukit Bintang from the start, also those who never go there:
// so what draws the steps (flights.js) is not needed for it. On a flight s is so many metres from its foot, q so many to the right of whoever goes up.

const BEND = 0.7; // before and after both ends of the slope of an escalator it bends so far

// Where a flight lies: at(s) is the height people walk at, place(s, q) where that is. bends: where its slope changes.
// Stairs have `steps`, in so many `flights` with landings between them that are `rest` long, or a list says how many steps each flight has.
export function lay({ foot, top, y0, y1, steps, flights = 1, rest = 0, comb = 1.9 }) {
  const long = Math.hypot(top[0] - foot[0], top[1] - foot[1]), dir = [(top[0] - foot[0]) / long, (top[1] - foot[1]) / long];
  const place = (s, q = 0) => [foot[0] + dir[0] * s - dir[1] * q, foot[1] + dir[1] * s + dir[0] * q];
  const ramps = [];
  let deep = 0;
  if (steps) {
    // One walks along the middle of the steps: half a step before the first one it begins to rise.
    const list = Array.isArray(flights) ? flights : Array.from({ length: flights }, (_, i) => Math.round(((i + 1) * steps) / flights) - Math.round((i * steps) / flights));
    deep = (long - (list.length - 1) * rest) / (steps - list.length);
    let s = 0, done = 0;
    for (const n of list) {
      const end = s + (n - 1) * deep, y = (k) => y0 + ((y1 - y0) * k) / steps;
      ramps.push({ a: s - deep / 2, b: end + deep / 2, y0: y(done), y1: y(done + n), first: s, n });
      done += n;
      s = end + rest;
    }
  } else ramps.push({ a: 0, b: long, y0, y1 });
  const soft = steps ? 0 : BEND;
  const at = (s) => {
    let y = y0;
    for (const r of ramps) {
      if (s <= r.a - soft) return y;
      const k = (r.y1 - r.y0) / (r.b - r.a);
      if (s < r.a + soft) return r.y0 + (k * (s - r.a + soft) ** 2) / (4 * soft);
      if (s <= r.b - soft) return r.y0 + k * (s - r.a);
      if (s < r.b + soft) return r.y1 - (k * (r.b + soft - s) ** 2) / (4 * soft);
      y = r.y1;
    }
    return y;
  };
  const bends = ramps.flatMap(({ a, b }) => (soft ? [a, b].flatMap((s) => [-1, -0.4, 0.2, 1].map((k) => s + k * soft)) : [a, b]));
  return { long, dir, place, at, bends, ramps, deep, y0, y1, flat: steps ? 0 : comb };
}
