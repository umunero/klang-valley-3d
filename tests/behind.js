// What the camera sees that follows somebody on a way on foot between two stations. behind(place) makes the checks for a place from
// joined() in place.js. ways: pairs [point where somebody comes from, goal].

import * as THREE from 'three';
import { toWorld } from '../shared/station.js';
import { Follow } from '../src/life/player.js';
import { drawn } from './drawn.js';
import { stations, world } from './place.js';
import { play } from './walker.js';

const CHEST = 1.2, HEAD = 1.6, STEP = 0.3;
const BLINK = 2; // so many steps the edge of a door or a handrail may be in the way, when the camera passes it
const PITCHES = [-0.35, -0.12, 0.05]; // how far people look down or up

export function behind({ low, high, passage }) {
  const { around, seen } = drawn(low, high);

  // Somebody walks from a point to a goal with the camera behind them. see(camera, player, part) is asked all the time.
  function walk(from, goal, pitch, see) {
    const way = passage.chain(from, goal), game = play(way[0]), { player, travel } = game;
    const follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100)), eye = follow.camera.position;
    let { y } = way[0], yaw = Math.atan2(way[0].x - way[1].x, way[0].z - way[1].z);
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1], b = way[i], steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / STEP), turn = Math.atan2(a.x - b.x, a.z - b.z);
      for (let k = 0; k < steps; k++) {
        const x = a.x + ((b.x - a.x) * k) / steps, z = a.z + ((b.z - a.z) * k) / steps;
        y = world.solids.floor(x, z, y + 0.35, 0.6);
        yaw += Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw)) * 0.2;
        player.place(x, y, z);
        game.hints.length = 0;
        travel.update(1 / 30);
        Object.assign(follow, { yaw, pitch });
        follow.update(STEP / 1.4, x, y, z, { solids: world.solids, ...game.view });
        stations.aside(STEP / 1.4, eye, player);
        around(eye, 5);
        see(eye, player, travel.foot.part?.id, follow);
      }
    }
  }

  // Places from which one does not see the player, because something is in between.
  function between([from, goal]) {
    const bad = [];
    for (const pitch of PITCHES) {
      let long = 0;
      walk(from, goal, pitch, (eye, { x, y, z }, part) => {
        const hides = (up) => seen(eye.x, eye.y, eye.z, x, y + up, z), head = hides(HEAD);
        long = head?.at < 0.95 && hides(CHEST)?.at < 0.95 ? long + 1 : 0;
        if (long > BLINK) bad.push(`${head.what} at ${part}, ${y.toFixed(1)} m high, looking ${pitch}`);
      });
    }
    return bad;
  }

  // Places from which one looks into rooms that are not drawn: those below the ground, or those above it.
  function empty(ways) {
    const bad = new Map(), tan = Math.tan(Math.PI / 6), far = 25;
    for (const [from, goal] of ways) {
      let n = 0;
      walk(from, goal, -0.12, (eye, p, part, { yaw }) => {
        if (n++ % 3 || (world.showDeep && world.surface.visible)) return;
        around(eye, far);
        const c = Math.cos(yaw), s = Math.sin(yaw);
        for (const up of [-0.8, -0.35, 0.1, 0.6]) {
          for (const right of [-0.95, -0.6, -0.25, 0.25, 0.6, 0.95]) {
            const x = right * tan * (16 / 9) * far, y = (up * tan - 0.12) * far, z = -far;
            const hit = seen(eye.x, eye.y, eye.z, eye.x + x * c + z * s, eye.y + y, eye.z - x * s + z * c);
            if (hit && !(hit.below ? world.showDeep : world.surface.visible)) bad.set(`${part}, ${p.y.toFixed(0)} m high`, (bad.get(`${part}, ${p.y.toFixed(0)} m high`) ?? 0) + 1);
          }
        }
      });
    }
    return [...bad].map(([where, n]) => `${where} (${n})`);
  }

  // Places in the rooms below from which one looks up stairs to where they are above the ground, while the city is not drawn. What
  // lies above that height is drawn with the city.
  function shut() {
    const bad = new Map(), eye = 2.3, { solids } = world;
    for (const { id, frame, half, long, y, y2, top } of passage.plan.legs ?? []) {
      if (top === undefined) continue;
      const above = [];
      for (let u = 0; u <= long; u += 0.8) {
        const h = y + ((y2 - y) * u) / long;
        if (h > top + 0.2) for (const v of [-0.7, 0, 0.7]) for (const up of [0.4, 1.4, 2.4]) above.push([...toWorld(frame, u, v * half), h + up]);
      }
      for (const part of passage.parts) {
        if (!part.deep || part.y2 !== undefined) continue;
        for (let u = part.u0 + 0.5; u < part.u1; u += 1) for (let v = part.v0 + 0.5; v < part.v1; v += 1) {
          const [x, z] = toWorld(passage.frames[part.f], u, v);
          if (Math.hypot(x - frame.x, z - frame.z) > 25) continue; // from there the ceiling hides it
          const here = passage.part(x, part.y, z);
          if (!here?.deep || here.y2 !== undefined || passage.look(here, x, part.y, z).open) continue;
          if (above.some(([tx, tz, ty]) => solids.clear(x, part.y + eye, z, tx, ty, tz) === 1 && solids.between(x, part.y + eye, z, tx, ty, tz, 0) === 1)) bad.set(`${id} from ${here.id}`, (bad.get(`${id} from ${here.id}`) ?? 0) + 1);
        }
      }
    }
    return [...bad].map(([where, n]) => `${where} (${n})`);
  }

  // Walks a way at 60 pictures a second and turns at the corners as somebody would with a finger or the mouse. Told is how
  // far the camera moves from one picture to the next, measured from the player and from where they look.
  function evenly(from, goal, pitch, tell) {
    const way = passage.chain(from, goal), game = play(way[0]), { player, travel } = game, dt = 1 / 60;
    const follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100)), eye = follow.camera.position;
    let { y } = way[0], yaw = Math.atan2(way[0].x - way[1].x, way[0].z - way[1].z), last = null, n = 0;
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1], b = way[i], steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (1.7 * dt)), turn = Math.atan2(a.x - b.x, a.z - b.z);
      for (let k = 0; k < steps; k++) {
        const x = a.x + ((b.x - a.x) * k) / steps, z = a.z + ((b.z - a.z) * k) / steps;
        y = world.solids.floor(x, z, y + 0.35, 0.6);
        yaw += Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw)) * (1 - Math.exp(-3 * dt));
        player.place(x, y, z);
        game.hints.length = 0;
        travel.update(dt);
        Object.assign(follow, { yaw, pitch });
        follow.update(dt, x, y, z, { solids: world.solids, ...game.view });
        const right = (eye.x - x) * Math.cos(yaw) - (eye.z - z) * Math.sin(yaw), back = (eye.x - x) * Math.sin(yaw) + (eye.z - z) * Math.cos(yaw), now = [right, eye.y - y, back];
        if (last && ++n > 60) tell(Math.hypot(...now.map((q, j) => q - last[j])), travel.foot.part?.id, player, follow);
        last = now;
      }
    }
  }

  // Places where the camera jumps.
  function jumps([from, goal]) {
    const bad = [];
    for (const pitch of PITCHES) {
      let was = 0;
      evenly(from, goal, pitch, (d, part, { y }, { now, want }) => {
        // Walls it has to come round are not its fault, but even there it does not jump far.
        const free = now > want - 0.05;
        if (d > (free && was ? 0.15 : 1)) bad.push(`${d.toFixed(2)} m at ${part}, ${y.toFixed(1)} m high, looking ${pitch}, ${now.toFixed(2)} m away`);
        was = free;
      });
    }
    return bad;
  }

  // Stairs where the camera meets something below the ceiling that is not drawn.
  function unseen() {
    const bad = [];
    for (const p of passage.parts) {
      if (p.y2 === undefined || p.shaft) continue;
      const st = passage.frames[p.f], middle = p.along === 'v' ? (p.u0 + p.u1) / 2 : (p.v0 + p.v1) / 2, half = p.along === 'v' ? (p.u1 - p.u0) / 2 : (p.v1 - p.v0) / 2;
      const on = (t, side, up) => {
        const at = p.foot + (p.head - p.foot) * t, [x, z] = p.along === 'v' ? toWorld(st, middle + side, at) : toWorld(st, at, middle + side);
        return [x, p.y + (p.y2 - p.y) * t + up, z];
      };
      for (const side of [-0.7, -0.4, 0.4, 0.7]) {
        for (let t = 0.05; t < 0.94; t += 0.02) {
          if (on(t + 0.02, 0, p.high)[1] > (p.cap ?? Infinity) - 0.4) break; // from here on it is open
          if (p.exit !== undefined && on(t, 0, 0)[1] > p.y + 2.2) break; // up to the street nobody gets farther: there the city goes on, see src/stations/hall.js
          if (world.solids.clear(...on(t, side * half, p.high - 0.15), ...on(t + 0.02, side * half, p.high - 0.15)) < 1) bad.push(`${p.id}, ${on(t, 0, 0)[1].toFixed(1)} m high`);
        }
      }
    }
    return bad;
  }

  // The boards that hang on nothing: just above them there have to be two rods, which are gone when the board is. count: of all.
  function loose() {
    const bad = [];
    let count = 0;
    for (const { inner } of [stations.list[low.id], stations.list[high.id]]) {
      for (const { position: o, userData: { hanging } } of inner.objects) {
        hanging?.update(1, false); // the camera is far from all of them
        for (const b of hanging?.boards ?? []) {
          if (b.to - b.from < 24) continue; // only the writing on the back of another one
          count++;
          for (const k of [-0.76, 0.76]) {
            const x = o.x + b.x + b.ax * (b.half - 0.035) * k, y = o.y + b.top + 0.02, z = o.z + b.z + b.az * (b.half - 0.035) * k;
            around({ x, y, z }, 1);
            const hit = seen(x - b.az * 0.1, y, z + b.ax * 0.1, x + b.az * 0.1, y, z - b.ax * 0.1);
            if (hit?.what !== 'a sign') bad.push(`above a board ${b.half.toFixed(2)} m to each side at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}: ${hit?.what ?? 'nothing'}`);
          }
        }
      }
    }
    return { bad, count };
  }

  return { between, empty, shut, jumps, unseen, loose };
}
