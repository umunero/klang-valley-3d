// What every way on foot between two stations has to do, whatever it looks like. walkTests() makes the same tests for each place:
// it is walked with the guide and by nothing but the signs, from train to train and from the street.

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';
import { boxOf } from '../src/stations/hall/lines.js';
import { inside, lesson, stepAt } from '../src/transit/lesson.js';
import { platformNo } from '../src/transit/passage.js';
import { nameAt } from '../src/transit/walks/plan.js';
import { behind } from './behind.js';
import { closedOf } from './closed.js';
import { mapIn } from './map.js';
import { signsOf } from './onway.js';
import { by, joined, line, network, planner, stations, stop, terrain, world } from './place.js';
import { above, arrows, below, jumps, partOf, picture, play, settled, tight, walkerOf } from './walker.js';

// lower, upper: a code of each station. trips: { from, to: codes of stations with a change here, id: the line to change to, d: its
// direction, over: parts they come through }. numbers: of the platforms of both stations, by where their trains go, as in reality.
// Where more ways lead from the lower station, upper says which one.
// metres, seconds: the least and the most that such a walk takes. into: pieces of the way that are rooms of the upper station already.
export function walkTests(lower, upper, { trips, numbers, metres: [short, far], seconds: [quick, slow], into = [] }) {
  const place = joined(lower, upper), { low, high, passage } = place, { Walk, change, fromAnywhere } = walkerOf(place), signs = signsOf(place), { plan } = passage;
  const at = passage.stations.indexOf(high), own = (id) => nameAt(id, at), of = (goal) => (goal.startsWith('low') ? low : passage.stations[Number(goal.split('@')[1] ?? 1)]); // names there, and the station of a goal
  const lists = [low, high].map((st) => stations.list[st.id]), name = `${low.name} (${lower} and ${upper})`;
  const here = (id) => (low.codes[id] ? low : high), first = { [low.id]: low.y + FLOOR, [high.id]: high.y + FLOOR };
  // Where somebody stands who has just got off a train at one of the platforms, some metres from its middle
  const off = (st, platform, far) => { const { L } = stations.list[st.id], p = L.platforms[platform], u = Math.sign(far) * Math.min(Math.abs(far), L.long - 1); return [st, u, p.edges[0] < 0 ? p.b(u) - 0.9 : p.a(u) + 0.9, first[st.id]]; };
  const goalsTo = (st, platform) => (st === low ? ['low', `low${platform}`] : [own('high'), own(`high${platform}`)]);
  const starts = (st) => stations.list[st.id].edges.filter((e) => e.stops.length).map((e) => e.platform);
  const paid = inside(network.stations[low.id], network.stations[high.id]); // is it all behind the same gates?
  const few = (bad, what = 'places') => assert.equal(bad.length, 0, `${bad.length} ${what}, such as ${bad.slice(0, 4).join(' | ')}`);
  // The trains that a row of a sign means: those to the places it names.
  const trains = {};
  for (const { goal } of passage.signs.flatMap((s) => s.rows.filter((r) => r.train))) {
    const st = of(goal), [q] = st.stops.filter(({ l, d }) => plan.boards[goal].text.includes(network.lines[l].ends[d]));
    trains[goal] = [st, network.lines[q.l].id, q.d];
  }

  // Every row of ticket gates, as a line on its floor. of: the station they belong to
  const row = (of, st, p, q, y) => ({ of, p: toWorld(st, ...p), q: toWorld(st, ...q), y }), rows = [
    ...plan.hall.gates.map(boxOf).map(([u0, u1, v0, v1]) => row(low, low, [u0, v0], [u1, v1], plan.mid)),
    ...plan.legs.filter((l) => l.gates !== undefined).map((l) => row(high, l.frame, [l.gates, -l.half], [l.gates, l.half], l.y)),
  ];
  const side = ([ax, az], [bx, bz], [x, z]) => Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax));
  // How many of them one walks through on a straight piece
  const through = (a, b) => rows.filter(({ p, q, y }) => Math.abs(a.y - y) < 1 && Math.abs(b.y - y) < 1 && side(p, q, [a.x, a.z]) * side(p, q, [b.x, b.z]) < 0 && side([a.x, a.z], [b.x, b.z], p) * side([a.x, a.z], [b.x, b.z], q) < 0).length;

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

  // Is somebody in the rooms of a station, and not on the way between the two? into: see walkTests()
  const inRooms = (part, st) => passage.home(part) === st && (part.leg === undefined || into.includes(part.id));

  test(`${name}: who only wants to come to the other station walks through, also from a train, and has arrived in its first room`, () => {
    for (const st of [low, high]) for (const at of ['platform', 'hall']) for (const whole of paid ? [false] : [false, true]) {
      const other = st === low ? high : low, q = passage.at.get(other === low ? 'w1' : own('f0')), walk = new Walk(...off(other, starts(other)[0], 26)), { guide, player, travel } = walk, how = `from the ${at} to ${st.name}${whole ? ', as a practice trip' : ''}`;
      if (at === 'hall') {
        player.place(q.x, q.y, q.z);
        travel.update(1 / 30);
      }
      // As the map asks for it with "Where I am". A practice trip also has the way out at its end.
      const [route] = planner.routes(guide.from(), { station: st.id }), last = { ...player };
      assert.deepEqual(route.legs.map((g) => g.kind), ['change'], how);
      if (whole) route.legs.push(planner.inOut(st, st, 'out').leg);
      let gone = 0, took = 0, left = 0;
      const { look } = walk;
      walk.look = function (dt) {
        look.call(this, dt);
        gone += through(last, player);
        took += Math.hypot(player.x - last.x, player.z - last.z) / 1.35 + Math.abs(player.y - last.y) * 1.6;
        Object.assign(last, player);
        ({ left } = guide);
      };
      walk.led(route, { whole });
      const { foot: { part } } = travel, where = `${how}, after ${walk.metres.toFixed(0)} m in ${part.id}`;
      assert.ok(guide.done && inRooms(part, st), `the guide ends ${where}: ${walk.said.at(-1)}`);
      assert.equal(guide.text, `You have arrived at ${st.name}`);
      assert.ok(left < 5, `still ${left.toFixed(0)} s to go one step before the end ${where}`);
      assert.equal(gone, paid ? 0 : 1, `rows of gates ${where}`); // out through those of the first station, but not in through the others
      assert.ok(walk.said.every((s) => !/undefined|null/.test(s)), walk.said.join(' | '));
      assert.ok(Math.abs(route.total - took) < 15 && Math.abs(route.metres - walk.metres) < 25, `the planner says ${route.total.toFixed(0)} s and ${route.metres.toFixed(0)} m ${how}, it is ${took.toFixed(0)} s and ${walk.metres.toFixed(0)} m`);
    }
  });

  test(`${name}: the time and the metres left are those of the way that is still to go`, () => {
    for (const st of [low, high]) {
      const { id, d } = trips.find((t) => here(t.id) === st), other = st === low ? high : low, goal = passage.goalOf(stop(id, d, st));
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
      // Only to the station, as the planner says, and in to one of its trains
      for (const start of [off(other, starts(other)[0], 26), ...aside]) for (const on of [false, true]) {
        const walk = new Walk(...start), { step } = walk, { guide, player } = walk, seen = [], from = guide.from(), mine = from.station === st.id;
        if (on && !mine) continue; // the way in belongs to the station somebody is in
        const legs = on ? [planner.inOut(st, st, 'in').leg] : mine ? [planner.changeLeg(other, st)] : planner.routes(from, { station: st.id })[0].legs;
        walk.step = function (...at) {
          const { x, y, z } = player, place = partOf(this.game), told = [guide.left, guide.metres];
          step.apply(this, at);
          // As the planner counts it: 1.35 m a second, and 1.6 s more for each metre up or down
          const flat = Math.hypot(player.x - x, player.z - z), high = Math.abs(player.y - y);
          seen.push({ place, told, took: [flat / 1.35 + high * 1.6, Math.hypot(flat, high)] });
        };
        walk.led({ legs, to: { station: on ? other.id : st.id }, end: { name: st.name }, total: 300 });
        const rest = [0, 0], wrong = [];
        for (const { place, told, took } of seen.reverse()) for (const k of [0, 1]) {
          rest[k] += took[k];
          if (Math.abs(told[k] - rest[k]) > 10 + rest[k] * 0.03) wrong.push(`${told[k].toFixed(0)} ${k ? 'm' : 's'} in ${place}, it is ${rest[k].toFixed(0)}`);
        }
        few(wrong, `wrong numbers from ${walk.parts[0]} ${start[1].toFixed(0)}, ${start[2].toFixed(1)} ${on ? 'to a train at' : 'to'} ${st.name}`);
      }
    }
  });

  test(`${name}: the game knows on which side of the ticket gates somebody is`, () => {
    const wrong = [];
    for (const part of passage.parts) for (const p of part.points) {
      if (p.id === 'others') continue; // no way leads on from there
      const way = passage.chain(p, 'low0'), n = way.slice(1).reduce((all, q, i) => all + through(way[i], q), 0), gates = passage.gates(part, p.x, p.z);
      // Of the raised hall it is not known where its gates stand, see the next but one test.
      if (part.side !== undefined ? gates !== null : (gates !== 'behind') !== (n % 2 === 1)) wrong.push(`${p.id} in ${part.id}, ${n} rows of gates before the platform: ${gates}`);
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
        const p = passage.at.get(s === low ? 'w1' : own('f0'));
        player.place(p.x, p.y, p.z);
        travel.update(1 / 30);
        guide.path = null;
        guide.update(1 / 30);
        const led = stations.list[guide.path?.exit?.station]?.st.name ?? s.name;
        assert.ok(guide.text.startsWith(`Leave ${led} by`), `led to an exit of ${led} from ${partOf(walk.game)}: ${guide.text}`);
      }
    }
  });

  test(`${name}: who walks over to the other station before they leave reads in the lesson by which exit they are led, and how far it is from there`, () => {
    for (const st of [low, high]) {
      const other = st === low ? high : low, { from } = trips.find((t) => here(t.id) === st), { sx: x, z: z0, sz: z = z0 } = stations.list[other.id].exits[0], shop = { x, z, name: `a shop near ${other.name}` };
      const [route] = planner.routes({ station: by(from).id }, shop, { trains: true }), k = route.legs.findLastIndex((g) => g.kind === 'ride') + 1, walk = new Walk(...off(other, starts(other)[0], 26)), { guide, player, travel } = walk;
      assert.equal(route.legs[k].from.station, other.id);
      // As it is right after the last ride of a practice trip
      Object.assign(guide, { route, whole: true });
      guide.go(k);
      for (const s of [other, st]) {
        const p = passage.at.get(s === low ? 'w1' : own('f0')), how = `from ${other.name}, now in the hall of ${s.name}`;
        player.place(p.x, p.y, p.z);
        travel.update(1 / 30);
        guide.update(1 / 30);
        const { exit: led } = guide.path, { name: letter } = network.stations[led.station].exits[led.exit], spot = planner.exits[led.station][led.exit], far = Math.hypot(spot.x - shop.x, spot.z - shop.z) * 1.3;
        const { legs, total } = guide.route, [out, street] = legs.slice(-2), step = lesson(network, guide.route).steps.at(-1);
        assert.deepEqual([led.station, guide.index, guide.leg.part], [s.id, k, 'out'], how);
        assert.deepEqual([out.to.station, out.to.exit, street.from.exit], [led.station, led.exit, led.exit], `the trip goes on from another exit ${how}`);
        assert.ok(step.text[0].startsWith(`Leave by exit ${letter} `), `${step.text[0]} It should be exit ${letter} ${how}`);
        assert.ok(Math.abs(street.metres - far) < 1, `${street.metres.toFixed(0)} m from there, it should be ${far.toFixed(0)} ${how}`);
        assert.ok(Math.abs(legs.reduce((sum, g) => sum + g.seconds, 0) - total) < 1e-6, how);
      }
      // To a shop right before one of the exits there they are led to that one, wherever the first station would have let them out.
      for (const [exit, { x, z }] of planner.exits[st.id].entries()) {
        const near = { x, z, name: `a shop before exit ${exit}` }, { exit: planned, leg: out } = planner.inOut(other, near, 'out');
        guide.route = planner.total(route, [...route.legs.slice(0, k), out, planner.street(planned, near)]);
        guide.path = null;
        guide.go(k);
        guide.update(1 / 30);
        assert.deepEqual(guide.path.exit, { station: st.id, exit }, `to ${near.name} of ${st.name}`);
      }
    }
  });

  // ---------- the lesson ----------

  // Notes for every picture which step the lesson shows, how many rows of gates lie behind them, and how far it is to those of the
  // station they walk to. before: so many legs of the route were done already
  const learning = (walk, route, st, before = 0) => {
    const { steps } = lesson(network, route), { look, player, travel, guide } = walk, last = { ...player }, seen = [];
    let gone = 0;
    walk.look = function (dt) {
      look.call(this, dt);
      gone += through(last, player);
      const { x, y, z } = Object.assign(last, player), { part } = travel.foot;
      const near = Math.min(...rows.filter((r) => r.of === st && Math.abs(r.y - y) < 1).map(({ p, q }) => Math.hypot((p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - z)));
      if (guide.route && !guide.done) seen.push({ part, gone, near, kind: steps[stepAt(network, steps, route, before + guide.index, guide.where())].kind });
    };
    return seen;
  };
  // The steps in their order, and those that do not fit: want() gives what there is to do at a place, or two steps where either will do.
  const taught = (seen, order, want, how) => {
    const kinds = seen.map((q) => q.kind).filter((kind, i, all) => kind !== all[i - 1]);
    assert.deepEqual(kinds, order, how);
    few(seen.filter((q) => ![want(q)].flat().includes(q.kind)).map((q) => `${q.kind} in ${q.part.id}, ${q.gone} rows of gates behind them and ${q.near.toFixed(0)} m to the next one`), `wrong steps ${how}`);
  };
  // Outside the gates people buy their token where they see the next ones, not sooner.
  const outside = ({ near }) => (near < 12 ? 'ticket' : near < 45 ? ['ticket', 'walk'] : 'walk');

  test(`${name}: on the way the lesson shows the step that fits to where they are`, () => {
    // As the coach does it: all the time, on a practice trip to a train and on one that ends at the other station
    let tried = 0;
    for (const { from, to, id } of trips) for (const ends of [false, true]) {
      const st = here(id), other = st === low ? high : low, mine = (g) => g.kind === 'change' && g.from.station === other.id && g.to.station === st.id;
      const route = planner.routes({ station: by(from).id }, { station: ends ? st.id : by(to).id }, { typical: true }).find((r) => r.legs.some(mine)), how = `from ${from} to ${ends ? st.name : to}`;
      if (!route) continue;
      const before = route.legs.findIndex(mine), walk = new Walk(...off(other, starts(other)[0], 26)), seen = learning(walk, route, st, before);
      // Where it ends in the street, up to a few metres behind the gates. Those of a raised station stand at the doors to the street.
      const enough = () => seen.filter((q) => (st === low ? q.gone : inRooms(q.part, st))).length > 60;
      walk.led({ ...route, legs: route.legs.slice(before) }, { whole: true, until: ends && paid ? enough : null });
      if (!paid) taught(seen, ends ? ['out', 'walk'] : ['out', 'walk', 'ticket', 'platform'], (q) => ['out', ends ? 'walk' : outside(q), 'platform'][q.gone], how);
      else if (!ends) taught(seen, ['change', 'platform'], (q) => (inRooms(q.part, st) ? 'platform' : 'change'), how);
      else taught(seen, st === low ? ['walk', 'out', 'walk'] : ['walk', 'out'], (q) => (inRooms(q.part, st) && !q.gone ? 'out' : 'walk'), how);
      tried++;
    }
    assert.ok(tried >= 4, `only ${tried} trips lead over this way`);
  });

  test(`${name}: who begins at a train of the other station does not have to buy a token behind the gates`, () => {
    // They got off at the wrong one of the two, or asked for the way there
    let tried = 0;
    for (const { to, id } of trips) {
      const st = here(id), other = st === low ? high : low, mine = ({ legs: [g] }) => g.kind === 'change' && g.to.station === st.id;
      const route = planner.routes({ station: other.id, platform: true }, { station: by(to).id }, { typical: true, max: 5 }).find(mine);
      if (!route) continue;
      const walk = new Walk(...off(other, starts(other)[0], 26)), seen = learning(walk, route, st);
      walk.led(route, { whole: true });
      if (paid) taught(seen, ['platform'], () => 'platform', `from ${other.name} to ${to}`);
      else taught(seen, ['walk', 'ticket', 'platform'], (q) => ['walk', outside(q), 'platform'][q.gone], `from ${other.name} to ${to}`);
      tried++;
    }
    assert.ok(tried >= 2, `only ${tried} trips begin with this way`);
  });

  if (paid) {
    test(`${name}: who walks on to the other station behind the same gates still has to go out through a gate`, () => {
      for (const st of [low, high]) {
        const other = st === low ? high : low, { from } = trips.find((t) => here(t.id) === st), exit = stations.list[other.id].exits[0], shop = { x: exit.sx, z: exit.sz, name: `a shop near ${other.name}` };
        const [route] = planner.routes({ station: by(from).id }, shop, { trains: true }), before = route.legs.findLastIndex((g) => g.kind === 'ride') + 1, how = `from ${from} to ${shop.name}, over to ${st.name}`;
        assert.equal(route.legs[before].from.station, other.id, how);
        const walk = new Walk(...off(other, starts(other)[0], 26)), { guide, player, travel } = walk, seen = learning(walk, route, st, before), goal = plan.platforms[st === low ? 0 : at][0];
        const clear = (p, { x, y, z } = player) => world.solids.clear(x, y + 0.5, z, p.x, p.y + 0.5, p.z) === 1;
        guide.start({ ...route, legs: route.legs.slice(before) }, { whole: true });
        for (const p of passage.chain(passage.first(travel.foot.part, goal, player.x, player.y, player.z, clear, clear), goal)) {
          while (!inRooms(travel.foot.part, st) && guide.away(p) > 0.4) {
            assert.ok(walk.seconds < 300, `stuck at ${walk.place}`);
            walk.step(p.x, p.z);
            guide.update(1 / 30);
          }
        }
        // From there on again as the guide says
        const enough = () => seen.filter((q) => (st === low ? q.gone : inRooms(q.part, st))).length > 60;
        while (!enough() && walk.seconds < 400) {
          walk.step(guide.target.x, guide.target.z);
          guide.update(1 / 30);
        }
        taught(seen, st === low ? ['out', 'walk'] : ['out'], (q) => (q.gone ? 'walk' : 'out'), how);
      }
    });
  }

  test(`${name}: in a hall without gates of its own it counts where they come from`, () => {
    const spot = passage.at.get(own('f0')), [st, u, v, y] = off(high, starts(high)[0], 26), [x, z] = toWorld(st, u, v), game = play(spot), { player, travel } = game;
    const side = (p) => {
      if (p) player.place(p.x, p.y, p.z);
      travel.update(1 / 30);
      return travel.foot.gates;
    };
    const platform = { x, y, z }, bridge = { x: spot.x, y: spot.y - 30, z: spot.z };
    assert.deepEqual([side(), side(platform), side(spot), side()], ['before', 'behind', 'behind', 'behind'], 'from the street, and from a train');
    assert.deepEqual([side(bridge), side(spot)], [null, 'before'], 'out in the street, and in again');
  });

  test(`${name}: in both halls one can skip the walk, but nobody is offered to go back to where they come from`, async () => {
    const hall = new Map([[low, passage.at.get('w1')], [high, passage.at.get(own('f0'))]]), others = network.hubs.get(low.hub).length > 2, walk = /^Skip the walk to the /;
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
      // From a hall with more ways one may go on to a third station.
      const back = game.travel.changes(stations.list[st.id]).find((q) => q.to.id === other.id).text;
      const on = (await offers(hall.get(st))).filter((text) => walk.test(text));
      assert.ok(!on.includes(back) && (st === low || !on.length), `${how}: back from ${partOf(game)}`);
      const [text, ...more] = await offers(hall.get(other)), where = partOf(game), direct = led || !others;
      assert.ok(!more.length && (direct ? walk.test(text) : text === 'Change to another line'), `${how}: ${text} in ${where}`);
      game.hints[0].run();
      await settled();
      if (!direct) assert.ok(game.asked[0].options.some((o) => walk.test(o.text)), `${how}: ${game.asked[0].options.map((o) => o.text).join(' | ')}`);
      if (!led) continue;
      await picture(game);
      game.guide.update(1 / 30);
      assert.deepEqual([partOf(game), game.dark, game.asked], [st === low ? 'platform' : own('upper'), 1, []], how);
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
      for (const [goal, d] of [[plan.platforms[passage.parts.find((p) => p.id === id).way][0], 1], [plan.platforms[0][0], -1]]) {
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
    for (const goal of Object.keys(trains).filter((g) => lists.some((s) => s.st === of(g)))) for (const to of plan.boards[goal].text.split('  ·  ')) seen[goal.startsWith('low') ? 0 : 1][to] = Number(plan.boards[goal].title.replace('Platform ', ''));
    // Where a line ends, no train goes to that name.
    const leaves = (f, to) => [low, high][f].stops.some(({ l, d, edge }) => edge !== 'last' && network.lines[l].ends[d] === to);
    assert.deepEqual(seen, numbers.map((list, f) => Object.fromEntries(Object.entries(list).filter(([to]) => leaves(f, to)))));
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

  test(`${name}: who comes faster than the stations are built still finds the rooms they get into or look down into`, () => {
    const game = play(passage.at.get(plan.goals.low[0])), stairs = passage.parts.filter((q) => q.deep && q.top !== undefined && q.exit === undefined), missing = [];
    // On the stairs that come up out of the ground it is the station above, at their head the one below.
    const places = stairs.flatMap((q) => {
      const long = (q.foot + q.head) / 2, [x, z] = toWorld(passage.frames[q.f], ...(q.along === 'u' ? [long, (q.v0 + q.v1) / 2] : [(q.u0 + q.u1) / 2, long]));
      return [['on', q, { x, y: passage.floor(q, x, z), z }, stations.list[passage.raised(q).id]], ['at the head of', q, q.points.reduce((p, o) => (o.y > p.y ? o : p)), lists[0]]];
    });
    assert.ok(places.length, 'no stairs come up out of the ground');
    for (const [how, { id }, { x, y, z }, other] of places) {
      const { inner } = other;
      let asked = null;
      stations.need = (s) => (asked = s);
      other.inner = null;
      try {
        game.player.place(x, y, z);
        game.travel.update(1 / 30);
      } finally {
        other.inner = inner;
        delete stations.need;
      }
      if (asked !== other) missing.push(`${other.name}, ${how} the ${id}`);
    }
    assert.deepEqual(missing, []);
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
  const ways = [...plan.goals.low.flatMap((id) => plan.platforms[at].map((goal) => [id, goal])), ...plan.platforms[at].flatMap((goal) => plan.goals[goal].map((id) => [id, 'low0']))];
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
