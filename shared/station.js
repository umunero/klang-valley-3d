// The shape of a station. The data script uses it to keep the space clear, the game to build it.
// Station coordinates: u along the platforms (first direction of travel), v to the right of it,
// y in metres above the rails.

export const FLOOR = 1.05; // platform floor, level with the train floor
export const SIDE = 4.8; // width of a platform beside the track
export const STAIR = 2.6; // width of the stairs between ticket hall and platform
export const STEPS = -0.5; // from their middle to where one walks: the other half is an escalator
export const LANE = 0.55; // below ground two escalators stand side by side: from their middle to where one walks up, and as far to the other side down
export const RUN = 1.6; // length of a stair per metre climbed
export const EXIT = 3.2; // width of a walkway to the street
export const CUT = 5.2; // half-sunken stations: how far the rails lie below the street

const LANE_STEP = 6;

export function stationLayout(st) {
  const long = st.platform / 2 + 3; // platforms reach a little past the train
  const edge = st.width / 2 + 0.1; // middle of the track to the platform edge
  const flip = st.gap < 0;
  const lanes = st.lanes;
  const left = lanes[flip ? lanes.length - 1 : 0];
  const right = lanes[flip ? 0 : lanes.length - 1];
  const mid = (left.length - 1) / 2;
  const at = (lane, u) => {
    const f = Math.max(0, Math.min(lane.length - 1.001, u / LANE_STEP + mid));
    const i = Math.floor(f);
    return lane[i] + (lane[i + 1] - lane[i]) * (f - i);
  };
  const inside = (lane) => lane.filter((_, i) => Math.abs((i - mid) * LANE_STEP) <= long + LANE_STEP);
  const min = Math.min(...inside(left)), max = Math.max(...inside(right));

  const raised = st.kind === 'high';
  const hall = raised ? { u: 21, y: -5.4 } : { u: 5, y: st.sunken ? CUT + 0.25 : 6.9 };
  const from = raised ? 4 : hall.u;
  const run = Math.abs(FLOOR - hall.y) * RUN;

  // Each platform is the area between two lines, given as functions of u.
  const platforms = [];
  let v0, v1;
  if (st.island) {
    platforms.push({ a: (u) => at(left, u) + edge, b: (u) => at(right, u) - edge, edges: flip ? [1, 0] : [0, 1] });
    v0 = min - edge - 1.2;
    v1 = max + edge + 1.2;
  } else {
    v0 = min - edge - SIDE;
    platforms.push({ a: () => v0, b: (u) => at(left, u) - edge, edges: [-1, flip ? 1 : 0] });
    if (st.single) v1 = max + edge + 1.6;
    else {
      v1 = max + edge + SIDE;
      const far = v1;
      platforms.push({ a: (u) => at(right, u) + edge, b: () => far, edges: [flip ? 0 : 1, -1] });
    }
  }

  // Stairs: from the ticket hall (u0) to the platform (u1), one pair per platform.
  const centre = (at(left, 0) + at(right, 0)) / 2;
  const stairs = platforms.flatMap((p, i) => {
    const v = st.island ? centre : i === 0 ? v0 + STAIR / 2 : v1 - STAIR / 2;
    return [1, -1].map((s) => ({ platform: i, v, u0: s * from, u1: s * (from + run) }));
  });
  return { long, edge, at, left, right, platforms, stairs, hall, v0, v1, doors: raised ? [0, -17.5, 17.5] : [0] };
}

// Turns station coordinates into world x and z.
export const toWorld = (st, u, v) => [st.x + st.tx * u - st.tz * v, st.z + st.tz * u + st.tx * v];

// The walkway from the ticket hall to the street, as station coordinates. An exit is
// { u, side, out, dir }: it leaves the hall at u, goes out metres sideways, then the stairs
// go down along the platforms (dir 1 or -1) or straight on (dir 0).
export function exitShape(layout, exit, drop) {
  const start = exit.side > 0 ? layout.v1 : layout.v0;
  const end = start + exit.side * (exit.out + EXIT / 2);
  const run = drop * RUN;
  const top = exit.dir ? [exit.u + (exit.dir * EXIT) / 2, end] : [exit.u, end + (exit.side * EXIT) / 2];
  const step = exit.dir ? [exit.dir, 0] : [0, exit.side];
  const foot = [top[0] + step[0] * run, top[1] + step[1] * run];
  return { start: [exit.u, start], corner: [exit.u, end], top, foot, step, run };
}
