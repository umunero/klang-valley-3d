// Getting around by train: platform edges and doors, walking around inside a moving train,
// going down into underground stations and changing lines.

import { clamp, ease, smooth, turnTo } from '../core/math.js';
import { Hall } from '../stations/hall.js';
import { RATIO } from '../life/avatar-dress.js';
import { FLOOR, toWorld } from '../../shared/station.js';
import { CEIL, DECK, LOOKS, holdsOf, kindOf, layoutOf, seatsOf, waysOf } from './cars.js';
import { OnFoot } from './onfoot.js';
import { platformNo } from './passage.js';

const OPEN = 0.55; // doors this far open can be walked through
const MARGIN = 0.36; // distance people keep from the platform edge

export class Travel {
  constructor(game) {
    this.game = game;
    this.hall = new Hall(this); // between the street and the platforms, where a station has one
    this.foot = new OnFoot(game); // on the way to another station behind the same gates, where that is built
    this.at = null; // where in a station the player is
    this.inside = 0; // 1 is deep below the ground
    this.under = false; // here one hears the rooms below the street, not that itself
    this.room = null; // underground station the player is in
    this.from = null; // station of the platform they were on last, or behind whose gates they were put, as long as they are not back in the street
    this.joined = new Map(); // station -> the other ones behind the same gates or close by, see changes()
    this.offers = []; // those of them that are offered right now
    this.inView = null; // where the street and a hall are both there: which of them one sees, see inview.js
    this.hidden = []; // what is not in this picture, see unseen()
    game.limit = (x, z, player) => this.limit(x, z, player);
  }

  get ride() {
    return this.game.mode instanceof Ride ? this.game.mode : null;
  }

  // The station the player is in, on a platform or not. Null in the street and in a train.
  get station() {
    return this.ride ? null : this.at?.s ?? this.room ?? this.foot.station;
  }

  // ---------- on foot ----------

  update(dt) {
    const { game, foot } = this;
    const { player, stations, world, input } = game;
    if (game.mode) foot.clear();
    else this.room = foot.update(this.room);
    this.light(dt);
    if (game.mode) {
      if (game.busy || this.ride) return;
      this.at = null;
      game.view = null;
      return;
    }
    // In the dark too: else the camera of somebody who was put into the street sinks towards the ceiling they come from, metres below it.
    const at = (this.at = stations.locate(player.x, player.y, player.z));
    game.view = foot.look?.view ?? stations.view(player.x, player.y, player.z);
    if (game.view) game.view.sides = stations.sides(at, game.trains);
    if (game.busy) return;
    if (at?.on) this.from = at.s;
    else if (!this.station) this.from = null;
    if (!world.underground) {
      this.entrance();
      if (at?.hall) this.changeHint(at.s);
    } else if (this.room) this.lifts();
    if (foot.part || this.room) this.hall.pass();
    if (foot.part?.change) this.changeHint(foot.station);
    if (at?.on) {
      const near = this.nearEdge(at);
      if (near) {
        const wait = this.nextWait(near.edge);
        const train = game.trains.standing(near.edge);
        if (train && train.doors > OPEN) game.hint('use', `Get on${game.guide?.misses(train) ? ' the wrong train' : ''}, to ${this.bound(train)}`, () => this.board(near.edge, at.u));
        else if (wait > 25) game.hint('skip', 'Skip the wait', () => game.fade(() => (game.network.clock += Math.max(0, wait - 14))));
      }
      this.board ??= null;
    }
    void input;
  }

  // Where a train that stands here goes next. At the end of its line that is back to the other end.
  bound({ line, stop }) {
    return line.ends[stop.i === line.stops[stop.d].length - 1 ? 1 - stop.d : stop.d];
  }

  nextWait(edge) {
    return Math.min(...edge.stops.filter((q) => q.i < q.line.stops[q.d].length - 1).map((q) => this.game.network.waits(q, 1)[0]), Infinity);
  }

  // The platform edge somebody stands at, if they are close to it.
  nearEdge(at, reach = 3.2) {
    let best = null;
    for (const edge of at.edges) {
      if (!edge.stops.length) continue;
      const gap = edge.side < 0 ? at.v - edge.p.a(at.u) : edge.p.b(at.u) - at.v;
      if (gap < reach && (!best || gap < best.gap)) best = { edge, gap };
    }
    return best;
  }

  // Keeps people off the tracks, except through open train doors.
  limit(x, z, player) {
    const { at } = this;
    if (!at?.on) return { x, z };
    const { st } = at.s;
    const dx = x - st.x, dz = z - st.z;
    const u = dx * st.tx + dz * st.tz;
    let v = -dx * st.tz + dz * st.tx;
    for (const e of at.edges) {
      const gap = e.side < 0 ? v - e.p.a(u) : e.p.b(u) - v;
      if (gap > MARGIN || gap < -1.6 || Math.abs(u) > at.s.L.long + 0.5) continue;
      const train = this.game.trains.standing(e);
      const door = e.doors.some((d) => Math.abs(d - u) < 0.5);
      if (train && train.doors > OPEN && door) {
        if (gap < -0.15) this.enter = { edge: e, train, x, z };
        continue;
      }
      v = e.side < 0 ? e.p.a(u) + MARGIN : e.p.b(u) - MARGIN;
    }
    const [wx, wz] = toWorld(st, u, v);
    void player;
    return { x: wx, z: wz };
  }

  // Called after the player has moved: did they walk into a train?
  after() {
    const e = this.enter;
    this.enter = null;
    if (e && !this.game.mode) this.start(e.train, e.x, e.z);
  }

  board(edge, u) {
    const train = this.game.trains.standing(edge);
    if (!train) return;
    const door = edge.doors.reduce((a, d) => (Math.abs(d - u) < Math.abs(a - u) ? d : a));
    const v = edge.side < 0 ? edge.p.a(door) - 0.55 : edge.p.b(door) + 0.55;
    this.start(train, ...toWorld(edge.stops[0].station, door, v));
  }

  start(train, x, z) {
    const { game } = this;
    game.mode = new Ride(this, train.line, train.k, x, z);
    game.view = null; // another place when they get off
    this.room = null;
    game.sound?.play('step');
    game.onBoard?.(game.mode);
  }

  // From the train to the platform.
  leave(ride, x, z) {
    const { game } = this;
    const { stop } = ride.now;
    const s = game.stations.list[stop.station.id];
    game.mode = null;
    const { edge } = stop;
    game.player.place(x, edge.y + FLOOR, z, game.player.turn);
    this.room = s.kind === 'under' ? s : null;
    game.world.underground = s.kind === 'under';
    game.follow.now = Math.min(game.follow.now, 2.5 / RATIO);
    if (game.follow.first !== ride.wasFirst && ride.camera !== 1) game.follow.first = false;
    game.onAlight?.(s);
  }

  // ---------- underground stations ----------

  entrance() {
    const { game } = this;
    const { player, stations } = game;
    for (const s of stations.list) {
      if (s.kind !== 'under' || s.away > 0) continue;
      for (let i = 0; i < s.exits.length; i++) {
        const e = s.exits[i];
        if (e.stairs || player.y >= e.y - 1.7) continue; // stairs: one walks on down them, see OnFoot
        const dx = player.x - e.x, dz = player.z - e.z;
        if (dx * dx + dz * dz < 25) return this.goDown(s, i);
      }
    }
  }

  async goDown(s, exit) {
    const { game } = this;
    let level = 0;
    // In a hall the pictures come up where the machines and the gates stand, see Hall.pass().
    if (this.hall.of(s)) return this.hall.enter(s, exit);
    game.busy = true;
    await game.gates?.('in');
    if (s.st.stacked) level = await this.whichTrain(s);
    game.busy = false;
    if (level < 0) return this.goUp(s, 0);
    // A station whose hall comes with its own file can be entered before that file is there (src/transit/late.js): then straight to the platform.
    return game.fade(() => (s.passage?.plan.goals.both ? this.enterHall(s) : this.placeBelow(s, level)), s.name);
  }

  // The lesson shows what to do at a machine or at the gates of a station. Often there is nothing, and then nobody has to stand still.
  async show(way, station) {
    const { game } = this, shown = game.gates?.(way, station);
    if (!shown) return;
    game.busy = true;
    await shown;
    game.busy = false;
  }

  // Asks for one of the two platforms of a station by its trains. -1 for none.
  whichTrain(s) {
    return this.game.choose(`${s.name}: which train?`, [0, 1].map((k) => {
      const stops = s.edges.filter((e) => e.platform === k).flatMap((e) => e.stops), [{ line, d }] = stops;
      return { text: `To ${[...new Set(stops.map((q) => q.line.ends[q.d]))].join(' or ')}`, note: s.passage ? `Platform ${platformNo(s.st, d)}` : '', color: line.color };
    }));
  }

  // From the street into the hall above the platform, where the ways to all platforms begin.
  enterHall(s) {
    const { stations, world } = this.game;
    for (const { id } of s.passage.stations) stations.need(stations.list[id]);
    world.underground = true;
    this.room = s;
    this.inside = 1;
    this.foot.put(s.passage, 'both');
  }

  placeBelow(s, level = 0, k = 1) {
    const { game } = this;
    const { player, follow, stations, world } = game;
    stations.need(s);
    world.underground = true;
    this.room = s;
    this.inside = 1;
    const lift = s.lifts.find((l) => l.platform === level && l.k === k) ?? s.lifts[0];
    if (!lift) return this.foot.put(s.passage, s.passage.plan.platforms[0][level]); // a station with escalators of its own
    const [x, z] = toWorld(s.st, lift.x + lift.k * 1.4, lift.z);
    const turn = Math.atan2(s.st.tz * lift.k, s.st.tx * lift.k);
    player.place(x, s.st.y + lift.y, z, turn);
    follow.yaw = -turn - Math.PI / 2;
    follow.pitch = -0.1;
  }

  async goOut(s, i) {
    const { game } = this;
    game.busy = true;
    await game.gates?.('out');
    game.busy = false;
    return this.goUp(s, i);
  }

  goUp(s, i) {
    const { game } = this;
    return game.fade(() => {
      const e = s.exits[i] ?? s.exits[0];
      game.world.underground = false;
      this.room = null;
      this.inside = 0;
      game.player.place(e.sx, game.terrain.at(e.sx, e.sz), e.sz, e.out);
      game.follow.yaw = -e.out - Math.PI / 2;
      game.follow.pitch = -0.08;
    });
  }

  // Walking up the escalator leads to the street, the other platform or another line.
  lifts() {
    if (this.hall.update()) return;
    const { game } = this;
    const s = this.room;
    const { player } = game;
    if (s.passage) {
      // The escalator leads into a hall there. Only the stairs to the street go no further.
      if (!this.foot.leaving()) return;
      const { exit } = this.foot.part;
      if (exit !== undefined) this.goOut(s, exit);
      else this.whereTo(s, [], () => this.foot.put(s.passage, 'both'));
    } else if (!this.at || this.at.s !== s) {
      // on the escalator the player is above the platform level
      const base = (s.lifts ?? []).find((l) => {
        const [x, z] = toWorld(s.st, l.x - l.k * 4.5, l.z);
        return Math.hypot(player.x - x, player.z - z) < 7 && player.y > s.st.y + l.y + 0.85 && player.y < s.st.y + l.y + 7;
      });
      if (!base || player.y < s.st.y + base.y + 1.8) return;
      const more = [];
      if (s.st.stacked) {
        const other = 1 - base.platform;
        const q = s.edges.filter((e) => e.platform === other).flatMap((e) => e.stops)[0];
        more.push({ text: `Other platform, to ${q.line.ends[q.d]}`, color: q.line.color, go: () => game.fade(() => this.placeBelow(s, other)) });
      }
      this.whereTo(s, more, () => this.placeBelow(s, base.platform, base.k));
    }
  }

  // Asks where to go: to an exit, to more places, or to another line. back: what to do for none of them.
  async whereTo(s, more, back) {
    const { game } = this;
    const exits = s.exits.map((e, i) => ({ text: `Exit ${e.name}`, note: game.placeNear?.(e.sx, e.sz) ?? '', go: () => this.goOut(s, i) }));
    const options = [...exits, ...more, ...this.changes(s)];
    if (options.length === 1) return void options[0].go();
    game.busy = true;
    const i = await game.choose(`${s.name}: where to?`, options);
    game.busy = false;
    if (i < 0) return void back();
    options[i].go();
  }

  // Other stations that are joined to this one. walk: people can also walk there. In a hall it is asked at every
  // picture, so the list is only made once.
  changes(s) {
    const { game, joined } = this;
    let list = joined.get(s);
    if (list) return list;
    list = game.network.hubs.get(s.st.hub).filter((o) => o.id !== s.id).map((o) => {
      const to = game.stations.list[o.id];
      const line = to.lines[0], walk = !!s.passage?.joins(s.id, to.id);
      return { text: walk ? `Skip the walk to the ${shortNames(to.lines)}` : `Change to ${to.lines.map((l) => l.name).join(' and ')}`, note: to.name === s.name ? '' : to.name, color: line.color, walk, to, go: () => this.change(s, to) };
    });
    joined.set(s, list);
    return list;
  }

  // Skipping a walk helps where the guide leads to that line. Without a guide it helps everybody who has not
  // just come from there.
  helps(to) {
    const { guide } = this.game;
    return guide?.route && !guide.done ? guide.coming()?.station === to.id : this.from !== to;
  }

  changeHint(s) {
    const { game, offers } = this, { guide } = game, wait = guide?.route && !guide.done ? guide.coming() : null;
    let led = null;
    offers.length = 0; // the same list at every picture
    for (const o of this.changes(s)) {
      if (o.walk && !this.helps(o.to)) continue;
      offers.push(o);
      if (wait && o.to.id === wait.station) led ??= o;
    }
    // Whoever is led to one of these lines is only offered that one.
    const only = led ?? (offers.length === 1 ? offers[0] : null);
    if (only) return game.hint(only.walk ? 'skip' : 'use', only.text, () => only.go());
    if (offers.length) game.hint('use', 'Change to another line', () => this.pick([...offers]));
  }

  async pick(options) {
    const { game } = this;
    game.busy = true;
    const i = await game.choose('Change to', options);
    game.busy = false;
    if (i >= 0) options[i].go();
  }

  async change(from, to) {
    const { game } = this;
    game.busy = true;
    await game.gates?.('change');
    game.busy = false;
    if (to.kind === 'under') {
      const level = to.st.stacked ? await this.whichTrain(to) : 0;
      return game.fade(() => this.placeBelow(to, Math.max(0, level)), to.name);
    }
    const { passage } = to;
    let goal = null;
    if (passage) {
      // Where each platform has a hall of its own there is no way across to the other one.
      let level = game.guide?.platformAt(to.id);
      if (level === undefined && passage.plan.split) {
        game.busy = true;
        level = await this.whichTrain(to);
        game.busy = false;
        if (level < 0) return this.foot.put(passage, 'both');
      }
      goal = passage.plan.platforms[passage.stations.indexOf(to.st)][level ?? 0];
    }
    return game.fade(() => {
      const { st, L } = to;
      game.stations.need(to);
      game.world.underground = false;
      this.room = null;
      this.inside = 0;
      if (goal) return this.foot.put(passage, goal);
      this.from = to;
      const [x, z] = toWorld(st, 0, (L.v0 + L.v1) / 2);
      const turn = Math.atan2(st.tz, st.tx);
      game.player.place(x, st.y + L.hall.y, z, turn);
      game.follow.yaw = -turn - Math.PI / 2;
      game.follow.pitch = -0.1;
    }, to.name);
  }

  // ---------- light ----------

  // How dark it is around the player, and whether the city or the tunnels need to be drawn.
  light(dt) {
    const { game } = this;
    const { world, sky } = game;
    let want = this.room ? 1 : 0, deep = !!this.room, open = !this.room;
    const { ride, foot: { look, peek } } = this;
    if (look) ({ dark: want, deep, open } = look);
    else if (peek) deep = true;
    if (ride?.now.line) {
      const path = ride.line.paths[ride.now.d];
      const s = ride.now.s + (ride.car - (ride.line.cars - 1) / 2) * ride.line.carLen + ride.x;
      let away = Infinity, depth = 0; // metres to the next tunnel, 0 in one, and back to the daylight
      for (const [a, b] of path.tunnels) away = Math.min(away, Math.max(0, a - s, s - b));
      for (const [a, b] of path.dark) if (s >= a && s <= b) depth = Math.min(a < 60 ? Infinity : s - a, b > path.length - 60 ? Infinity : b - s);
      want = smooth(0, 45, depth);
      deep = away < 700;
      open = depth < 330;
      world.underground = !away && depth > 4;
    }
    this.inside = Math.abs(this.inside - want) < 0.002 ? want : ease(this.inside, want, 4, dt);
    sky.inside = this.inside;
    // On stairs that lead straight up to the street one hears that less and less on the way down, not all at once nothing.
    this.under = this.inside > 0.5 || (!!this.room && !look?.open);
    world.showDeep = deep;
    this.inView = (deep && open && this.foot.low?.inView) || null;
    world.surface.visible = open;
    sky.dome.visible = open;
    // Light that comes back from walls, floors and lamps where a roof hides the sky.
    const back = Math.max(this.inside * 0.75, ride && ride.camera < 2 ? 0.5 : 0, this.at || look ? 0.26 : 0);
    const glow = game.peopleMaterials.light;
    glow.value = Math.abs(back - glow.value) < 0.004 ? back : ease(glow.value, back, 6, dt);
  }

  // On stairs between the street and a hall: which groups are there, but not in the picture that this camera makes.
  unseen(camera) {
    const { inView, hidden, game: { world, sky, stations, tracks } } = this;
    hidden.length = 0;
    if (!inView) return hidden;
    camera.updateMatrixWorld(); // somebody may have moved it since the last step
    inView.look(camera);
    if (!inView.street) {
      this.hide(world.surface);
      this.hide(sky.dome);
    }
    if (!inView.hall) this.hide(stations.deep);
    if (!inView.rails) this.hide(tracks.deep);
    return hidden;
  }

  hide(group) {
    if (group.visible) this.hidden.push(group);
  }
}

// 'Ampang and Sri Petaling Lines', 'Kelana Jaya Line'
function shortNames(lines) {
  const names = lines.map((l) => l.name.replace(/^(LRT|MRT) /, ''));
  return names.length > 1 ? `${names.map((n) => n.replace(/ Line$/, '')).join(' and ')} Lines` : names[0];
}

// The player inside a train. Place and speed are measured in the car they stand in.
export class Ride {
  constructor(travel, line, k, x, z) {
    this.travel = travel;
    this.game = travel.game;
    this.line = line;
    this.k = k;
    this.now = this.game.network.train(line, k, {});
    this.d = this.now.d;
    this.pose = {};
    this.vx = this.vz = 0;
    this.camera = this.game.follow.first ? 1 : 0; // 0 behind the player, 1 eyes, 2 outside
    this.wasFirst = this.game.follow.first;
    this.sitting = null;
    this.aim = null; // where the view turns to by itself, measured in the car: 0 is its front, PI its back
    const { trains } = this.game;
    this.car = 0;
    let best = Infinity;
    for (let c = 0; c < line.cars; c++) {
      const q = trains.car(line, this.now, c);
      const d = Math.hypot(q.x - x, q.z - z);
      if (d < best) [best, this.car] = [d, c];
    }
    const q = trains.car(line, this.now, this.car, this.pose);
    const dx = x - q.x, dz = z - q.z;
    this.x = dx * q.c + dz * q.s;
    this.z = clamp(-dx * q.s + dz * q.c, -line.width / 2 + 0.25, line.width / 2 - 0.25);
    this.turn = q.turn;
    this.face = this.game.player.turn - q.turn;
    this.from = this.now.stop;
    this.look = LOOKS[kindOf(line.family, k)];
    this.doors = layoutOf(line).doors; // of one car
    const both = (of) => [of(line, false, this.look), of(line, true, this.look)]; // of a car in the middle, and of one at the end
    this.seats = both(seatsOf);
    this.holds = both(holdsOf);
    this.ways = both(waysOf);
    this.place = { x: 0, z: 0, face: 0 };
    this.past = 0; // on which side the camera goes past a pole in the aisle
    this.lz = NaN; // and how far from the middle it is
    if (!this.wasFirst) this.aim = (this.car - (line.cars - 1) / 2) * line.carLen + this.x > 0 ? Math.PI : 0;
  }

  // Metres to the middle of the nearest door, along the car.
  toDoor(x) {
    let least = Infinity;
    for (const d of this.doors) least = Math.min(least, Math.abs(d - x));
    return least;
  }

  // The first car has its nose the other way: its places are turned round.
  get turned() {
    return this.car === 0 ? -1 : 1;
  }

  // Of a car in the middle, or of one at the end.
  own(both) {
    return both[this.car === 0 || this.car === this.line.cars - 1 ? 1 : 0];
  }

  // How far from the middle people can stand at this place in the car.
  room(x, z) {
    const { line, now } = this, ways = this.own(this.ways), at = x * this.turned;
    const W = line.width / 2, door = this.toDoor(x);
    for (let i = 0; i < ways.narrow.length; i++) if (at > ways.narrow[i][0] && at < ways.narrow[i][1]) return ways.tight;
    if (door < 0.62) {
      const side = Math.sign(z) || 1;
      return now.stop && now.stop.side === side && now.doors > OPEN && door < 0.45 ? W + 1 : W - 0.42;
    }
    if (Math.abs(x) > line.carLen / 2 - 0.5) {
      const end = (x > 0 && this.car === line.cars - 1) || (x < 0 && this.car === 0);
      if (!end) return 0.34;
    }
    return ways.side;
  }

  ends() {
    const { line, look } = this;
    // The room of the first and the last car ends at the wall behind the nose (bulkhead() in noses.js, at carLen / 2 - nose + 0.02), and the desk in front of it is 0.3 m deep: stand 0.15 m before it.
    // A look without a wall of its own (front() in cars.js) keeps the old limit.
    const far = look.face ? line.carLen / 2 - look.nose - 0.45 : line.carLen / 2 - look.nose * 0.62 - 0.42;
    return [this.car === 0 ? -far : -Infinity, this.car === line.cars - 1 ? far : Infinity];
  }

  update(dt) {
    const { game, line } = this;
    const { input, player, follow, trains, network } = game;
    const t = network.train(line, this.k, this.now);
    if (t.d !== this.d) {
      // At the end of the line the train goes back the way it came.
      this.d = t.d;
      this.car = line.cars - 1 - this.car;
      this.x = -this.x;
      this.z = -this.z;
      this.vx = -this.vx;
      this.vz = -this.vz;
      this.aim = null;
      this.face += Math.PI;
      this.turn += Math.PI;
      if (this.sitting) {
        this.sitting.x *= -1;
        this.sitting.z *= -1;
        this.sitting.face += Math.PI;
      }
    }
    let q = trains.car(line, t, this.car, this.pose);
    follow.yaw -= turnTo(this.turn, q.turn);
    this.turn = q.turn;
    if (this.aim !== null) {
      const left = turnTo(follow.yaw, -q.turn - this.aim - Math.PI / 2);
      if (Math.abs(left) < 0.03 || Math.abs(input.look.x) + Math.abs(input.look.y) > 3) this.aim = null;
      else follow.yaw += left * (1 - Math.exp(-3.4 * dt));
    }

    // Walking
    const want = game.busy ? { x: 0, y: 0 } : input.move();
    const speed = Math.hypot(want.x, want.y);
    if (this.sitting && speed > 0.3) this.sitting = null;
    const top = speed < 0.05 || this.sitting ? 0 : input.holds('run') ? 3.4 : 1.7;
    let gx = 0, gz = 0;
    if (top) {
      const fx = -Math.sin(follow.yaw), fz = -Math.cos(follow.yaw);
      const wx = ((fx * want.y - fz * want.x) / speed) * top, wz = ((fz * want.y + fx * want.x) / speed) * top;
      gx = wx * q.c + wz * q.s;
      gz = -wx * q.s + wz * q.c;
      this.face += turnTo(this.face, Math.atan2(gz, gx)) * (1 - Math.exp(-11 * dt));
    }
    this.vx = ease(this.vx, gx, 11, dt);
    this.vz = ease(this.vz, gz, 11, dt);
    let nx = this.x + this.vx * dt, nz = this.z + this.vz * dt;
    if (!this.sitting) {
      // Round the poles in the aisle. Who walks straight at one goes past it.
      const { poles, clear } = this.own(this.ways);
      for (let i = 0; i < poles.length; i++) {
        const px = poles[i] * this.turned, d = Math.hypot(nx - px, nz);
        if (d >= clear) continue;
        const ox = d > 1e-3 ? (nx - px) / d : 0, oz = d > 1e-3 ? nz / d : 1, along = this.vz * ox - this.vx * oz, go = Math.hypot(this.vx, this.vz);
        const more = Math.max(0, 0.6 * go - Math.abs(along)) * dt * (along < 0 ? -1 : 1);
        nx = px + ox * clear - oz * more;
        nz = oz * clear + ox * more;
      }
    }
    const [lo, hi] = this.ends();
    nx = clamp(nx, lo, hi);
    const width = this.sitting ? Infinity : this.room(nx, nz); // seats are beside the aisle
    if (Math.abs(nz) > width) {
      if (Math.abs(this.z) <= this.room(this.x, nz) + 0.02 && Math.abs(nx - this.x) > 1e-5 && width < this.room(this.x, this.z) - 0.02) {
        // A narrower part ahead: slide towards the middle first.
        nx = this.x;
        nz = this.z - Math.sign(this.z) * Math.min(Math.abs(this.z), Math.abs(this.vx) * dt * 0.9);
      } else nz = Math.sign(nz) * Math.max(width, Math.abs(nz) - 4 * dt);
    }
    this.x = nx;
    this.z = nz;
    const half = line.carLen / 2;
    if (this.x > half && this.car < line.cars - 1) {
      this.car++;
      this.x -= line.carLen;
    } else if (this.x < -half && this.car > 0) {
      this.car--;
      this.x += line.carLen;
    }
    q = trains.car(line, t, this.car, this.pose);
    if (this.sitting) {
      this.x = ease(this.x, this.sitting.x, 9, dt);
      this.z = ease(this.z, this.sitting.z, 9, dt);
      this.face += turnTo(this.face, this.sitting.face) * (1 - Math.exp(-10 * dt));
    }

    // Where that is in the world
    player.x = q.x + q.c * this.x - q.s * this.z;
    player.z = q.z + q.s * this.x + q.c * this.z;
    player.y = q.y + DECK + Math.sin(q.slope) * this.x;
    player.turn = q.turn + this.face;
    player.gait(dt, (player.speed = Math.hypot(this.vx, this.vz)));
    player.sit = ease(player.sit, this.sitting ? 1 : 0, 9, dt);
    player.air = 0;
    this.reach(player);

    if (input.hit('view')) this.camera = (this.camera + 1) % 3;
    this.see(dt, q);

    // Out of the open door
    if (t.stop && t.doors > OPEN && this.z * t.stop.side > line.width / 2 + 0.08) return void this.travel.leave(this, player.x, player.z);
    this.hints(t);
  }

  // What the avatar can hold on to, seen from the body, x ahead and z to the right: the rail above, the nearest strap that hangs from it, and
  // the nearest pole. Which of them a hand gets to, rig.js knows.
  reach(player) {
    const { x, z, face, turned } = this, { straps, high, poles, rail: far } = this.own(this.holds);
    const c = Math.cos(face), s = Math.sin(face), rail = (z < 0 ? -far : far) - z;
    player.railX = rail * s;
    player.railZ = rail * c;
    let along = 99, least = Infinity;
    for (const at of straps) {
      const d = turned * at - x;
      if (Math.abs(d) < Math.abs(along)) along = d;
    }
    player.strapX = along * c + rail * s;
    player.strapY = high;
    player.strapZ = rail * c - along * s;
    for (let i = 0; i < poles.length; i += 2) {
      const dx = poles[i] - x, dz = poles[i + 1] - z, ahead = dx * c + dz * s, right = dz * c - dx * s, d = Math.hypot(ahead - 0.2, right);
      if (d >= least) continue;
      least = d;
      player.poleX = ahead;
      player.poleZ = right;
    }
  }

  // The nearest open door, as seen from inside.
  out() {
    const { now, line, game } = this;
    const { edge } = now.stop;
    const sign = now.stop.d ? -1 : 1;
    const u = sign * ((this.car - (line.cars - 1) / 2) * line.carLen + this.x);
    const door = edge.doors.reduce((a, d) => (Math.abs(d - u) < Math.abs(a - u) ? d : a));
    const v = edge.side < 0 ? edge.p.a(door) + 0.9 : edge.p.b(door) - 0.9;
    game.player.turn = Math.atan2(now.stop.station.tz, now.stop.station.tx) + (edge.side < 0 ? Math.PI / 2 : -Math.PI / 2);
    this.travel.leave(this, ...toWorld(now.stop.station, door, v));
  }

  hints(t) {
    const { game } = this;
    if (game.busy) return;
    if (t.stop && t.doors > OPEN) game.hint('use', `Get off${game.guide?.early(t.stop) ? ' too early,' : ''} at ${t.stop.station.name}`, () => this.out());
    else if (this.sitting) game.hint('use', 'Stand up', () => (this.sitting = null));
    else if (this.seat()) game.hint('use', 'Sit down', () => this.sit(this.seat()));
    const left = this.untilNext(t);
    if (left > 24) game.hint('skip', `Skip to ${this.nextStop(t).station.name}`, () => game.fade(() => this.skip(left - 9)));
  }

  nextStop(t = this.now) {
    if (!t.stop) return t.next;
    const list = this.line.stops[t.d];
    return list[Math.min(t.stop.i + 1, list.length - 1)];
  }

  // Seconds until the doors open at the next station.
  untilNext(t = this.now) {
    if (!t.stop) return t.left;
    const to = this.nextStop(t);
    if (to === t.stop) return 0;
    const legs = this.line.legs.find((g) => g.to === to);
    return t.left + (legs?.time ?? 0);
  }

  skip(seconds) {
    this.game.network.clock += seconds;
    this.game.time = (this.game.time + seconds / 60) % 1440;
  }

  // The seat beside the player, or null: on the side where they stand, or look to from the middle of the aisle.
  seat() {
    const { line, place, turned } = this, look = Math.sin(this.face);
    const side = Math.abs(this.z) >= 0.2 ? Math.sign(this.z) : Math.abs(look) > 0.7 ? Math.sign(look) : 0;
    if (!side || this.toDoor(this.x) < 1.1 || Math.abs(this.x) > line.carLen / 2 - 0.4) return null;
    // Not on somebody's lap. In a full car people make room for one more.
    const free = this.game.passersby?.freeSeat(this, side);
    if (free) return free;
    const seats = this.own(this.seats);
    let least = Infinity, best = null;
    for (let i = 0; i < seats.length; i++) {
      const at = seats[i], z = at.z * turned;
      if (z * side < 0) continue;
      const d = Math.abs(at.x * turned - this.x) + Math.abs(z - this.z) * 0.2; // of two seats side by side the one at the aisle
      if (d < least) [least, best] = [d, at];
    }
    if (!best || Math.abs(best.x * turned - this.x) > 0.53) return null; // some cars have no seats beside the driver's place
    place.x = best.x * turned;
    place.z = best.z * turned;
    place.face = best.face + (turned < 0 ? Math.PI : 0);
    return place;
  }

  // Sits down. The view turns to the player, seen from over the aisle, or through the eyes to the other side.
  sit(seat) {
    const { yaw } = this.game.follow, { c, s } = this.pose, side = Math.sign(seat.z), ahead = Math.cos(seat.face);
    this.sitting = { x: seat.x, z: seat.z, face: seat.face };
    if (this.camera === 1) this.aim = seat.face;
    else if (!this.camera) {
      // Forwards or backwards, whichever is closer. Near the end of the car away from it, or its wall is in the way. Who looks along the car is seen from ahead.
      const last = this.line.carLen / 2 - 2.5;
      const back = Math.abs(ahead) > 0.5 ? ahead > 0 : Math.abs(seat.x) > last ? seat.x < 0 : Math.sin(yaw) * c + Math.cos(yaw) * s > 0;
      this.aim = back ? Math.PI - side * 0.5 : side * 0.5;
    }
  }

  see(dt, q) {
    const { game, line } = this;
    const { follow, player, terrain, world } = game;
    const deep = game.travel.inside > 0.2 || world.underground;
    if (this.camera === 2 && !deep) {
      follow.first = false;
      player.visible = true;
      const far = clamp(follow.far * 4.4, 14, 70);
      const cp = Math.cos(follow.pitch), sp = Math.sin(follow.pitch);
      const c = game.camera;
      this.away = ease(this.away ?? far, far, 5, dt);
      c.rotation.set(follow.pitch, follow.yaw, 0, 'YXZ');
      const x = q.x + Math.sin(follow.yaw) * cp * this.away, z = q.z + Math.cos(follow.yaw) * cp * this.away;
      c.position.set(x, Math.max(q.y + 2.2 - sp * this.away, terrain.at(x, z) + 1.2), z);
      return;
    }
    const eyes = this.camera === 1;
    follow.first = eyes;
    player.visible = follow.sees(0.55);
    const high = 1.52 - (0.4 - 0.43 * (RATIO - 1)) * player.sit; // a seat is 0.43 m high, also for somebody smaller
    follow.update(dt, player.x, player.y, player.z, { height: high, max: 2.3, side: 0.25, roof: player.y + CEIL - DECK - 0.14 });
    if (eyes) return;
    // Keep the camera inside the car.
    const c = game.camera.position;
    const dx = c.x - q.x, dz = c.z - q.z;
    const W = line.width / 2 - 0.3;
    // Near the middle of the car there is more to see than close to the windows, or between the people who sit
    // there. It also stays away from the rails with the straps, which hang 0.5 m from the middle.
    let lz = clamp((-dx * q.s + dz * q.c) * 0.5, -0.24, 0.24), need = 0;
    let lx = dx * q.c + dz * q.s;
    const end = this.look.face ? line.carLen / 2 - this.look.nose - 0.15 : line.carLen / 2 - this.look.nose * 0.5; // before the wall behind the nose, as far as the camera can see without the nose inside
    if (this.car === line.cars - 1) lx = Math.min(lx, end);
    if (this.car === 0) lx = Math.max(lx, -end);
    // It goes past the poles in the aisle, too, on the side where it is.
    const { poles } = this.own(this.ways);
    for (let i = 0; i < poles.length; i++) need = Math.max(need, 0.34 * (1 - smooth(0, 0.9, Math.abs(lx - poles[i] * this.turned))));
    if (need < 0.02) this.past = 0;
    else {
      this.past ||= Math.sign(this.lz || lz || this.z) || 1;
      lz = this.past * Math.max(lz * this.past, need);
    }
    this.lz = lz = Number.isNaN(this.lz) ? lz : ease(this.lz, lz, 14, dt);
    c.x = q.x + q.c * lx - q.s * lz;
    c.z = q.z + q.s * lx + q.c * lz;
    if (Math.hypot(c.x - player.x, c.z - player.z) < 0.5 / RATIO) player.visible = false;
  }
}
