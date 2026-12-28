// The hall between the street and the platforms of a station below ground: people come up into it, see which way each
// exit is, walk there and go up. A file of a station describes it as `hall`, see README.md. Its first half builds it, its
// second half looks after the player in it. All places are in station coordinates, as [along the platform, across it].

import { FLOOR, OUT, toWorld } from '../../shared/station.js';
import { KIND } from '../world/build.js';
import { UP, flat } from '../world/fronts.js';
import { areas, besideOf, boxOf, within } from './hall/lines.js';
import { LAMP, YELLOW, board, gates, sized, standing } from './parts.js';

const HALF = OUT.half; // half the width of the stairs and of the wells
const SLOPE = 1.6; // metres forward for every metre up
const LIT = 0.84;
const AT_GATES = 1.8, AT_SHOP = 1; // so close to the gates or a machine the lesson shows what to do there
const TURN = 1.8; // metres up or down the stairs at which the game goes on to the next place

const CEILING = 3.88; // of the platform below, above its floor
const RISE = OUT.rise, RUN = RISE * SLOPE;
// How deep the stairs to the platforms go: not through the ceiling of the highest one, or they would hang in front of its boards.
const depth = ({ st }, { y }) => Math.min(RISE, y - FLOOR - CEILING - (st?.stacked ? Math.max(...st.ys) - st.y : 0));
// From this height above the rails the player is in the hall, on its stairs down or above them. A low hall (one island platform, floor at
// 6.9) must leave the climb of the platform escalators out: they bring the player up from 1.05 (the platform) to TURN above it, and there
// the game puts the player at the stairs down. Only from a little higher is the player on the stairs of the hall.
const zone = (plan) => Math.max(plan.y - RISE - 0.4, 1.05 + TURN + 0.35);
const inside = (r, u, v) => u > r[0] && u < r[1] && v > r[2] && v < r[3];
// Where stairs start, the way they lead, and the rectangle they take up.
const rect = ({ at: [u, v], dir: [du, dv], long = RUN, half = HALF }) => {
  const e = [u + du * long, v + dv * long], a = Math.abs(dv) * half, c = Math.abs(du) * half;
  return [Math.min(u, e[0]) - a, Math.max(u, e[0]) + a, Math.min(v, e[1]) - c, Math.max(v, e[1]) + c];
};

// ---------- what is built ----------

// t: as in the room of a platform, with `escalator` and its `side`, `floor` and `wall`.
export function* build(t, plan) {
  const { b, plain } = t, { y: F, high, rooms, wells, exits, look, own: mine = [] } = plan, R = F + high, night = 0.7;
  const deep = depth(t, plan), down = deep * SLOPE;
  const ups = [...exits, ...(plan.links ?? [])].map(rect), downs = wells.map((w) => rect({ long: down, ...w }));
  // What people bump into is looked up in a circle round the station (`s.r`, with the stairs in it). A long tunnel can reach out
  // of that circle, and then people stop at its end: so the rooms raise it. (Needed from the shared code: the same where `s.r` is made.)
  if (t.s && t.st) {
    for (const [u0, u1, v0, v1] of rooms) {
      for (const [u, v] of [[u0, v0], [u0, v1], [u1, v0], [u1, v1]]) {
        const [x, z] = toWorld(t.st, u, v);
        t.s.r = Math.max(t.s.r, Math.hypot(x - t.s.x, z - t.s.z));
      }
    }
  }
  // The rooms are cut into cells along all their edges. A wall stands where a cell ends and nothing follows.
  const edges = (k) => [...new Set([...rooms, ...ups, ...downs].flatMap((r) => [r[k], r[k + 1]]))].sort((p, q) => p - q);
  const us = edges(0), vs = edges(2), room = (u, v) => rooms.some((r) => inside(r, u, v)), open = (u, v) => room(u, v) || ups.some((r) => inside(r, u, v));
  // A room may have colours of its own as a fifth item, { floor, wall, ceiling, ceilingKind }; the first one that has some wins.
  const looks = rooms.filter((r) => r[4]);
  for (let i = 1; i < us.length; i++) {
    yield;
    for (let k = 1; k < vs.length; k++) {
      const [u0, u1, v0, v1] = [us[i - 1], us[i], vs[k - 1], vs[k]], u = (u0 + u1) / 2, v = (v0 + v1) / 2;
      if (!room(u, v)) continue;
      const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], own = looks.find((q) => inside(q, u, v))?.[4], here = own ? { ...look, ...own } : look;
      b.use(here.ceiling, here.ceilingKind ?? KIND.louver, { lit: 0.5 });
      flat(b, c.map(([p, q]) => [p, R, q]), [0, -1, 0]);
      if (!downs.some((r) => inside(r, u, v))) {
        b.use(here.floor, KIND.tile, { lit: LIT });
        flat(b, c.map(([p, q]) => [p, F, q]), UP, here.across ? c.map(([p, q]) => [q, p]) : null);
        t.floor(c.map(([p, q]) => [p, F, q]));
      }
      for (const [p, q, du, dv] of [[c[0], c[1], 0, -1], [c[2], c[3], 0, 1], [c[1], c[2], 1, 0], [c[3], c[0], -1, 0]]) {
        const [mu, mv] = [(p[0] + q[0]) / 2 + du * 0.01, (p[1] + q[1]) / 2 + dv * 0.01];
        if (open(mu, mv)) continue;
        b.use(here.wall, KIND.panel, { lit: LIT });
        flat(b, [[p[0], F, p[1]], [q[0], F, q[1]], [q[0], R, q[1]], [p[0], R, p[1]]], [-du, 0, -dv], here.panels ? sized(here.panels, du ? [p[1], q[1]] : [p[0], q[0]], high) : null);
        b.use(0x17171a, KIND.paint, { lit: LIT });
        // The black foot, 2 cm before the wall. Where the room goes round a corner it is so much longer: there it meets that of the next wall.
        const eu = Math.sign(q[0] - p[0]), ev = Math.sign(q[1] - p[1]), round = ([x, z], k) => (open(x + (k * eu + du) * 0.01, z + (k * ev + dv) * 0.01) ? 0.02 * k : 0), [m, n] = [round(p, -1), round(q, 1)];
        const s = ([x, z], h, k) => [x - du * 0.02 + eu * k, h, z - dv * 0.02 + ev * k];
        flat(b, [s(p, F, m), s(q, F, n), s(q, F + 0.18, n), s(p, F + 0.18, m)], [-du, 0, -dv]);
        t.wall(p[0], p[1], q[0], q[1], F - 0.5, R);
      }
    }
  }
  // Strips of light in the ceiling, along every room.
  b.use(LAMP, 0, { glow: 0.95 });
  if (!mine.includes('lamps')) for (const [u0, u1, v0, v1] of rooms) {
    const long = u1 - u0 > v1 - v0, wide = long ? v1 - v0 : u1 - u0, n = wide > 9 && !plain ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const m = (long ? v0 : u0) + (wide * (i + 0.5)) / n, [p, q] = long ? [u0, u1] : [v0, v1];
      for (let a = p + 0.6; a < q - 1; a += plain ? 8 : 5) {
        const e = Math.min(q - 0.6, a + (plain ? 6.8 : 3.8));
        if (long) b.box(a, e, R - 0.06, R - 0.01, m - 0.07, m + 0.07, 'yxXzZ');
        else b.box(m - 0.07, m + 0.07, R - 0.06, R - 0.01, a, e, 'yxXzZ');
      }
    }
  }
  // Up to the street, with daylight at the top.
  for (const { at, dir, board: name, open } of [...exits, ...(plan.links ?? [])]) {
    if (open) continue; // a way on foot begins there, see src/transit/walks/
    yield;
    stairs(t, at, dir, F, RISE, (o) => {
      const top = high - 0.3;
      for (const k of [-1, 1]) {
        b.use(look.wall, KIND.panel, { lit: LIT });
        flat(b, [[0, 0, k * HALF], [RUN, RISE, k * HALF], [RUN, RISE + top, k * HALF], [0, high, k * HALF]], [0, 0, -k]);
        o.wall(0, k * HALF, RUN, k * HALF, -0.5, RISE + 3);
      }
      b.use(look.ceiling, look.ceilingKind ?? KIND.louver, { lit: 0.5 });
      flat(b, [[0, high, -HALF], [0, high, HALF], [RUN, RISE + top, HALF], [RUN, RISE + top, -HALF]], [0, -1, 0]);
      b.use(0xdfeaf2, 0, { glow: 0.85 }).face([[RUN, RISE, HALF], [RUN, RISE, -HALF], [RUN, RISE + top, -HALF], [RUN, RISE + top, HALF]].reverse());
      o.wall(RUN, -HALF, RUN, HALF, 0, RISE + 3);
      if (!name) return; // the station hangs its own signs there
      b.use(0x1b1e22, 0, { night }).box(-0.42, -0.3, 2.55, 3.35, -2.05, 2.05);
      face(o, name, -0.43, 2.6, 4, 0.7, -1);
      quiet(b, -0.3, 2.59, 3.31, 2.01, night);
    });
  }
  // Down to the platforms: an opening in the floor with a glass railing.
  for (const { at, dir, board: name, open, long, half } of wells) {
    yield;
    if (open) {
      shaft(t, at, dir, F, long, half);
      continue;
    }
    stairs(t, at, dir, F, -deep, (o) => {
      const W = HALF;
      b.use(0x9a9fa3, KIND.panel, { lit: 0.5 });
      for (const k of [-1, 1]) {
        flat(b, [[0, 0, k * W], [down, 0, k * W], [down, -deep, k * W], [0, -deep, k * W]], [0, 0, -k]);
        o.wall(0, k * W, down, k * W, -deep, 0);
      }
      flat(b, [[down + 0.01, 0, -W], [down + 0.01, 0, W], [down + 0.01, -deep, W], [down + 0.01, -deep, -W]], [-1, 0, 0]); // behind the last step, not in one place with it
      o.wall(down, -W, down, W, -deep, 0); // who runs and jumps is here before the picture is dark
      for (const k of [-1, 1]) rail(o, 0, k * (W + 0.06), down + 0.06, k * (W + 0.06));
      rail(o, down + 0.06, -W - 0.06, down + 0.06, W + 0.06);
      b.use(0x1b1e22, 0, { night }).box(down, down + 0.1, 2.15, 2.95, -1.65, 1.65);
      for (const k of [-1.4, 1.4]) b.box(down + 0.03, down + 0.07, 0, high, k - 0.02, k + 0.02, 'xXzZ');
      face(o, name, down - 0.012, 2.2, 3.2, 0.7, -1);
      quiet(b, down + 0.1, 2.19, 2.91, 1.61, night);
    });
  }
  // Boards under the ceiling: what somebody reads who walks in the direction `dir`, and on
  // the rear for those who come the other way. With `low` it hangs on a wall, so high above the floor.
  for (const { at: [u, v], dir: [du, dv], board: name, w, h, rear, low } of plan.boards) {
    standing(t, u, F, v, Math.atan2(dv, du), (o) => {
      const y = low ?? high - 0.35 - h;
      b.use(0x1b1e22, 0, { night }).box(0, 0.05, y - 0.04, y + h + 0.04, -w / 2 - 0.04, w / 2 + 0.04);
      if (low === undefined) for (const k of [-1, 1]) b.box(0, 0.04, y + h, high, k * w * 0.4 - 0.02, k * w * 0.4 + 0.02, 'xXzZ');
      face(o, name, -0.012, y, w, h, -1);
      if (rear) { const rh = Math.min(0.9, h - 0.08); face(o, rear, 0.062, y + (h - rh) / 2, (rh * 2.9) / 0.9, rh, 1); } // inside the box, also on a low board
      else if (low === undefined) quiet(b, 0.05, y, y + h, w / 2, night);
    });
  }
  // The same on the floor: the letters, and an arrow in front of them.
  for (const { at: [u, v], dir: [du, dv], letters } of plan.marks) {
    standing(t, u, F, v, Math.atan2(dv, du), (o) => {
      const s = 0.95, y = 0.012;
      letters.forEach((name, i) => {
        const z = (i - (letters.length - 1) / 2) * (s + 0.12);
        board(o, name, [[-s / 2, y, z - s / 2], [-s / 2, y, z + s / 2], [s / 2, y, z + s / 2], [s / 2, y, z - s / 2]]);
      });
      b.use(YELLOW, KIND.paint, { lit: LIT });
      flat(b, [[0.7, y, -0.16], [0.7, y, 0.16], [1.7, y, 0.16], [1.7, y, -0.16]], UP);
      flat(b, [[1.7, y, -0.5], [1.7, y, 0.5], [2.4, y, 0]], UP);
    });
  }
  // Ticket gates: a row of posts across the hall or along it. People walk through between them.
  if (!mine.includes('gates')) for (const row of plan.gates) {
    yield;
    gates(t, F, row, LIT, plan.gateColor);
  }
  // Fences of glass, where two rooms touch and one does not walk from one to the other.
  if (!mine.includes('fences')) for (const line of plan.fences ?? []) {
    const [u0, u1, v0, v1] = boxOf(line);
    standing(t, 0, F, 0, 0, (o) => rail(o, u0, v0, u1, v1));
  }
  if (plan.more) yield* plan.more(t, { F, R, lit: LIT, plain });
}

// A board across x, readable for somebody who looks along x (to: -1) or against it (1).
const face = (o, name, x, y, w, h, to) => board(o, name, [[x, y, (to * w) / 2], [x, y, (-to * w) / 2], [x, y + h, (-to * w) / 2], [x, y + h, (to * w) / 2]]);

// The back of a sign that nobody has to read: a quiet grey plate instead of a black hole. x: where the box of the sign ends, half: half its width.
const quiet = (b, x, y0, y1, half, night) => b.use(0x9aa1a6, 0, { night }).box(x + 0.001, x + 0.006, y0, y1, -half, half, 'X');

function rail({ b, g, wall }, x0, z0, x1, z1) {
  g.use(0xa9c8d0, KIND.glass, { glow: 0.03, lit: LIT }).face([[x0, 0.06, z0], [x1, 0.06, z1], [x1, 1, z1], [x0, 1, z0]]);
  b.use(0x8d959a, KIND.steel, { lit: LIT }).beam([x0, 1.05, z0], [x1, 1.05, z1], 0.07, 0.055);
  wall(x0, z0, x1, z1, -0.2, 1.2);
}

// An escalator beside stairs, up or down from a place in the hall.
function stairs(t, [u, v], [du, dv], F, rise, more) {
  const run = Math.abs(rise) * SLOPE;
  standing(t, u, F, v, Math.atan2(dv, du), (o) => {
    t.escalator(o, 0, run, 0, rise, -HALF, -0.1);
    t.side(o, 0, run, 0, rise, -0.19); // nobody walks through it onto the steps
    t.b.use(0xa8a297, KIND.stone, { lit: LIT }).steps(0, run, 0, rise, -0.1, HALF);
    t.floor([[0, 0, -HALF], [0, 0, HALF], [run, rise, HALF], [run, rise, -HALF]].map(([a, y, r]) => { const [p, q] = o.at(a, r); return [p, F + y, q]; }));
    more(o);
  });
}

// Where the escalators of the platform come up through the floor by themselves: white walls down to its ceiling, and a glass railing.
function shaft(t, [u, v], [du, dv], F, long, half) {
  const low = FLOOR + CEILING - F, w = half + 0.06;
  standing(t, u, F, v, Math.atan2(dv, du), (o) => {
    t.b.use(0xeceae4, KIND.panel, { lit: LIT });
    for (const k of [-1, 1]) {
      flat(t.b, [[0, 0, k * half], [long, 0, k * half], [long, low, k * half], [0, low, k * half]], [0, 0, -k]);
      rail(o, 0, k * w, long + 0.06, k * w);
    }
    flat(t.b, [[long, 0, -half], [long, 0, half], [long, low, half], [long, low, -half]], [-1, 0, 0]);
    rail(o, long + 0.06, -w, long + 0.06, w);
  });
}

// ---------- the player in it ----------

export class Hall {
  constructor(travel) {
    this.travel = travel;
    this.game = travel.game;
    this.view = { roof: 0, max: 4.2, sides: null };
    this.look = 0; // time of the last look for the way
    this.point = this.goal = null;
    this.sold = null; // the station at whose machine they were, so long as they are still before its gates
    this.near = null; // what they stand at, see pass()
  }

  // On which side of the ticket gates somebody in the hall is, as Passage.gates() says it for a way on foot. Null where no hall is around
  // them. The wells lie behind all rows of gates.
  side() {
    const { travel, game } = this, s = travel.room, plan = this.of(s);
    if (!plan || s.passage || game.player.y - s.st.y < zone(plan)) return null;
    return this.behind(s, plan) ? 'behind' : 'before';
  }

  behind({ st }, plan) {
    const { player } = this.game, dx = player.x - st.x, dz = player.z - st.z, u = dx * st.tx + dz * st.tz, v = dz * st.tx - dx * st.tz;
    return this.free(plan, u, v, plan.wells[0].at);
  }

  // Can one walk from u, v to a place without passing ticket gates? In most halls each row reaches from wall to wall, and nobody walks past its
  // end. With fences the rooms know it: two of them can hang together past the end of a row.
  free(plan, u, v, at) {
    if (plan.fences) return this.area(plan, u, v) === this.area(plan, ...at);
    for (const g of plan.gates) if (besideOf(g, u, v) * besideOf(g, ...at) < 0) return false;
    return true;
  }

  // The part of such a hall in which a place lies.
  area(plan, u, v) {
    if (this.parted !== plan) [this.parted, this.areas] = [plan, areas(plan)];
    return this.areas[plan.rooms.findIndex((r) => inside(r, u, v))];
  }

  // At a machine and at the gates the lesson shows what one does there. In front of a machine: 'shop', close to the gates: 'in' or 'out'.
  pass() {
    const { travel, game } = this, { foot: { part, passage, gates } } = travel, here = part?.room !== undefined || !!(part && passage.plan.lesson);
    const s = here ? game.stations.list[passage.stations[0].id] : part ? null : travel.room, plan = this.told(s), side = part ? gates : this.side();
    let near = null, id = s?.id;
    if (plan && side) {
      const { x, y, z } = game.player, { st } = s, dx = x - st.x, dz = z - st.z, u = dx * st.tx + dz * st.tz, v = dz * st.tx - dx * st.tz;
      if (Math.abs(y - st.y - plan.y) < 0.5) {
        for (const g of plan.gates) if (Math.abs(besideOf(g, u, v)) < AT_GATES && within(g, u, v)) near = side === 'behind' ? 'out' : 'in';
        if (side === 'before') for (const { at } of plan.shops ?? []) if (Math.hypot(u - at[0], v - at[1]) < AT_SHOP) near = 'shop';
      }
    } else if (part?.row !== undefined) {
      // The gates in the way between two stations belong to the one it leads to.
      const { x, z } = game.player, st = passage.frames[part.f];
      if (Math.abs((x - st.x) * st.tx + (z - st.z) * st.tz - part.row) < AT_GATES) [near, id] = [side === 'behind' ? 'out' : 'in', passage.home(part).id];
    }
    if (near === this.near) return;
    this.near = near;
    if (near) travel.show(near, id);
  }

  // Where the arrow points for somebody who still has to buy a ticket: to a machine on their side of the gates. Else null, also when they
  // have been there already and nobody knows whether they bought one.
  shop(guide, at) {
    const { station, gates } = at, { travel, game } = this, s = travel.room ?? travel.foot.station, plan = this.told(s), walks = !this.of(s);
    if (gates !== 'before' || s.id !== station) return (this.sold = null);
    if (!plan?.shops || !guide.pays(station)) return null;
    const owes = game.unpaid?.();
    if (owes === false || (this.sold === s && !owes)) return null;
    let shop = null, least = Infinity;
    const { player } = game, { st } = s, dx = player.x - st.x, dz = player.z - st.z, u = dx * st.tx + dz * st.tz, v = dz * st.tx - dx * st.tz;
    for (const q of plan.shops) {
      const d = this.away(s, q.at);
      if (d < least && (walks || this.free(plan, u, v, q.at))) [shop, least] = [q, d];
    }
    if (!shop) return null;
    if (least < AT_SHOP * 0.8) this.sold = s;
    return walks ? guide.walkOn(at, 'shop') : this.find(s, plan, shop);
  }

  // The hall of a station, if it has one.
  of(s) {
    return s?.kind === 'under' ? s.own?.file.hall ?? null : null;
  }

  // Where the gates and the machines of a hall stand. One whose rooms are all built as a way on foot (Bukit Bintang) says it in the plan of that
  // way, as `lesson`: { y, gates, shops }. There the points of the way lead to the machines, their goal is `shop`.
  told(s) {
    return this.of(s) ?? s?.passage?.plan.lesson ?? null;
  }

  // Below ground, at every step. False in a station without a hall.
  update() {
    const { travel, game } = this, s = travel.room, plan = this.of(s);
    if (!plan || s.passage) return false; // where one walks through to another station, OnFoot looks after them
    const { player } = game, y = player.y - s.st.y;
    if (y > zone(plan)) {
      this.view.roof = s.st.y + plan.y + plan.high - 0.3 + Math.max(0, y - plan.y);
      game.view = this.view;
      if (y < plan.y - TURN) this.down(s, plan);
      else if (y > plan.y + TURN) this.up(s, plan);
    } else if (travel.at?.s !== s) {
      const lift = s.lifts.find((l) => y > l.y + TURN && y < l.y + 7 && this.away(s, [l.x - l.k * 4.5, l.z]) < 7);
      if (lift) game.fade(() => this.arrive(s, plan, lift.platform, lift.k));
    }
    return true;
  }

  away(s, [u, v]) {
    const [x, z] = toWorld(s.st, u, v), { player } = this.game;
    return Math.hypot(player.x - x, player.z - z);
  }

  // The stairs the player is on.
  closest(s, list) {
    const mid = ({ at, dir }) => [at[0] + dir[0] * 3, at[1] + dir[1] * 3];
    return list.reduce((a, q) => (this.away(s, mid(q)) < this.away(s, mid(a)) ? q : a));
  }

  up(s, plan) {
    const to = this.closest(s, [...plan.exits, ...(plan.links ?? [])]);
    if (plan.links?.includes(to)) return void this.change(s, plan, to);
    this.travel.goOut(s, Math.max(0, s.exits.findIndex((e) => e.name === to.name)));
  }

  // Up a link: to the other station of the same place, as the escalators of stations without a hall have always done.
  // Without one, or when the player does not choose, they stand in front of the stairs again.
  async change(s, plan, link) {
    const { travel, game } = this, list = travel.changes(s);
    if (list.length === 1) return void list[0].go();
    let i = -1;
    if (list.length) {
      game.busy = true;
      i = await game.choose('Change to', list);
      game.busy = false;
    }
    if (i >= 0) list[i].go();
    else game.fade(() => this.place(s, plan, link));
  }

  // An island platform has two escalators up; a hall with a stair over each (two wells of one level) leads down to the one below the stair.
  down(s, plan) {
    const well = this.closest(s, plan.wells), twin = plan.wells.some((w) => w !== well && w.level === well.level);
    this.game.fade(() => this.travel.placeBelow(s, well.level, twin ? Math.sign(well.dir[0]) : undefined));
  }

  // Puts the player in front of stairs, with their back to them.
  place(s, plan, { at, dir }) {
    const { game, travel } = this, { player, follow, world } = game;
    game.stations.need(s);
    const [x, z] = toWorld(s.st, at[0] - dir[0] * 1.4, at[1] - dir[1] * 1.4), turn = Math.atan2(-(s.st.tz * dir[0] + s.st.tx * dir[1]), -(s.st.tx * dir[0] - s.st.tz * dir[1]));
    world.underground = true;
    travel.room = s;
    travel.inside = 1;
    player.place(x, s.st.y + plan.y, z, turn);
    follow.yaw = -turn - Math.PI / 2;
    follow.pitch = -0.1;
    this.point = null;
  }

  // Up from a platform, by the escalator that leads in the direction `k`: with two stairs for the platform, the one over it.
  arrive(s, plan, level, k = 1) {
    const wells = plan.wells.filter((w) => w.level === level);
    this.place(s, plan, wells.length > 1 ? wells.find((w) => w.dir[0] * k > 0) ?? wells[0] : wells[0]);
  }

  // Down from the street by one of the exits.
  enter(s, i) {
    const plan = this.of(s);
    return this.game.fade(() => this.place(s, plan, plan.exits.find((e) => e.name === s.exits[i].name)), s.name);
  }

  // Where the guide has to point: the next corner on the way to the exit or the platform it wants, or null.
  next(guide) {
    const { game } = this, s = this.travel.room, plan = this.of(s);
    if (!plan || s.passage || game.player.y - s.st.y < zone(plan)) return null;
    const { leg } = guide, st = guide.planner.network.stations[s.id], wait = guide.coming(), waits = wait?.station === s.id && leg.part !== 'out' ? guide.stopsFor(wait)[0] : null;
    let goal;
    if (leg.part === 'out' && leg.to.door !== undefined) goal = guide.doorOf(leg.to);
    else if (waits) goal = plan.wells.find((w) => w.level === waits.edge.platform);
    else if (plan.links?.length && leg.kind === 'change' && leg.to.station !== s.id) goal = plan.links[0];
    else {
      const i = leg.part === 'out' && leg.to.exit !== undefined ? leg.to.exit : guide.planner.nearestExit(st, leg.to ?? guide.route.end).exit;
      goal = plan.exits.find((e) => e.name === s.exits[i]?.name) ?? plan.exits[0];
    }
    return this.find(s, plan, goal);
  }

  // They look around for the way a few times a second, and where they come to a corner.
  find(s, plan, goal) {
    const now = performance.now(), { point, game: { player } } = this;
    if (point && this.goal === goal && now - this.look < 250 && now >= this.look && Math.hypot(point.x - player.x, point.z - player.z) > 0.9) return point;
    this.look = now;
    this.goal = goal;
    return (this.point = this.corner(s, plan, goal));
  }

  // The last corner on the way that can be seen from here.
  corner(s, plan, goal) {
    const { player, world } = this.game, eye = player.y + 0.5, base = s.st.y + plan.y;
    const spot = ([u, v], y = 0) => { const [x, z] = toWorld(s.st, u, v); return { x, z, y: base + y }; };
    // A person is not a thin line. With `plan.body` (half the width, in metres) a place only counts as free when the lines along
    // both sides of the body are free too: so the guide does not point through a gap between ticket gates that nobody fits through at that angle.
    const ray = (dx, dz, p) => world.solids.clear(player.x + dx, eye, player.z + dz, p.x + dx, base + 0.5, p.z + dz) === 1;
    const free = (p) => {
      if (!ray(0, 0, p)) return false;
      const w = plan.body ?? 0, l = Math.hypot(p.x - player.x, p.z - player.z) || 1, nx = ((player.z - p.z) / l) * w, nz = ((p.x - player.x) / l) * w;
      return !w || (ray(nx, nz, p) && ray(-nx, -nz, p));
    };
    // To a machine one only has to get, onto stairs one goes on.
    const sign = goal.level === undefined ? 1 : -1, { at, dir = [0, 0] } = goal, end = spot([at[0] + dir[0] * 4, at[1] + dir[1] * 4], goal.dir ? sign * 2.5 : 0), foot = spot([at[0] - dir[0] * 0.8, at[1] - dir[1] * 0.8]);
    if (Math.hypot(player.x - foot.x, player.z - foot.z) < 1.4 || Math.abs(player.y - base) > 0.3) return end;
    const way = [...(goal.way ?? []).map((p) => spot(p)), foot];
    for (let i = way.length - 1; i >= 0; i--) if (free(way[i])) return way[i];
    // From another arm of the hall first to a corner, best to one from which the way can be seen.
    let best = way[0], least = Infinity;
    for (const c of plan.corners) {
      const p = spot(c), [to] = way, d = Math.hypot(p.x - player.x, p.z - player.z) + Math.hypot(p.x - to.x, p.z - to.z);
      const cost = d + (world.solids.clear(p.x, eye, p.z, to.x, base + 0.5, to.z) === 1 ? 0 : 100);
      if (cost < least && free(p)) [best, least] = [p, cost];
    }
    return best;
  }
}

