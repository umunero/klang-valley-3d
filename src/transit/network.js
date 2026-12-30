// Train lines, stations and the timetable. Where every train is follows only from the clock,
// so nothing has to be simulated: ask for a time and you get the place, speed and doors.

import { footwaysOf } from '../../shared/footways.js';
import { doorwaysOf } from '../../shared/links.js';
import { columnsOf, exitsOf, hallOf } from '../../shared/stations.js';
import { sum } from '../core/math.js';

// How each line is run, fitted so that the riding times match the published ones.
// every: seconds between trains at peak, dwell: seconds at a station, start and brake: metres per second
// per second, pace: share of the top speed that trains really run at, sideways: faster curves (banked track),
// slow: a stretch between two stations with its own pace.
const SERVICE = {
  KJ: { every: 240, dwell: 35, start: 0.9, brake: 0.8, pace: 0.77, slow: { from: 'KL Sentral', to: 'Ampang Park', pace: 0.46 } },
  AG: { every: 360, dwell: 35, start: 0.9, brake: 0.85, pace: 0.49 },
  SP: { every: 360, dwell: 35, start: 0.9, brake: 0.85, pace: 0.96 },
  SA: { every: 480, dwell: 35, start: 0.9, brake: 0.85, pace: 0.55 },
  KG: { every: 360, dwell: 40, start: 0.9, brake: 0.8, pace: 0.49 },
  PY: { every: 300, dwell: 32, start: 0.9, brake: 0.8, pace: 1, sideways: 0.9 },
  KT: { every: 900, dwell: 45, start: 0.8, brake: 0.8, pace: 1, sideways: 1.2 },
  MR: { every: 420, dwell: 35, start: 0.8, brake: 0.8, pace: 0.51 },
};
// Ampang and Sri Petaling trains use the same tracks here, so both must drive these sections alike.
const TRUNK = { start: 0.9, brake: 0.85, pace: 0.7 };
const APPROACH = { metres: 200, speed: 10 }; // trains creep the last part into a platform
const SIDEWAYS = 0.7; // metres per second, per second: how hard a curve may push people
const TURN = 35; // seconds at the end of the line
const DOORS = 2.2; // seconds to open or close

// Where the doors of a train are, in metres from its middle.
export function doorsOf(line) {
  const n = DOORWAYS[line.id];
  const out = [];
  for (let c = 0; c < line.cars; c++) {
    const mid = (c - (line.cars - 1) / 2) * line.carLen;
    for (let k = 0; k < n; k++) out.push(mid + (k - (n - 1) / 2) * (line.carLen / n));
  }
  return out;
}
export const DOORWAYS = { KJ: 3, AG: 3, SP: 3, SA: 4, KG: 4, PY: 4, KT: 2, MR: 2 }; // on each side of a car

export class Path {
  constructor(raw) {
    this.x = sum(raw.x);
    this.z = sum(raw.z);
    this.y = sum(raw.y);
    const n = this.x.length;
    this.s = new Float64Array(n);
    for (let i = 1; i < n; i++) this.s[i] = this.s[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.z[i] - this.z[i - 1]);
    this.length = this.s[n - 1];
    this.deep = raw.deep.map(([a, b]) => [this.s[a], this.s[Math.min(b, n - 1)]]); // tunnels as the map has them, in metres
    this.tunnels = this.dark = this.deep; // as they are drawn, and with the roofs over open cuttings: see dig() in cover.js
    this.line = raw.l;
    this.dir = raw.d;
  }

  index(s) {
    const a = this.s;
    let lo = 0, hi = a.length - 2;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (a[m] <= s) lo = m;
      else hi = m - 1;
    }
    return lo;
  }

  // Writes x, y, z into out. Past the ends it continues straight on.
  at(s, out) {
    const i = this.index(s);
    const t = (s - this.s[i]) / (this.s[i + 1] - this.s[i] || 1);
    out[0] = this.x[i] + (this.x[i + 1] - this.x[i]) * t;
    out[1] = this.y[i] + (this.y[i + 1] - this.y[i]) * t;
    out[2] = this.z[i] + (this.z[i + 1] - this.z[i]) * t;
    return out;
  }

  // Is this place in a tunnel? Past the ends it goes on as it is there: a train that stands at the end of an
  // underground line is in the tunnel as a whole.
  isDeep(s) {
    const at = Math.max(0, Math.min(this.length, s));
    return this.tunnels.some(([a, b]) => at >= a && at <= b);
  }

  // How fast a train can be at each point, so that no curve pushes people too hard.
  speeds(vmax, sideways) {
    const n = this.x.length;
    const v = new Float32Array(n).fill(vmax);
    for (let i = 2; i < n - 2; i++) {
      const ax = this.x[i] - this.x[i - 2], az = this.z[i] - this.z[i - 2], bx = this.x[i + 2] - this.x[i], bz = this.z[i + 2] - this.z[i];
      const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
      const turn = Math.abs(Math.asin(Math.max(-1, Math.min(1, (ax * bz - az * bx) / (la * lb || 1)))));
      const r = turn > 1e-4 ? (la + lb) / 2 / turn : 1e6;
      v[i] = Math.max(8, Math.min(vmax, Math.sqrt(sideways * r)));
    }
    return v;
  }

  // The fastest comfortable way from one stop to the next, both in metres along the rails. limits: as from speeds(). top: no faster than this.
  // S: places on the way, V: how fast the train is there, T: when.
  run(limits, from, to, { start, brake }, top) {
    const { s } = this, first = this.index(from), many = this.index(to) - first + 3, places = new Float64Array(many), speeds = new Float64Array(many);
    let n = 0;
    places[n++] = from;
    for (let i = first + 1; i < s.length && s[i] < to - 0.5; i++) {
      if (s[i] - places[n - 1] < 1) continue;
      places[n] = s[i];
      speeds[n++] = Math.min(limits[i], top, to - s[i] < APPROACH.metres ? APPROACH.speed : Infinity);
    }
    places[n++] = to; // here and at the start the speed is 0
    const S = places.slice(0, n), V = speeds.slice(0, n), T = new Float64Array(n);
    for (let i = 1; i < n; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2 * start * (S[i] - S[i - 1])));
    for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * brake * (S[i + 1] - S[i])));
    for (let i = 1; i < n; i++) T[i] = T[i - 1] + (2 * (S[i] - S[i - 1])) / Math.max(0.2, V[i] + V[i - 1]);
    return { S, V, T, time: T[n - 1] };
  }
}

export class Network {
  constructor(data) {
    this.paths = data.paths.map((p) => (p instanceof Path ? p : new Path(p)));
    this.tracks = data.tracks;
    this.switches = data.switches;
    this.stations = data.stations.map((s, i) => ({ ...s, exits: exitsOf(s), columns: columnsOf(s), hall: hallOf(s), doors: doorwaysOf(s), footways: footwaysOf(s), id: i, code: Object.values(s.codes)[0] }));
    this.clock = 0;
    this.lines = data.lines.map((l, i) => ({ ...l, index: i, paths: [0, 1].map((d) => this.paths.find((p) => p.line === i && p.dir === d)) }));
    this.hubs = new Map();
    for (const st of this.stations) {
      if (!this.hubs.has(st.hub)) this.hubs.set(st.hub, []);
      this.hubs.get(st.hub).push(st);
    }
    for (const group of this.hubs.values()) if (group.length > 1) for (const st of group) st.hubbed = true; // one can change to another station
    for (const line of this.lines) {
      line.stops = [0, 1].map((d) =>
        this.stations
          .flatMap((st) => st.stops.filter((q) => q.l === line.index && q.d === d).map((q) => ({ ...q, station: st, line })))
          .sort((a, b) => a.s - b.s),
      );
      line.stops.forEach((list) => list.forEach((q, i) => (q.i = i)));
      line.ends = line.stops.map((list) => list[list.length - 1].station.name);
    }
    this.timetable();
  }

  timetable() {
    const shared = (q) => q.station.codes.AG && q.station.codes.SP;
    for (const line of this.lines) {
      const service = SERVICE[line.id];
      line.every = service.every;
      line.dwell = service.dwell;
      line.legs = [];
      for (const d of [0, 1]) {
        const path = line.paths[d], limits = path.speeds(line.vmax, service.sideways ?? SIDEWAYS);
        const list = line.stops[d];
        const ends = service.slow && [service.slow.from, service.slow.to].map((n) => list.findIndex((q) => q.station.name === n)).sort((a, b) => a - b);
        for (let i = 1; i < list.length; i++) {
          const from = list[i - 1], to = list[i];
          let how = shared(from) && shared(to) ? TRUNK : service;
          if (ends && i > ends[0] && i <= ends[1]) how = { ...how, pace: service.slow.pace };
          line.legs.push({ d, from, to, ...path.run(limits, from.s, to.s, how, line.vmax * how.pace) });
        }
      }
    }
    // The Ampang and Sri Petaling lines share their northern tracks. With the same time between
    // trains on both, a whole number of trains on each round trip and the same driving on the shared
    // part, they always fit in between each other. The time left over is waited out at the far end,
    // and if that is too long, at the stations only one of the two lines uses.
    for (const line of this.lines) {
      const plain = line.legs.reduce((s, g) => s + g.time, 0) + TURN * 2 + line.dwell * (line.stops[0].length - 2 + line.stops[1].length - 2);
      if (line.id === 'AG' || line.id === 'SP') {
        line.count = Math.ceil(plain / line.every);
        line.headway = line.every;
        const far = line.stops[0][line.stops[0].length - 1];
        const own = line.legs.map((g) => g.to).filter((q) => !shared(q) && q.i < line.stops[q.d].length - 1);
        const spare = line.count * line.every - plain;
        const atEnd = Math.min(spare, Math.max(0, line.every - TURN - 60));
        line.wait = (q) => (q === far ? atEnd : own.includes(q) ? (spare - atEnd) / own.length : 0);
      } else {
        line.count = Math.max(2, Math.round(plain / line.every));
        line.headway = plain / line.count;
        line.wait = () => 0;
      }
      // Put the legs on one long loop: out, turn, back, turn.
      let t = 0;
      for (const g of line.legs) {
        g.t0 = t;
        g.t1 = t + g.time;
        const last = g.to.i === line.stops[g.d].length - 1;
        t = g.t1 + (last ? TURN : line.dwell) + line.wait(g.to);
        g.leave = t;
        g.to.arrive = g.t1;
        g.to.leave = t;
      }
      line.loop = t;
      // The first stop of each direction is where the other direction ended.
      for (const d of [0, 1]) {
        const first = line.stops[d][0], before = line.stops[1 - d][line.stops[1 - d].length - 1];
        first.arrive = before.arrive;
        first.leave = before.leave;
      }
      line.offset = line.id === 'SP' ? line.headway / 2 : line.id === 'AG' ? 0 : (line.index * 37) % line.headway;
    }
  }

  // Loop time of train k of a line.
  phase(line, k, clock = this.clock) {
    const t = (clock + line.offset + k * line.headway) % line.loop;
    return t < 0 ? t + line.loop : t;
  }

  // Everything about a train: which way it goes, how far along its path, its speed and doors.
  train(line, k, out = {}) {
    const t = this.phase(line, k);
    const { legs } = line;
    let lo = 0, hi = legs.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (legs[m].t0 <= t) lo = m;
      else hi = m - 1;
    }
    const g = legs[lo];
    out.line = line;
    out.k = k;
    out.leg = g;
    if (t < g.t1) {
      const u = t - g.t0;
      let a = 0, b = g.T.length - 2;
      while (a < b) {
        const m = (a + b + 1) >> 1;
        if (g.T[m] <= u) a = m;
        else b = m - 1;
      }
      const dt = g.T[a + 1] - g.T[a], v0 = g.V[a], v1 = g.V[a + 1];
      const w = dt ? (u - g.T[a]) / dt : 0;
      out.s = g.S[a] + (v0 * w + ((v1 - v0) * w * w) / 2) * dt * ((g.S[a + 1] - g.S[a]) / (((v0 + v1) / 2) * dt || 1));
      out.v = v0 + (v1 - v0) * w;
      out.push = dt ? (v1 - v0) / dt : 0;
      out.d = g.d;
      out.stop = null;
      out.next = g.to;
      out.doors = 0;
      out.left = g.t1 - t; // seconds to the next stop
      return out;
    }
    // Standing at a station. At the end of the line the train turns around half way.
    const stay = g.leave - g.t1, since = t - g.t1;
    const last = g.to.i === line.stops[g.d].length - 1;
    out.v = 0;
    out.push = 0;
    out.stop = g.to;
    out.next = g.to;
    out.d = g.d;
    if (last && since > stay / 2) {
      out.d = 1 - g.d;
      out.stop = line.stops[out.d][0];
      out.next = line.stops[out.d][1];
    }
    out.s = out.stop.s;
    out.left = g.leave - t; // seconds until it leaves
    out.since = since;
    out.doors = Math.max(0, Math.min(1, (since - 0.8) / DOORS, (out.left - 1.2) / DOORS));
    return out;
  }

  // Seconds until the next trains stop at a platform, soonest first.
  waits(stop, n = 2) {
    const { line } = stop;
    const t = stop.leave - 6 - this.clock - line.offset;
    const h = line.headway;
    const first = ((t % h) + h) % h; // until it is too late to get in
    const stay = stop.leave - 6 - stop.arrive;
    return Array.from({ length: n }, (_, i) => Math.max(0, first + i * h - stay));
  }

  // Riding time between two stops of the same line and direction, in seconds.
  ride(a, b) {
    const t = b.arrive - a.leave;
    return t < 0 ? t + a.line.loop : t;
  }
}
