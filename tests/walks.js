// What every way on foot between two stations has to do, whatever it looks like. walkTests() makes the same tests for each place:
// it is walked with the guide and by nothing but the signs, from train to train and from the street.

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';
import { platformNo } from '../src/transit/passage.js';
import { signsOf } from './onway.js';
import { by, joined, line, network, planner, stations, stop, world } from './place.js';
import { above, below, partOf, picture, play, tight, walkerOf } from './walker.js';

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
        const walk = new Walk(...off(other, platform, u));
        walk.led(route);
        const { travel, parts, said } = walk;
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

  test(`${name}: from any corner of the way the guide leads to every platform`, () => {
    const ends = [...new Map(trips.map((t) => [`${t.id}${t.d}`, [t.d, t.id, t.to]])).values()], { walks, lost } = fromAnywhere(ends);
    assert.ok(walks > passage.parts.length * 3, `${walks} walks`);
    assert.deepEqual(lost, []);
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
