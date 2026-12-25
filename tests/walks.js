// What every way on foot between two stations has to do, whatever it looks like. walkTests() makes the same tests for each place:
// it is walked with the guide and by nothing but the signs, from train to train and from the street.

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';
import { inside, lesson, stepAt } from '../src/transit/lesson.js';
import { platformNo } from '../src/transit/passage.js';
import { behind } from './behind.js';
import { closedOf } from './closed.js';
import { mapIn } from './map.js';
import { signsOf } from './onway.js';
import { by, joined, line, network, planner, stations, stop, terrain, world } from './place.js';
import { above, arrows, below, jumps, partOf, picture, play, settled, tight, walkerOf } from './walker.js';

// lower, upper: a code of each station. trips: { from, to: codes of stations with a change here, id: the line to change to, d: its
// direction, over: parts they come through }. numbers: of the platforms of both stations, by where their trains go, as in reality.
// metres, seconds: the least and the most that such a walk takes.
export function walkTests(lower, upper, { trips, numbers, metres: [short, far], seconds: [quick, slow] }) {
  const place = joined(lower, upper), { low, high, passage } = place, { Walk, change, fromAnywhere } = walkerOf(place), signs = signsOf(place), { plan } = passage;
  const lists = [low, high].map((st) => stations.list[st.id]), name = `${low.name} (${lower} and ${upper})`;
  const here = (id) => (low.codes[id] ? low : high), first = { [low.id]: low.y + FLOOR, [high.id]: high.y + FLOOR };
  // Where somebody stands who has just got off a train at one of the platforms, some metres from its middle
  const off = (st, platform, u) => { const p = stations.list[st.id].L.platforms[platform]; return [st, u, p.edges[0] < 0 ? p.b(u) - 0.9 : p.a(u) + 0.9, first[st.id]]; };
  const goalsTo = (st, platform) => (st === low ? ['low', `low${platform}`] : ['high', `high${platform}`]);
  const starts = (st) => stations.list[st.id].edges.filter((e) => e.stops.length).map((e) => e.platform);
  const few = (bad, what = 'places') => assert.equal(bad.length, 0, `${bad.length} ${what}, such as ${bad.slice(0, 4).join(' | ')}`);
  // The trains that a row of a sign means: those to the places it names.
  const trains = {};
  for (const { goal } of passage.signs.flatMap((s) => s.rows.filter((r) => r.train))) {
    const st = goal.startsWith('low') ? low : high, [q] = st.stops.filter(({ l, d }) => plan.boards[goal].text.includes(network.lines[l].ends[d]));
    trains[goal] = [st, network.lines[q.l].id, q.d];
  }

  for (const { from, to, id, d, over = [] } of trips) {
    const st = here(id), other = st === low ? high : low, want = stop(id, d, st), end = want.edge.platform;

    test(`${name}, from ${from} to ${to}: the guide leads from train to train`, () => {
      const route = change(from, to, id, d);
      for (const [platform, u] of [[starts(other)[0], -30], [starts(other).at(-1), 26]]) {
        const walk = new Walk(...off(other, platform, u)), lost = arrows(walk, passage);
        walk.led(route);
        const { travel, parts, said } = walk;
        assert.ok(walk.arrows > 500, `only ${walk.arrows} small arrows`);
        few(lost, 'small arrows beside the floor');
        assert.ok(travel.at.edges.some((e) => e.track === want.track), 'at the right platform');
        assert.ok(st === low ? below() && !world.surface.visible : above() && !world.showDeep, `what is drawn at the end, in ${parts.at(-1)}`);
        for (const part of over) assert.ok(parts.includes(part), `not over ${part}: ${parts.join(', ')}`);
        // One short step at a time, and no step comes back.
        assert.ok(said.length >= 3, said.join(' | '));
        assert.equal(new Set(said).size, said.length, said.join(' | '));
        for (const s of said) assert.ok(s.length < 80, s);
        const { seconds, metres } = route.legs[0];
        assert.ok(metres > short && metres < far && seconds > quick && seconds < slow, `${metres.toFixed(0)} m, ${seconds.toFixed(0)} s`);
        assert.ok(walk.metres > metres * 0.75 && walk.metres < metres * 1.4 + 15, `${walk.metres.toFixed(0)} m, the planner says ${metres.toFixed(0)}`);
      }
    });

    test(`${name}, from ${from} to ${to}: so do the signs alone`, () => {
      const lost = [];
      for (const platform of new Set(starts(other))) {
        for (const u of [-34, -22, -6, 5, 20, 33]) {
          try {
            const walk = new Walk(...off(other, platform, u));
            walk.bySigns(goalsTo(st, end), passage.parts.find((p) => passage.home(p) === st && p.platform === end).id);
            for (const part of over) assert.ok(walk.parts.includes(part), `not over ${part}: ${walk.parts.join(', ')}`);
          } catch (error) {
            lost.push(`from ${u} on platform ${platform}: ${error.message}`);
          }
        }
      }
      assert.deepEqual(lost, []);
    });
  }

  test(`${name}: who only wants to come to the other station is led all the way into it`, () => {
    for (const st of [low, high]) {
      const { from, to, id, d } = trips.find((t) => here(t.id) === st), other = st === low ? high : low, { legs: [leg] } = change(from, to, id, d);
      const walk = new Walk(...off(other, starts(other)[0], 26));
      walk.led({ legs: [leg], to: { station: st.id }, end: { name: st.name }, total: 300 });
      const { guide, travel: { foot: { part } }, metres, said } = walk, where = `${metres.toFixed(0)} m from the train to ${st.name}, in ${part.id}`;
      assert.ok(guide.done && passage.home(part) === st && part.leg === undefined, `the guide ends after ${where}: ${said.at(-1)}`);
      assert.ok(said.every((s) => !/undefined|null/.test(s)), said.join(' | '));
    }
  });

  test(`${name}: the time and the metres left are those of the way that is still to go`, () => {
    for (const st of [low, high]) {
      const { from, to, id, d } = trips.find((t) => here(t.id) === st), other = st === low ? high : low, { legs: [leg] } = change(from, to, id, d), goal = passage.goalOf(stop(id, d, st));
      // From the train, and from beside the way, where a stall, a column or a railing hides the next point
      const aside = plan.legs.flatMap(({ id: part, frame, long, half, y, y2 }) => {
        for (let u = 2; u < long - 2; u++) for (const v of [0.35 - half, half - 0.35]) {
          const [x, z] = toWorld(frame, u, v), h = y + ((y2 ?? y) - y) * (u / long), p = passage.parts.find((q) => q.id === part);
          world.underground = !!p.deep;
          const clear = (q, a = { x, y: h, z }) => world.solids.clear(a.x, a.y + 0.5, a.z, q.x, q.y + 0.5, q.z) === 1;
          if (!world.solids.push(x, z, 0.3, h + 0.45, h + 1.75).hit && passage.aside(p, passage.first(p, goal, x, h, z, clear, clear), goal, x, h, z, clear)) return [[frame, u, v, h]];
        }
        return [];
      });
      for (const start of [off(other, starts(other)[0], 26), ...aside]) {
        const walk = new Walk(...start), { step } = walk, { guide, player } = walk, seen = [];
        walk.step = function (...at) {
          const { x, y, z } = player, place = partOf(this.game), told = [guide.left, guide.metres];
          step.apply(this, at);
          // As the planner counts it: 1.35 m a second, and 1.6 s more for each metre up or down
          const flat = Math.hypot(player.x - x, player.z - z), high = Math.abs(player.y - y);
          seen.push({ place, told, took: [flat / 1.35 + high * 1.6, Math.hypot(flat, high)] });
        };
        walk.led({ legs: [leg], to: { station: st.id }, end: { name: st.name }, total: 300 });
        const rest = [...seen.at(-1).told], wrong = [];
        for (const { place, told, took } of seen.reverse()) for (const k of [0, 1]) {
          rest[k] += took[k];
          if (Math.abs(told[k] - rest[k]) > 8 + rest[k] * 0.03) wrong.push(`${told[k].toFixed(0)} ${k ? 'm' : 's'} in ${place}, it is ${rest[k].toFixed(0)}`);
        }
        few(wrong, `wrong numbers from ${walk.parts[0]} ${start[1].toFixed(0)}, ${start[2].toFixed(1)}`);
      }
    }
  });

  test(`${name}: the game knows on which side of the ticket gates somebody is`, () => {
    // Every row of them, as a line on its floor
    const row = (st, p, q, y) => ({ p: toWorld(st, ...p), q: toWorld(st, ...q), y }), rows = [
      ...plan.hall.gates.map(({ u, v0, v1 }) => row(low, [u, v0], [u, v1], plan.mid)),
      ...plan.legs.filter((l) => l.gates !== undefined).map((l) => row(l.frame, [l.gates, -l.half], [l.gates, l.half], l.y)),
    ];
    const side = ([ax, az], [bx, bz], [x, z]) => Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax));
    const through = (a, b) => rows.filter(({ p, q, y }) => Math.abs(a.y - y) < 1 && Math.abs(b.y - y) < 1 && side(p, q, [a.x, a.z]) * side(p, q, [b.x, b.z]) < 0 && side([a.x, a.z], [b.x, b.z], p) * side([a.x, a.z], [b.x, b.z], q) < 0).length;
    const wrong = [];
    for (const part of passage.parts) for (const p of part.points) {
      if (p.id === 'others') continue; // no way leads on from there
      const way = passage.chain(p, 'low0'), n = way.slice(1).reduce((all, q, i) => all + through(way[i], q), 0);
      if ((passage.gates(part, p.x, p.z) !== 'behind') !== (n % 2 === 1)) wrong.push(`${p.id} in ${part.id}, ${n} rows of gates before the platform`);
    }
    few(wrong);
  });

  test(`${name}: outside the gates one is told to go in, not to stay there`, () => {
    for (const part of passage.parts.filter((p) => p.room !== undefined && p.unpaid && !plan.say?.[p.id])) {
      for (const goal of plan.platforms.flat()) assert.match(passage.say(part, goal, 'the train'), /^Go in through the gates\. Follow number \d/, `${part.id} to ${goal}`);
    }
  });

  test(`${name}: who is led to an exit hears the name of the station it belongs to`, () => {
    for (const st of [low, high]) {
      const other = st === low ? high : low, mid = { x: st.x, z: st.z, name: st.name, station: st.id }, out = { ...mid, exit: 0 }, shop = { x: st.x + 200, z: st.z, name: 'a shop' };
      const walk = new Walk(...off(st, starts(st)[0], 26)), { guide, travel, player } = walk;
      guide.start({ from: mid, to: shop, end: shop, total: 100, legs: [{ kind: 'walk', part: 'out', from: mid, to: out, seconds: 60, metres: 60 }, { kind: 'walk', part: 'street', from: out, to: shop, seconds: 60, metres: 60 }] });
      for (const s of [st, other]) {
        const p = passage.at.get(s === low ? 'w1' : 'f0');
        player.place(p.x, p.y, p.z);
        travel.update(1 / 30);
        guide.path = null;
        guide.update(1 / 30);
        const led = stations.list[guide.path?.exit?.station]?.st.name ?? s.name;
        assert.ok(guide.text.startsWith(`Leave ${led} by`), `led to an exit of ${led} from ${partOf(walk.game)}: ${guide.text}`);
      }
    }
  });

  test(`${name}: on the way the lesson shows the step that fits to where they are`, () => {
    // As the coach does it: all the time, with a trip to a train and one that ends at the other station
    const steps = (from, to, st, other) => {
      const mine = (g) => g.kind === 'change' && g.from.station === other.id && g.to.station === st.id;
      const route = planner.routes({ station: from }, { station: to }, { typical: true }).find((r) => r.legs.some(mine));
      if (!route) return null;
      const before = route.legs.findIndex(mine), { steps: all } = lesson(network, route), walk = new Walk(...off(other, starts(other)[0], 26)), { look } = walk, kinds = [];
      walk.look = function (dt) {
        look.call(this, dt);
        const { guide } = this, { kind } = all[stepAt(network, all, route, before + guide.index, guide.where())];
        if (guide.route && !guide.done && kinds.at(-1) !== kind) kinds.push(kind);
      };
      walk.led({ ...route, legs: route.legs.slice(before) });
      return kinds;
    };
    const paid = inside(network.stations[low.id], network.stations[high.id]), tried = [];
    for (const { from, to, id } of trips) {
      const st = here(id), other = st === low ? high : low, a = by(from).id;
      const kinds = steps(a, by(to).id, st, other);
      if (kinds) tried.push([`${from} to ${to}`, kinds, paid ? ['change', 'platform'] : ['out', 'walk', 'ticket', 'platform']]);
      const end = steps(a, st.id, st, other);
      if (end) tried.push([`${from} to ${st.name}`, end, paid ? ['walk', 'out'] : ['out', 'walk']]);
    }
    assert.ok(tried.length >= 4, `only ${tried.length} trips lead over this way`);
    for (const [what, kinds, want] of tried) assert.deepEqual(kinds, want, what);
  });

  test(`${name}: in both halls one can skip the walk, but nobody is offered to go back to where they come from`, async () => {
    const hall = new Map([[low, passage.at.get('w1')], [high, passage.at.get('f0')]]), others = network.hubs.get(low.hub).length > 2, walk = /^Skip the walk to the /;
    for (const { from, to, id, d } of trips) for (const led of [true, false]) {
      const st = here(id), other = st === low ? high : low, [, u, v, y] = off(other, starts(other)[0], 26), [x, z] = toWorld(other, u, v), game = play({ x, y, z }), how = `${from} to ${to}${led ? '' : ', without a guide'}`;
      const offers = async (p) => {
        game.player.place(p.x, p.y, p.z);
        for (let n = 0; n < 2; n++) {
          await picture(game);
          game.guide.update(1 / 30);
        }
        return game.hints.map((h) => h.text);
      };
      if (led) game.guide.start(change(from, to, id, d));
      await picture(game);
      assert.ok(!(await offers(hall.get(st))).some((text) => walk.test(text)), `${how}: back from ${partOf(game)}`);
      const [text, ...more] = await offers(hall.get(other)), where = partOf(game), direct = led || !others;
      assert.ok(!more.length && (direct ? walk.test(text) : text === 'Change to another line'), `${how}: ${text} in ${where}`);
      game.hints[0].run();
      await settled();
      if (!direct) assert.match(game.asked[0].options[0].text, walk);
      if (!led) continue;
      await picture(game);
      game.guide.update(1 / 30);
      assert.deepEqual([partOf(game), game.dark, game.asked], [st === low ? 'platform' : 'upper', 1, []], how);
      assert.match(game.guide.text, st === low ? /^Take the/ : /^Go up to/, how);
    }
  });

  test(`${name}: who runs and jumps on the stairs stays below their ceiling and lands on their steps`, () => {
    assert.deepEqual([...jumps(passage, 0.05), ...jumps(passage, 1 / 60)], []);
  });

  test(`${name}: from any corner of the way the guide leads to every platform`, () => {
    const ends = [...new Map(trips.map((t) => [`${t.id}${t.d}`, [t.d, t.id, t.to]])).values()], { walks, lost } = fromAnywhere(ends);
    assert.ok(walks > passage.parts.length * 3, `${walks} walks`);
    assert.deepEqual(lost, []);
  });

  test(`${name}: wherever one stands on a piece of the way the arrow points ahead, also between things that stand there and beside a railing`, () => {
    const back = [];
    let places = 0;
    for (const { id, frame, long, half, y: low, y2 } of plan.legs) {
      for (const [goal, d] of [[plan.platforms[1][0], 1], [plan.platforms[0][0], -1]]) {
        for (let u = 1; u < long - 1; u += y2 === undefined ? 1 : 0.5) for (let v = 0.35 - half; v < half - 0.3; v += 0.3) {
          const [x, z] = toWorld(frame, u, v), y = low + ((y2 ?? low) - low) * (u / long), part = passage.part(x, y, z);
          world.underground = y < (part?.top ?? (part?.deep ? Infinity : -Infinity));
          if (part?.leg === undefined || world.solids.push(x, z, 0.3, y + 0.45, y + 1.75).hit) continue;
          places++;
          // As the guide looks for its next point, half a metre above the floor
          const clear = (p, from = { x, y, z }) => world.solids.clear(from.x, from.y + 0.5, from.z, p.x, p.y + 0.5, p.z) === 1, first = passage.first(part, goal, x, y, z, clear, clear), next = passage.aside(part, first, goal, x, y, z, clear) ?? first;
          const on = ((next.x - x) * frame.tx + (next.z - z) * frame.tz) * d;
          // Right behind a column one has to step back to the middle of the way first, but no more than 2 m
          const open = [0, 1, 2].some((k) => { const [mx, mz] = toWorld(frame, u + d * k, 0); return clear({ x: mx, y, z: mz }); });
          if (on < (open ? -0.5 : -2.1)) back.push(`${on.toFixed(1)} m from ${u}, ${v.toFixed(1)} in ${id} to ${goal}, by ${first.id}`);
        }
      }
    }
    assert.ok(places > 100, `${places} places`);
    few(back);
  });

  test(`${name}: every sign shows the way, and none is hidden or in the way`, () => {
    const ways = [[low, high], [high, low]].flatMap(([a, b]) => [...new Set(starts(b))].map((p) => [a, goalsTo(b, p)]));
    const from = (st) => passage.parts.filter((p) => p.platform !== undefined && passage.home(p) === st).flatMap((p) => p.at.slice(0, 2));
    assert.deepEqual({ blank: signs.blank(), wrong: signs.wrong(), stuck: signs.stuck(), hidden: signs.hidden(), against: signs.against(), tracks: signs.tracks(trains),
      corners: signs.corners(ways.flatMap(([a, goals]) => from(a).map((id) => [id, goals.at(-1), goals]))) },
    { blank: [], wrong: [], stuck: [], hidden: [], against: [], tracks: [], corners: [] });
  });

  test(`${name}: the platforms have their real numbers`, () => {
    const seen = [{}, {}];
    for (const goal of Object.keys(trains)) for (const to of plan.boards[goal].text.split('  ·  ')) seen[goal.startsWith('low') ? 0 : 1][to] = Number(plan.boards[goal].title.replace('Platform ', ''));
    assert.deepEqual(seen, numbers);
    for (const [f, st] of [low, high].entries()) for (const { l, d } of st.stops) assert.equal(platformNo(st, d), numbers[f][network.lines[l].ends[d]]);
  });

  test(`${name}: somebody as wide as a person fits through everywhere the way leads`, () => {
    assert.deepEqual(tight(passage), []);
  });

  test(`${name}: in every part there is something to say about the way to each platform`, () => {
    const mute = [];
    for (const goal of plan.platforms.flat()) for (const part of passage.parts) if (part.exit === undefined && !passage.say(part, goal, 'Kelana Jaya Line to Putra Heights')) mute.push(`${part.id} to ${goal}`);
    assert.deepEqual(mute, []);
  });

  test(`${name}: both stations stay on the whole way, also where only what is close is built`, () => {
    const { quality, streets } = stations, game = play(passage.at.get(plan.goals.low[0])), gone = new Set(), missing = new Set(), away = stations.list.map((s) => s.away);
    let begun = null;
    Object.assign(stations, { quality: { ...quality, shells: 1, halls: 1 }, streets: { update() {} }, begin: (s, part) => (begun = [s, part]),
      drop: (s, part) => { if (lists.includes(s)) gone.add(`${part} of station ${s.id}, from ${partOf(game)}`); } });
    try {
      for (const { x, y, z } of passage.parts.flatMap((p) => p.at.map((id) => passage.at.get(id)))) {
        if (!passage.part(x, y, z)) continue; // on the way out it ends in the street
        game.player.place(x, y, z);
        game.travel.update(1 / 30);
        stations.update(x, z, game.travel.foot.passage);
        for (const s of lists) {
          const { inner } = s;
          s.inner = begun = null;
          stations.update(x, z, game.travel.foot.passage);
          if (begun?.[0] !== s || begun[1] !== 'inner') missing.add(`station ${s.id}, from ${partOf(game)}`);
          s.inner = inner;
        }
      }
    } finally {
      Object.assign(stations, { quality, streets });
      stations.list.forEach((s, i) => (s.away = away[i]));
      delete stations.begin;
      delete stations.drop;
    }
    assert.deepEqual({ gone: [...gone], missing: [...missing] }, { gone: [], missing: [] });
  });

  test(`${name}: nothing of the map stands in the way, and the ground lies over what is deep and below the rest`, () => {
    const corners = plan.legs.flatMap(({ frame, long, half }) => [[0, -half], [0, half], [long, -half], [long, half]].map((p) => toWorld(frame, ...p))), xs = corners.map(([x]) => x), zs = corners.map(([, z]) => z);
    const map = mapIn(Math.min(...xs) - 2, Math.min(...zs) - 2, Math.max(...xs) + 2, Math.max(...zs) + 2), found = new Set();
    for (const { id, frame, long, half, y, y2, high, deep, top } of plan.legs) {
      for (let u = 0; u <= long; u += 0.5) {
        for (const v of [-half - 0.14, -half / 2, 0, half / 2, half + 0.14]) {
          const [x, z] = toWorld(frame, u, v), floor = y + ((y2 - y) * u) / long, ground = terrain.at(x, z), below = deep && (top === undefined || floor < top);
          const thing = map(x, z, below ? floor : Math.max(floor, ground) + 0.1, below ? Math.min(floor + high, ground - 0.6) : floor + high);
          if (thing) found.add(`${thing} in ${id}`);
          if (deep && top === undefined && floor + high > ground - 0.2) found.add(`${id} comes out of the ground`);
          if (!deep && ground > floor + 0.05) found.add(`the ground comes into ${id}`);
        }
      }
    }
    assert.deepEqual([...found], []);
  });

  // ---------- the rooms ----------

  const closed = closedOf(place), rooms = passage.parts.filter((p) => p.y2 === undefined && (p.room !== undefined || p.leg !== undefined)), stairs = passage.parts.filter((p) => p.y2 !== undefined);
  test(`${name}: the rooms and the passage have no gap in their walls`, () => assert.deepEqual(closed.gaps(rooms.map((p) => p.id)), []));
  test(`${name}: between two rooms there is no place that belongs to neither`, () => assert.deepEqual(closed.seams(), []));
  test(`${name}: nobody looks through the stairs, past the ends of the steps`, () => assert.deepEqual(closed.slits(stairs.map((p) => p.id)), []));
  test(`${name}: there is a roof wherever the ground is open`, () => assert.deepEqual(closed.holes(), []));
  test(`${name}: nothing is drawn across the way, or people think there is no door`, () => assert.deepEqual(closed.across(), []));
  test(`${name}: by day the rooms above the ground are lit as those under any roof, and those below not at all`, () => {
    for (const [st, roofed] of [[low, 0], [high, 1]]) {
      const kinds = stations.list[st.id].inner.objects.filter((o) => o.material === stations.room).flatMap(({ geometry: { attributes: { aInfo } } }) => Array.from({ length: aInfo.count }, (_, i) => aInfo.getX(i)));
      assert.ok(kinds.length > 100, `${kinds.length} corners`);
      assert.ok(kinds.every((kind) => +(kind > 127) === roofed), st === low ? 'below the ground' : 'above it'); // see richMaterial in materials.js
    }
  });
  test(`${name}: nobody comes through the walls from the street`, () => {
    // What stands on the ground, piece by piece: of stairs the part above it
    const { legs } = plan, open = legs.filter((leg) => !leg.deep || leg.top !== undefined).map((leg) => {
      const { id, frame, long, half, y, y2 } = leg, from = leg.top === undefined ? 0 : ((leg.top - y) / (y2 - y)) * long;
      return y2 >= y ? [id, frame, from, long, -half, half] : [id, frame, 0, leg.top === undefined ? long : from, -half, half];
    });
    assert.deepEqual(closed.intruders(open), []);
  });

  // ---------- the camera ----------

  const camera = behind(place);
  const ways = [...plan.goals.low.flatMap((id) => plan.platforms[1].map((goal) => [id, goal])), ...plan.platforms[1].flatMap((goal) => plan.goals[goal].map((id) => [id, 'low0']))];
  test(`${name}: nothing comes between the camera and somebody who walks there`, () => few(ways.flatMap((way) => camera.between(way))));
  test(`${name}: the camera moves evenly behind them`, () => few(ways.flatMap((way) => camera.jumps(way)), 'jumps'));
  test(`${name}: all that the camera sees there is drawn`, () => assert.deepEqual(camera.empty(ways), []));
  test(`${name}: who looks up the stairs into the city sees it, and who looks down them the rooms below, from every place near them`, () => assert.deepEqual(camera.shut(), []));
  test(`${name}: nothing that cannot be seen hangs from the ceiling of the stairs`, () => few(camera.unseen()));
  test(`${name}: every board hangs on two rods that go with it`, () => assert.deepEqual(camera.loose().bad, []));

  test(`${name}: every board of the way fades out while it is between the camera and the player, however far from its station`, () => {
    const { streets } = stations, away = stations.list.map((s) => s.away), still = [], shut = [];
    const boards = lists.flatMap((s) => s.inner.objects.flatMap((o) => o.userData.hanging?.boards ?? []).map((b) => ({ b, x: s.x + b.x, z: s.z + b.z, low: s.st.y + b.low, top: s.st.y + b.top })));
    Object.assign(stations, { streets: { update() {} }, begin() {} });
    try {
      for (const { f, u, v, face: [a, c], floor, low, top, part } of passage.signs) {
        const [x, z] = toWorld(passage.frames[f], u, v), found = boards.find((b) => Math.hypot(b.x - x, b.z - z) < 0.4 && Math.abs(b.low - low) < 0.3 && Math.abs(b.top - top) < 0.3);
        if (!found) continue; // it hangs on a wall
        // They stand 1 m behind it, and the camera as far before it, so high that it looks right through its middle.
        const st = passage.frames[f], dx = st.tx * a - st.tz * c, dz = st.tz * a + st.tx * c, player = { x: x + dx, y: floor, z: z + dz }, eye = { x: x - dx, y: low + top - floor - 1.2, z: z - dz };
        stations.update(player.x, player.z, passage);
        stations.aside(1, eye, player);
        if (found.b.gone !== 1) still.push(`${part} ${u.toFixed(0)}, ${v.toFixed(1)}`);
        stations.aside(1, null, player);
        if (found.b.gone !== 0) shut.push(`${part} ${u.toFixed(0)}, ${v.toFixed(1)}`);
      }
    } finally {
      stations.streets = streets;
      delete stations.begin;
      stations.list.forEach((s, i) => (s.away = away[i]));
      for (const { b } of boards) b.gone = 0;
    }
    assert.ok(boards.length > 20, `${boards.length} boards`);
    few(still, 'boards that stay in the way');
    few(shut, 'boards that do not come back');
  });

  // ---------- the street ----------

  const [s] = lists;
  test(`${name}: from the street one comes into the hall and walks to both lines`, async () => {
    for (const [i, e] of s.exits.entries()) {
      const game = play({ x: e.sx, y: e.y, z: e.sz }), down = { x: e.x + Math.cos(e.a) * 4, z: e.z + Math.sin(e.a) * 4 };
      await picture(game);
      assert.equal(game.travel.station, null, 'still in the street');
      for (let n = 0; n < 450 && !game.dark; n++) await picture(game, down);
      await picture(game);
      assert.ok(partOf(game) && below() && game.travel.room === s, `by exit ${e.name}: ${partOf(game)}`);
      assert.deepEqual([game.dark, game.asked], [1, []]);
      const { x, y, z } = game.player, dx = x - low.x, dz = z - low.z;
      for (const { to, id, d } of trips) {
        const walk = new Walk(low, dx * low.tx + dz * low.tz, -dx * low.tz + dz * low.tx, y), [route] = planner.routes({ station: low.id }, { station: by(to).id }), q = stop(id, d, here(id));
        if (!route.legs.some((g) => g.kind === 'wait' && g.station === q.station.id && (g.any ?? [g]).some((c) => c.line === line(id).index && c.d === d))) continue; // there is a better way
        walk.led(route);
        assert.ok(walk.travel.at.edges.some((o) => o.track === q.track), `by exit ${i} to ${to}`);
      }
    }
  });

  test(`${name}: out into the street by the exit that the guide names`, async () => {
    for (const [i, e] of s.exits.entries()) {
      const [x, z] = toWorld(low, 24, 3), game = play({ x, y: low.y + FLOOR, z }), { guide, player } = game, spot = { x: e.sx, z: e.sz, name: low.name, station: low.id, exit: i };
      const shop = { x: e.sx + Math.cos(e.out) * 40, z: e.sz + Math.sin(e.out) * 40, name: 'a shop' };
      await picture(game);
      guide.start({ legs: [{ kind: 'walk', part: 'out', from: { station: low.id }, to: spot, seconds: 60, metres: 60 }, { kind: 'walk', part: 'street', from: spot, to: shop, seconds: 60, metres: 60 }], to: shop, end: shop, total: 120 });
      guide.update(0.1);
      assert.equal(guide.text, `Leave ${low.name} by exit ${e.name}`);
      let seconds = 0;
      for (; seconds < 150 && !game.dark; seconds += 1 / 30) {
        await picture(game, guide.target);
        guide.update(1 / 30);
      }
      assert.ok(game.dark, `after ${seconds.toFixed(0)} seconds still in ${partOf(game)}, "${guide.text}"`);
      assert.ok(Math.hypot(player.x - e.sx, player.z - e.sz) < 1 && !world.underground, `out by exit ${e.name}`);
      assert.deepEqual(game.asked, [], 'and nothing is asked');
    }
  });

  return { ...place, Walk, change, signs };
}
