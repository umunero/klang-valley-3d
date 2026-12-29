// Leads the player along a route: says what to do next, where to walk and how long it still takes.
// It only looks at where the player is, so it copes with anything they do: on a wrong train, past
// their stop or off somewhere else it simply makes a new route from there.

import { behind, doorName } from '../../shared/doors.js';
import { bridgeName } from '../../shared/footways.js';
import { FLOOR, LANE, toWorld, stationLayout } from '../../shared/station.js';
import { clamp } from '../core/math.js';
import { inside, systemOf } from './lesson.js';
import { DETOUR, WALK, platformAt } from './planner.js';

const NEAR = 6; // metres from an entrance that count as being there
const AT_DOOR = 2.5; // metres from the door of a mall that count as being there
const BESIDE = 8; // metres beside the bridge to it: then they are somewhere else
const ARRIVED = 25; // metres from the destination that count as being there
const LOST = 180; // metres further from the next point than before: they walked away
const OFF = 30; // metres beside the way along the streets that still count as following it
const CLOSE = 14; // metres from a place where no way is needed
const COOL = 3; // seconds between two new routes
const SHOWN = 6; // seconds the arrival is shown
const LEFT = 3; // metres beside the way through a station, from there on they have left it
const PATIENCE = 4; // so many looks without getting closer to a point that is hidden, and the arrow leads around what hides it
const AHEAD = 9; // metres: what stands so near on the straight way is led around at once, before they walk against it or into the end of an escalator
const SLIM = 0.28; // metres: a little less than half of what a person needs in width
const NOTHING = {};
const LOOK = 0.25; // seconds between two looks around on the way through a station
const STOREY = 3; // metres up or down: from there on something is on another storey
const BEFORE = 2.2; // metres before the stairs of a station that belong to them: the way in begins there
const SLIP = 12; // seconds the guide says that this is the wrong train, or that they missed their stop
const GONE = 0.6; // metres past a ticket machine, from there on they go in without a ticket
const PAID = 1; // metres from it: whoever has one does not have to come nearer

const sells = (point) => point.tickets;

export class Guide {
  constructor(game, planner) {
    this.game = game;
    this.planner = planner;
    this.stops = new WeakMap(); // for each wait of a route, see stopsFor()
    this.stop();
  }

  // whole: leads out to the street at the end too, not only to the station.
  start(route, { whole = false } = {}) {
    this.stop(); // nothing of an old route stays
    this.whole = whole;
    this.route = this.upTo(route);
    this.cool = 0;
    // The places it leads to set out now.
    this.game.stations?.late?.want(new Set(this.route.legs.flatMap((g) => [g.station, g.from?.station, g.to?.station, ...(g.stations ?? [])])));
    this.go(0);
    this.update(0);
  }

  // As far as people are led. Who only wants to come to a station has arrived in it, see onFoot(): the way out at the end is not for
  // them, and its time does not count. On a practice trip it does, but not for those who come there on foot, outside the gates of its hall.
  upTo(route) {
    const { legs, to } = route, { network: { stations }, passages } = this.planner, goal = stations[to.station], last = legs.at(-2);
    if (!goal || !last || legs.at(-1).part !== 'out') return route;
    const way = passages.get(goal.id), before = last.kind === 'change' && (way ? !way.joins(last.from.station, goal.id) || !inside(stations[last.from.station], goal) : goal.kind !== 'under');
    return this.whole && !before ? route : this.planner.total(route, legs.slice(0, -1));
  }

  stop() {
    this.route = this.target = this.path = this.goal = this.end = this.way = this.stand = this.buys = null;
    this.index = this.left = this.metres = this.since = this.pause = this.look = this.slip = 0;
    this.text = this.next = '';
    this.done = this.drove = this.rode = false;
    this.right = this.missed = null;
  }

  update(dt) {
    if (!this.route) return;
    this.since += dt;
    if (this.done) {
      if (this.since > SHOWN) this.stop();
      return;
    }
    this.cool -= dt;
    this.pause -= dt;
    this.look -= dt;
    this.slip -= dt;
    const at = this.where();
    // Just out of a train, the game only knows the station again in the next step.
    const stepping = this.rode && !at.ride;
    this.rode = !!at.ride;
    if (stepping) return;
    if (at.car) this.drove = true;
    else if (!this.game.busy) {
      // They may be anywhere after a drive or a jump, so start afresh from there.
      if (this.drove && !at.ride) this.again(at);
      this.drove = false;
      this.follow(at);
    }
    if (this.done) return;
    this.describe(at);
    if (!this.game.busy) this.watch(at);
  }

  get leg() {
    return this.route.legs[this.index];
  }

  // Where the player is: in a train, a car, a station (on a platform or not) or the street.
  where() {
    const { travel, mode, player } = this.game;
    if (travel.ride) return { ride: travel.ride };
    if (mode) return { car: true };
    // On the way on foot to a joined station. Only its platforms count as platforms.
    const { part, passage } = travel.foot ?? {};
    if (part) {
      const on = part.platform === undefined ? null : travel.at;
      return { station: passage.home(part).id, platform: part.platform !== undefined, under: !!part.deep, level: part.platform, u: on?.u, edges: on?.edges, gates: travel.foot.gates, way: !passage.within(part), part, passage };
    }
    if (travel.room) {
      // In its hall they are not on the platform yet, but in the station: the way goes on by itself.
      const gates = travel.hall?.side?.() ?? undefined;
      return { station: travel.room.id, platform: true, under: true, hall: !!gates, gates, level: travel.at?.platform, u: travel.at?.u, edges: travel.at?.edges };
    }
    // The gates of a hall stand close behind its doors: who comes from a platform has them behind them.
    if (travel.at) return { station: travel.at.s.id, platform: !!travel.at.on, level: travel.at.platform, u: travel.at.u, v: travel.at.v, edges: travel.at.edges, gates: travel.from === travel.at.s ? 'behind' : 'before' };
    // exit: the one on whose bridge or stairs they stand, between the street and a hall above it. Whoever is led there stays on
    // them until they are out from between the walls, others come onto them with the first step.
    const { stations } = this.game, leg = this.route?.legs[this.index];
    const mine = leg?.part === 'out' ? leg.to : leg?.from, exit = stations?.descent?.(player.x, player.y, player.z, this.path ? 0.35 : -0.3, mine);
    // The landing that a footbridge begins at belongs to the stairs, too: then they go on over the bridge.
    return { street: true, exit: exit && mine?.bridge && mine.through === exit.name && mine.station === exit.station && this.onFootway(mine.station, mine.exit) >= 0 ? null : exit };
  }

  go(index) {
    this.index = index;
    this.since = 0;
    if (index >= this.route.legs.length) this.arrive();
  }

  arrive() {
    this.done = true;
    this.since = 0;
    this.index = this.route.legs.length - 1;
    const { end, legs } = this.route, { to } = legs[this.index], place = to?.door === undefined ? null : behind(this.doorOf(to), end);
    this.text = place?.on ? `You are at ${place.on}. Go on through the building to ${end.name}` : `You have arrived at ${end.name}`;
    this.next = '';
    this.target = null;
    this.left = this.metres = 0;
  }

  // Moves on to the next leg when this one is done.
  follow(at) {
    if (at.ride) return this.inTrain(at.ride);
    for (let n = 0; n < 4 && !this.done; n++) {
      const before = this.index;
      this.onFoot(at);
      if (this.index === before) break;
    }
  }

  onFoot(at) {
    const leg = this.leg;
    const next = () => this.go(this.index + 1);
    const wrongPlatform = (station) => at.platform && at.station !== station;
    // Being in the station they wanted to go to is enough, but not on the long way on foot that leads there. A practice trip goes on
    // to the street, but nobody goes in through the gates of a station for that who has come there outside them.
    const there = !at.way && this.route.to.station !== undefined && at.station === this.route.to.station;
    const enough = !this.whole || (leg.kind === 'change' && at.gates !== undefined && at.gates !== 'behind');
    if (there && enough && !this.route.legs.slice(this.index).some((g) => g.kind === 'ride')) this.arrive();
    else if (leg.kind === 'ride') {
      // They got out of the train.
      if (at.station === leg.stations[leg.stations.length - 1]) next();
      else this.again(at);
    } else if (leg.kind === 'wait') {
      if (wrongPlatform(leg.station)) this.again(at);
    } else if (leg.kind === 'change') {
      const here = !at.way && at.station === leg.to.station;
      const more = this.route.legs.slice(this.index).some((g) => g.kind === 'ride');
      // On a practice trip who is behind the gates goes out again, also where the route ends before them, see upTo().
      if (here && this.whole && at.gates === 'behind' && this.index === this.route.legs.length - 1) this.again(at);
      else if (here && (!more || (at.platform && this.rightPlatform(at)))) next();
    } else if (leg.part === 'in') {
      if (at.station === leg.to.station) {
        // Already on the way to the other station: no need to see the platform of this one first.
        const then = this.route.legs[this.index + 1];
        if (at.platform || (then?.kind === 'change' && at.passage && this.joined(at, then.to.station))) next();
      } else if (at.platform) this.again(at);
    } else if (leg.part === 'out' && leg.to.door !== undefined) {
      if (this.atMall(leg.to)) next();
      else if (at.street && this.bridgeAt(leg.to.station) < 0) this.again(at); // down in the street: from there another way
    } else if (leg.part === 'out') {
      if (at.street && !at.exit && this.low()) next();
    } else if (this.index === this.route.legs.length - 1) {
      const { way } = this, { to } = leg;
      // Into a mall there is no way: the end of the way is as close as one can get.
      const close = to.station !== undefined ? this.away(this.exit(to)) < NEAR
        : this.away(to) < ARRIVED || (way?.real && !way.open && this.goal && this.away(way.points[way.points.length - 1]) < NEAR);
      if (at.street && close) this.arrive();
    } else if (at.station === leg.to.station || this.joined(at, leg.to.station) || (at.street && this.away(this.exit(leg.to)) < NEAR)) {
      next();
    }
  }

  // The door that leads to a mall, see shared/doors.js.
  doorOf({ station, door }) {
    return this.planner.doors[station][door];
  }

  // At the end of the bridge or the tunnel, not below it.
  atMall(spot) {
    const door = this.doorOf(spot), { y } = this.game.player, hall = this.game.stations?.list[spot.station]?.own?.file.hall;
    if (this.away(door) > AT_DOOR) return false;
    return door.at ? Math.abs(y - this.planner.network.stations[spot.station].y - (hall?.y ?? 0)) < 1.5 : Math.abs(y - this.high(door.way.at(-1))) < 1.5;
  }

  // The height in the world of a point of a bridge.
  high([x, z, up]) {
    return this.ground(x, z).y + up;
  }

  // The number of the bridge from a station to a mall that they are on, or right beside at its height. Else -1.
  bridgeAt(station) {
    return this.planner.doors[station].findIndex((door) => !door.at && this.onBridge(door));
  }

  onBridge({ way }) {
    const { x, y, z } = this.game.player;
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1], b = way[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      if (Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < BESIDE && Math.abs(this.high(a) + (this.high(b) - this.high(a)) * t - y) < STOREY) return true;
    }
    return false;
  }

  // The next point on the way to it, from a platform, through the hall and over the bridge. Null below ground, see Hall.next().
  toMall(at, { station, door: i }) {
    const { stations } = this.game, s = stations?.list[station], door = this.planner.doors[station][i];
    if (!s || door.at) return null;
    const hall = !at.platform && at.u !== undefined, level = at.platform ? (at.level ?? 0) : (this.path?.level ?? 0);
    // On the bridge to another mall: back into the hall first.
    const on = at.street ? this.bridgeAt(station) : i, back = on < 0 || on === i || this.onBridge(door) ? null : this.planner.doors[station][on];
    const key = `mall ${station} ${i}${back ? ` ${on}` : ''}`, points = () => stations.toMall(s, door, hall ? null : level, at.u === undefined ? null : at, back);
    if (this.path?.key !== key && !points()) return null;
    const point = this.lead(key, points);
    this.path.level = level;
    return point;
  }

  // On a way on foot that leads to a station.
  joined(at, station) {
    return !!at.passage?.joins(at.station, station);
  }

  // Does the leg they are at lead over the ways on foot they are on, to one of the stations there? Who has taken the way to another station
  // than theirs is led back.
  over(at) {
    const { kind, part, station, from, to } = this.leg, goal = station ?? to?.station;
    if (part === 'out' || !at.passage) return false;
    return this.joined(at, goal) || (kind === 'wait' ? at.passage.joins(goal, goal) : kind === 'change' && at.passage.joins(from.station, goal));
  }

  // They were brought to another place at once, see places.js. watch() does not see that when another entrance is next from there.
  moved() {
    this.drove = true;
    this.cool = 0;
  }

  // A new route when they walk further and further away from where they should go.
  watch(at) {
    if (!this.target || this.far <= this.closest + LOST) return;
    this.again(at);
    this.describe(at);
  }

  inTrain(ride) {
    const { now, line } = ride;
    const k = this.route.legs.findIndex((g, i) => i >= this.index && g.kind === 'ride');
    const leg = this.route.legs[k];
    // Any train that still has the station to get off at ahead of it will do.
    const goal = leg?.stations[leg.stations.length - 1];
    const fits = leg && this.reaches(line, now.stop ?? now.next, goal, !!now.stop);
    if (!fits) {
      // Was it right until now? Then they only stayed in it for too long.
      const before = this.route, missed = this.right === ride ? this.stationName(goal) : null;
      this.again({ ride });
      if (this.route !== before) [this.slip, this.missed, this.right] = [SLIP, missed, null];
      return;
    }
    this.right = ride;
    if (k !== this.index) this.go(k);
  }

  // Does a train that stands at this stop, or comes to it next, still go to a station?
  reaches(line, stop, goal, stands = true) {
    if (stop.station.id === goal) return true;
    const turns = stands && this.turns(line, stop), d = turns ? 1 - stop.d : stop.d;
    return line.stops[d].some((q) => q.station.id === goal && (turns || q.i > stop.i));
  }

  // At the end of its line a train goes back, although for half of its stop it still counts as arriving.
  turns(line, stop) {
    return stop.i === line.stops[stop.d].length - 1;
  }

  // Where a route from the player has to start: in a train, in a station or out in the street.
  from(at = this.where()) {
    const { player } = this.game;
    if (at.ride) {
      const { now, line } = at.ride;
      const stop = now.stop ?? now.next;
      return { x: player.x, z: player.z, aboard: { line: line.index, d: now.d, i: stop.i, left: now.stop ? 0 : now.left } };
    }
    if (at.station !== undefined) return { station: at.station, platform: at.platform };
    return { x: player.x, z: player.z, name: 'Here' };
  }

  // Makes a new route from wherever the player is now.
  again(at) {
    if (this.cool > 0) return;
    this.cool = COOL;
    const [route] = this.planner.routes(this.from(at), this.route.to);
    if (!route) return;
    this.route = this.upTo(route);
    this.closest = Infinity;
    this.go(0);
  }

  // ---------- places ----------

  away(p) {
    const { player } = this.game;
    return Math.hypot(player.x - p.x, player.z - p.z);
  }

  // Down in the street, not on the stairs of a station.
  low() {
    const { terrain, player } = this.game;
    return !terrain || !(player.y > terrain.at(player.x, player.z) + 1.4);
  }

  ground(x, z) {
    return { x, z, y: this.game.terrain?.at(x, z) ?? 0 };
  }

  // Where a way into a station meets the street. The built station knows it exactly.
  exit(spot) {
    const e = this.game.stations?.list[spot.station]?.exits?.[spot.exit ?? 0];
    if (!e) return this.ground(spot.x, spot.z);
    if (this.planner.network.stations[spot.station].kind !== 'under') return this.ground(e.sx, e.sz);
    // Stairs going down are open at one end only: walk to that end first, then in.
    const mouth = this.ground(e.sx, e.sz);
    const stairs = e.stairs ?? { x: e.x, z: e.z, y: e.y };
    if (e.mouth) return this.sideways(e, mouth, stairs);
    return this.away(mouth) < 3 || this.away(stairs) < 4 ? stairs : mouth;
  }

  // An entrance with its opening in the long side: up the steps, in, then to the stairs.
  sideways({ x, y, z, a, way: [front, inside], mouth: { front: [u, v], w } }, foot, stairs) {
    const { player } = this.game, c = Math.cos(a), s = Math.sin(a), dx = player.x - x, dz = player.z - z, along = dx * c + dz * s, across = dz * c - dx * s;
    if (Math.abs(across) < w && along > u - 5 && along < 5) return stairs;
    if (player.y > y - 0.1 && Math.abs(across - v) < 1.2 && Math.abs(along - u) < 2.6) return Math.abs(along - u) < 1.4 ? inside : front;
    // On the steps, or in line with them. From beside them a low wall is in between: first to their foot.
    const off = Math.abs(across - v), far = Math.abs(along - u);
    if ((off < 0.3 && far < 6) || (off < 0.9 && far < 4 && player.y > this.ground(player.x, player.z).y + 0.12)) return front;
    return foot;
  }

  goalOf({ to }) {
    return to.station === undefined ? this.ground(to.x, to.z) : this.exit(to);
  }

  // On the last piece down to the street the way from there on is looked for already. foot: where it begins, exit: whose stairs.
  ahead(foot, exit) {
    const { path, way } = this, leg = this.route.legs[this.leg.part === 'out' ? this.index + 1 : this.index];
    if (leg?.part !== 'street' || path.i < path.points.length - 1 || !this.game.world?.findWay) return;
    const goal = this.goalOf(leg);
    if (!way || Math.hypot(way.goal.x - goal.x, way.goal.z - goal.z) > 5) this.seek(goal, leg.to.station, foot, exit);
  }

  // Out in the street: along roads and paths to a place, or to a station by the entrance with the shortest
  // way. The way is looked for in the background; until it is there, and where there is none, straight
  // towards the place.
  along(goal, station) {
    const { world } = this.game;
    if (!world?.findWay) return goal;
    this.goal = goal;
    if (this.way && Math.hypot(this.way.goal.x - goal.x, this.way.goal.z - goal.z) > 5) this.way = null;
    const { way } = this;
    if (way) this.step(way, goal);
    if (way ? way.off > OFF || way.lost || this.changed(way) : this.away(goal) > CLOSE) this.seek(goal, station);
    if (!way) return goal;
    const next = way.points[way.i];
    // Nothing leads on from here: at least show where it is, and go on doing so while they walk towards it.
    if (!way.open && way.i === way.points.length - 1 && this.away(next) < NEAR) way.over = true;
    return way.over ? goal : next;
  }

  // Stations and landmarks are only built when somebody comes close, and may stand in the way.
  changed(way) {
    const { solids } = this.game.world;
    if (way.version === solids.version) return false;
    const rest = way.points.slice(way.i - 1), x = rest.map((p) => p.x), z = rest.map((p) => p.z);
    if (solids.news(way.version, Math.min(...x) - 10, Math.min(...z) - 10, Math.max(...x) + 10, Math.max(...z) + 10)) return true;
    way.version = solids.version;
    return false;
  }

  seek(goal, station, from = this.game.player, exit = null) {
    if (this.seeking || this.pause > 0) return;
    const { world } = this.game, { version } = world.solids;
    const ways = station === undefined ? null : this.entrances(station), spots = ways?.map((exit) => this.planner.exits[station][exit]), doors = spots ? spots.map((e, i) => this.exit({ ...e, station, exit: ways[i] })) : [goal];
    const points = [{ x: from.x, z: from.z, y: from.y }];
    this.seeking = true;
    this.pause = 3;
    // To the foot of a footbridge the way over it counts, too.
    world.findWay(from, doors.map((d, i) => (spots?.[i].more ? { ...d, more: spots[i].more } : d))).then((found) => {
      this.seeking = false;
      // Their first way to this place: from now on its real length counts, not the straight line.
      if (!this.way) this.closest = Infinity;
      if (found) goal = doors[found.goal];
      if (found && station !== undefined) this.enter(station, ways[found.goal]);
      const list = found?.points ?? [], open = found?.open ?? true;
      for (let i = 0; i < list.length; i += 3) {
        const [x, z, y] = list.subarray(i, i + 3);
        // Footbridges are narrow: there each point has to be met.
        points.push({ x, z, y, near: y > this.ground(x, z).y + 0.2 ? 1 : 3.5 });
      }
      for (let i = 1; i < points.length - 1; i++) if (points[i + 1].near === 1) points[i].near = 1;
      if (open) points.push(goal);
      const corner = exit && this.corner(exit, points[1]);
      if (corner) points.splice(1, 0, corner);
      let left = 0;
      for (let i = points.length - 1; i >= 0; i--) {
        if (i < points.length - 1) left += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z);
        points[i].left = left;
      }
      this.way = { goal, station, exit: ways?.[found?.goal], points, i: 1, off: 0, left, real: !!found, open, version };
      if (!exit) this.step(this.way, goal); // else they are still on their way to its first point
    });
  }

  // Between the foot of the stairs of an exit and a place beside or behind them stands their wall: the point to get around its
  // end, or null.
  corner({ sx, sz, out, mouth }, { x, z }) {
    // Where the opening is in the long side, only the side away from the house is free. The house is at the left of who comes out there.
    const c = Math.cos(out), s = Math.sin(out), dx = x - sx, dz = z - sz, side = mouth ? 1 : Math.sign(dz * c - dx * s) || 1;
    if (dx * c + dz * s > -1) return null;
    return { ...this.ground(sx - c * 0.5 - s * side * (mouth ? 1.9 : 2.6), sz - s * 0.5 + c * side * (mouth ? 1.9 : 2.6)), near: 0.6, low: true };
  }

  // The entrances worth walking to. Where each platform has a hall of its own, the other ones lead astray.
  entrances(station) {
    const all = this.planner.exits[station].map((_, i) => i), passage = this.planner.passages.get(station), wait = this.coming();
    if (!passage || wait?.station !== station) return all;
    const stop = this.stopsFor(wait)[0], good = all.filter((i) => passage.suits(stop.station, i, stop));
    return good.length ? good : all;
  }

  // Another entrance than planned has the shorter way.
  enter(station, exit) {
    const { route } = this, k = route?.legs[this.index]?.part === 'out' ? this.index + 1 : this.index, leg = route?.legs[k];
    if (leg?.part !== 'street' || leg.to.station !== station || leg.to.exit === exit) return;
    const spot = { ...leg.to, bridge: undefined, ...this.planner.exitSpot(this.planner.network.stations[station], exit) };
    this.route = { ...route, legs: route.legs.map((g, i) => (i === k ? { ...g, to: spot } : i === k + 1 && g.part === 'in' ? { ...g, from: spot } : g)) };
  }

  // They go out by another exit than planned: the rest of the trip begins there. The lesson, the map and the bar at the top show the route.
  leave({ station, exit }) {
    const { leg, route: { legs }, planner, index } = this, next = legs[index + 1];
    if (leg.part !== 'out' || (leg.to.station === station && leg.to.exit === exit)) return;
    const { exit: spot, leg: out } = planner.inOut(planner.network.stations[station], null, 'out', planner.exitSpot(planner.network.stations[station], exit));
    this.route = planner.total(this.route, [...legs.slice(0, index), out, ...(next?.part === 'street' ? [planner.street(spot, next.to)] : [])]);
  }

  // The entrance to go back in from the street: the one the way leads to, or the closest.
  gate(station) {
    const { way, planner } = this, on = this.onFootway(station);
    if (on >= 0) return on;
    return way?.station === station && way.exit !== undefined ? way.exit : planner.nearestExit(planner.network.stations[station], this.game.player).exit;
  }

  // The number of the exit of a station on whose footbridge they stand, or -1. only: this one or none. Without it only those high over the street.
  onFootway(station, only) {
    const { stations, player: { x, y, z } } = this.game, s = stations?.list[station];
    return s?.st.footways?.length && stations.onFootway && (only !== undefined || !this.low()) ? stations.onFootway(s, x, y, z, only) : -1;
  }

  // Finds out where on the way they are. i: the point to walk to next, off: metres beside the way,
  // left: metres still to go.
  step(way, goal) {
    const { points } = way, { player } = this.game, last = points.length - 1;
    // The entrance is only known exactly when the station is built.
    if (way.open && points[last] !== goal) points[last] = Object.assign(goal, { left: 0 });
    way.off = Infinity;
    let next = way.i, least = Infinity;
    for (let i = Math.max(1, way.i - 1); i <= Math.min(last, way.i + 3); i++) {
      const a = points[i - 1], b = points[i], dx = b.x - a.x, dz = b.z - a.z;
      const t = clamp(((player.x - a.x) * dx + (player.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      // Under a bridge they are not on it.
      const lost = Math.abs(a.y + (b.y - a.y) * t - player.y) > 2;
      const off = Math.hypot(a.x + dx * t - player.x, a.z + dz * t - player.z) + (lost ? 3 : 0);
      // Just around a corner the piece before it is still closer: only somebody who really goes back is led there again.
      const rank = i < way.i ? off + 4 : off;
      if (rank < least - 0.1) {
        least = rank;
        way.off = off;
        way.lost = lost;
        way.left = a.left + (b.left - a.left) * t;
        next = i;
      }
    }
    while (next < last && this.passed(points[next], points[next + 1])) next++;
    way.i = next;
    if (!way.real) way.off = 0; // there is no way: nothing to come off
  }

  // Is a point of the way in the street reached, so that the next one can be shown? Only when they can walk on to that one: around
  // a corner they first have to come to the point.
  passed(p, to) {
    const away = this.away(p);
    if (away >= p.near || Math.abs(p.y - this.game.player.y) > 2) return false;
    if (away < 1 || this.free(to, 40)) return true;
    // Something stands on the point itself: then the first metres are enough.
    return !this.free(p, 5) && this.free(to, 5);
  }

  // Can they walk straight to a point, or at least so many metres towards it?
  free(p, metres) {
    const { player: { x, y, z }, world: { solids } } = this.game, k = Math.min(1, metres / (this.away(p) || 1)), x1 = x + (p.x - x) * k, y1 = y + (p.y - y) * k, z1 = z + (p.z - z) * k;
    // Not over the water. Some walls end below the chest, others begin above the knees.
    return solids.dry(x, z, x1, z1) === 1 && solids.sweep(x, y + 0.6, z, x1, y1 + 0.6, z1, 0.3) === 1 && solids.sweep(x, y + 1.5, z, x1, y1 + 1.5, z1, 0.3) === 1;
  }

  // The stop of a waiting leg at its station, for each line that will do. Asked at every picture, so it is only looked
  // up once for each wait.
  stopsFor(wait) {
    let stops = this.stops.get(wait);
    if (!stops) {
      stops = (wait.any ?? [wait]).map((c) => this.planner.network.lines[c.line].stops[c.d].find((q) => q.station.id === wait.station)).filter(Boolean);
      this.stops.set(wait, stops);
    }
    return stops;
  }

  // The wait this leg leads up to.
  coming() {
    const { legs } = this.route;
    for (let i = this.index; i < legs.length; i++) if (legs[i].kind === 'wait') return legs[i];
    return undefined;
  }

  // The platform of a station they have to get to next, if there is a route.
  platformAt(station) {
    const wait = this.route && !this.done ? this.coming() : null;
    return wait?.station === station ? this.stopsFor(wait)[0]?.edge?.platform : undefined;
  }

  rightPlatform(at) {
    const wait = this.coming();
    if (!wait || !at.edges || at.station !== wait.station) return true;
    return this.stopsFor(wait).some((want) => at.edges.some((e) => e.stops.some((q) => q.line.index === want.line.index && q.d === want.d)));
  }

  // Where to stand for the next train: at the nearest door once they are on the platform and off its stairs, so that
  // the way there never leads into the stairs or the escalator.
  platform(station, at) {
    const wait = this.coming();
    const stop = wait && wait.station === station ? this.stopsFor(wait)[0] : null;
    if (stop && at?.platform && at.station === station && at.u !== undefined) {
      const { stations } = this.game;
      return stations?.head?.(stations.list[station], at) ?? this.door(stop, at.u);
    }
    if (stop) return platformAt(stop);
    const st = this.planner.network.stations[station];
    return { x: st.x, z: st.z, y: st.y };
  }

  // The train door nearest to a place along the platform, a step away from the edge. Coming off the
  // stairs, the handrail can be in between: then the nearest one with nothing in the way. They look around
  // a few times a second, or when they have gone on.
  door(stop, u) {
    const { stand } = this;
    if (stand?.stop === stop && this.look > 0 && Math.abs(stand.u - u) < 0.6) return stand.spot;
    this.look = LOOK;
    const { edge, station } = stop, { player, world } = this.game;
    const doors = [...edge.doors].sort((a, b) => Math.abs(a - u) - Math.abs(b - u)), y = player.y + 0.6;
    let first = null;
    for (const door of doors) {
      const [x, z] = toWorld(station, door, edge.side < 0 ? edge.p.a(door) + 1.2 : edge.p.b(door) - 1.2);
      const spot = { x, z, y: edge.y + FLOOR };
      first ??= spot;
      if (world?.solids && world.solids.clear(player.x, y, player.z, x, y, z) !== 1) continue;
      this.stand = { stop, u, spot, by: null };
      return spot;
    }
    this.stand = { stop, u, spot: first, by: undefined }; // none can be seen, see around()
    return first;
  }

  // Leads along points: gives the next one. They may run ahead or take a short cut, but are only sent back when they have
  // left the way: points can be closer to each other than people come to them. low: they are not
  // up yet, only the points marked so are for them.
  lead(key, points, low = false) {
    const begun = this.path?.key === key && !(low && !this.path.points[this.path.i].low);
    if (!begun) this.path = { key, points: points(), i: 0 };
    const { path } = this;
    let off = begun ? this.beside(path.points, path.i) : Infinity, from = path.i + 1;
    if (off > LEFT) {
      // Somewhere else on a platform, other stairs can be better.
      if (begun && points && this.look <= 0) {
        path.points = points();
        this.look = LOOK;
      }
      off = Infinity;
      from = 0;
    }
    // On a practice trip they buy their ticket first. But the gates are open: whoever goes on into them is led on.
    const { points: list } = path, owes = this.game.unpaid?.(), shop = owes ? list.findIndex(sells) : -1;
    // Before the gates nothing behind the lane counts: stairs can be closer than the machine, but there are the railings in between.
    const gate = off < Infinity || list[0].tickets ? list.findIndex(sells) : -1, end = gate >= path.i ? Math.min(gate + 2, list.length) : list.length;
    for (let i = from; i < end && (!low || list[i].low); i++) {
      const d = this.beside(list, i);
      if (d >= off - (path.i <= shop && i > shop ? GONE : 0.1)) continue;
      path.i = i;
      off = d;
    }
    while (path.i < list.length - 1 && path.i !== shop && this.beside(list, path.i, path.i) < (owes === false && list[path.i].tickets ? PAID : list[path.i].near)) path.i++;
    path.rest = 0;
    for (let i = path.i + 1; i < list.length; i++) path.rest += Math.hypot(list[i].x - list[i - 1].x, list[i].z - list[i - 1].z);
    return list[path.i];
  }

  // How far the player is from the piece of a way that ends at point i, or from that point alone. To another storey it is so far that the
  // stairs at the other end of the platform are closer than the hall below the player's feet.
  beside(points, i, from = Math.max(i - 1, 0)) {
    const { player } = this.game, a = points[from], b = points[i], dx = b.x - a.x, dz = b.z - a.z;
    const t = clamp(((player.x - a.x) * dx + (player.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1), y = a.y + (b.y - a.y) * t;
    const high = Math.abs(y - (player.y ?? y));
    return Math.hypot(a.x + dx * t - player.x, a.z + dz * t - player.z) + high * (high > STOREY ? 100 : 2);
  }

  // Does the way into this station lead past a ticket machine? Not where they only walk on through it to the train of another one, and not where
  // they change trains behind the same gates. The way is made once, and somebody can get a ticket or begin a new trip after that: whether they
  // still have to buy one, shop() and lead() ask at every picture.
  pays(station) {
    const { kind, from, to } = this.leg, { stations } = this.planner.network, wait = this.coming(), same = (a, b) => inside(stations[a], stations[b]);
    return !!wait && same(station, wait.station) && !(kind === 'change' && same(from.station, to.station));
  }

  // The ticket machine that is still ahead of them on their way in, or null: also when they have a ticket already.
  shop() {
    const { path } = this;
    if (path && this.game.unpaid?.() !== false) for (let i = path.i; i < path.points.length; i++) if (path.points[i].tickets) return path.points[i];
    return null;
  }

  // In a hall that belongs to a way on foot, before the gates: on along the way they came in by, as far as the ticket machine. Else null.
  toShop() {
    if (!this.shop()) return null;
    const point = this.lead(this.path.key);
    return this.shop() ? point : null;
  }

  // The same for somebody who starts the guide there, between a door and its gates: they have no way yet. Else null.
  startShop(at) {
    const { station, part, passage } = at, { stations, player } = this.game, s = stations?.list[station];
    if (this.path || !s || s.kind === 'under' || part.deep || !this.pays(station) || Math.abs(player.y - s.st.y - s.L.hall.y) > 0.5) return null;
    const { st } = s, dx = player.x - st.x, dz = player.z - st.z, shop = stations.shop(s, { u: dx * st.tx + dz * st.tz, v: dz * st.tx - dx * st.tz });
    if (!shop) return null;
    // Behind the gates walkOn() goes on. Until then these points are for the arrows on the floor and the metres that are left.
    const goal = this.inside(at), { x, y, z } = shop.points[1], rest = passage.chain(passage.first(part, goal, x, y, z), goal);
    return this.lead(`shop ${station}`, () => [...shop.points, ...rest.map((p) => ({ x: p.x, y: p.y, z: p.z, near: 1.2 }))]);
  }

  // Where the ways on foot through joined stations have to lead: a platform or a way out.
  inside(at) {
    const { leg } = this, { passage, part } = at, station = leg.station ?? leg.to?.station;
    if (this.over(at)) {
      const wait = this.coming(), stop = wait?.station === station ? this.stopsFor(wait)[0] : null;
      return stop ? passage.goalOf(stop) : passage.plan.platforms[passage.stations.findIndex((st) => st.id === station)][0];
    }
    // To a line that no way on foot leads to yet: to the place where one can change to it.
    if (leg.kind === 'change' && passage.plan.goals.others) return 'others';
    // In the glass house of an entrance, or on the escalator up to it: out by its door. Back down and through the gates to another one it is never shorter.
    if (part.top !== undefined && (part.runs === 1 || part.id === 'house')) return `o${part.exit}`;
    const { player } = this.game, path = this.path?.rooms === passage ? this.path : null; // not one of another place
    if (path && !part.deep && part.platform === undefined && part.side === undefined) return path.goal;
    // Once they are on the way to an exit of this station, it stays that one. Else it is the planned one, if there is no much shorter way
    // out, and at the other station the best one for the place in the street.
    if (path?.exit?.station === at.station) return path.goal;
    const next = this.route.legs[this.index + 1], to = next?.part === 'street' && leg.to.station !== at.station ? next.to : leg.to;
    // To a place beyond a footbridge: the foot of that.
    const st = passage.home(part), best = to?.exit === undefined && to ? this.planner.nearestExit(st, to) : null;
    return passage.exitFor(part, player.x, player.y, player.z, best?.bridge ? best : to);
  }

  // The next point on that way, or null on the platform it leads to. goal: 'shop' for a ticket machine first, see Hall.shop().
  walkOn(at, goal = this.inside(at)) {
    const { passage, part } = at;
    if (part.platform !== undefined && passage.plan.platforms[part.f][part.platform] === goal) return this.around(at);
    const { player, world } = this.game, { path } = this;
    if (path?.goal === goal && path.part === part && this.look > 0 && !this.reached(path.points[0])) return this.walkLeft(path);
    this.look = LOOK;
    const open = (p, from) => world.solids.clear(from.x, from.y + 0.5, from.z, p.x, p.y + 0.5, p.z) === 1;
    // On stairs with a handrail in the middle it does not matter on which side of it a point is: they walk on where they are.
    const clear = world?.solids ? (p, from = player) => open(p, from) || (!!part.split && part.points.includes(p) && open(passage.other(part, p), from)) : null;
    const way = passage.to(goal), seen = passage.first(part, goal, player.x, player.y, player.z, clear, clear);
    let first = seen, step = null; // step: a place beside what hides the point
    if (clear && path?.goal === goal && path.rooms === passage && this.keeps(path, seen, part, clear)) {
      const stuck = path.tries > PATIENCE;
      if (stuck || this.blocked(path.first)) step = this.aslant(part, path.first, path.step);
      if (step || !stuck) first = path.first;
    }
    // across: this point on their side of the handrail
    const across = clear && part.split && way.next[first.i] >= 0 && !open(first, player) ? passage.other(part, first) : null;
    if (path?.goal !== goal || path.points[0] !== first || step || path.across !== !!across) {
      const points = passage.chain(first, goal), to = passage.exitOf(goal), exit = to && to.station !== passage.stations[0].id ? this.game.stations?.list[to.station]?.exits[to.exit] : null;
      if (exit) points.push({ ...this.ground(exit.sx, exit.sz), near: 1.2 });
      const lefts = points.map((p) => way.metres[p.i] ?? 0), beside = across ?? (clear && passage.aside(part, first, goal, player.x, player.y, player.z, clear)), next = points[1];
      const { close, tries } = path?.first === first ? path : NOTHING;
      this.path = { key: `foot ${goal}`, goal, points, lefts, first, rooms: passage, i: 0, seconds: way.seconds[first.i], exit: to };
      if (to) this.leave(to);
      // The first point lies behind them then: what counts is the way from beside it to the second one.
      if (beside) {
        points[0] = beside;
        lefts[0] = lefts[1] + Math.hypot(next.x - beside.x, next.y - beside.y, next.z - beside.z);
        this.path.seconds = way.seconds[next.i] + passage.time(beside, next);
      }
      if (step) {
        points.unshift(step);
        lefts.unshift(lefts[0] + Math.hypot(first.x - step.x, first.y - step.y, first.z - step.z));
        this.path.seconds += passage.time(step, first);
      }
      Object.assign(this.path, { close, tries, step, across: !!across });
      if (goal === 'shop') this.path.seconds += this.beyond(at, points[points.length - 1]);
      // Only to the station, not to a train: they have arrived where its rooms begin, and what comes after that does not count.
      if (this.over(at) && this.leg.part !== 'in' && !this.coming()) {
        const own = (p) => p.home?.id === this.leg.to.station, end = part.points.find(own) ?? points.find(own);
        this.path.seconds -= way.seconds[end.i];
        for (let i = 0; i < lefts.length; i++) lefts[i] -= way.metres[end.i];
      }
    }
    this.path.part = part;
    return this.walkLeft(this.path);
  }

  // Seconds from a ticket machine on to where they want to go in the end.
  beyond(at, from) {
    const { passage, part } = at, goal = this.inside(at), next = passage.first(part, goal, from.x, from.y, from.z);
    return passage.time(from, next) + passage.to(goal).seconds[next.i];
  }

  // Does the arrow stay at the point it shows, though from here another one looks better? People do not walk straight. Without this a step
  // aside, or the edge of a column before the next point, turned the arrow back to where they came from, and a moment later forward again.
  // seen: the one that looks better. On to a point further along the way it goes at once.
  keeps(path, seen, part, clear) {
    const { first, goal, rooms } = path, { player } = this.game, d = this.away(first);
    if (seen === first || this.reached(first) || part.runs || Math.abs(first.y - player.y) > 3 || rooms.chain(first, goal).includes(seen)) return false;
    if (clear(first)) {
      path.tries = 0;
      const { seconds } = rooms.to(goal);
      return rooms.time(player, first) + seconds[first.i] < rooms.time(player, seen) + seconds[seen.i] + 2;
    }
    // Something hides it: as long as they still come closer they get past that.
    if (path.close === undefined || d < path.close - 0.1) [path.close, path.tries] = [d, 0];
    path.tries++;
    return true;
  }

  // Does something stand right before them on the straight way to a point?
  blocked(p) {
    const { player, world: { solids } } = this.game, free = solids.clear(player.x, player.y + 0.5, player.z, p.x, p.y + 0.5, p.z);
    return free < 1 && free * this.away(p) < AHEAD;
  }

  // Something hides the point they walk to, a column or the end of a railing: a place aslant before them from where they can see it, or null.
  // held: the one shown so far. As long as it is good it stays, or the arrow would swing from one side to the other.
  aslant(part, to, held = null) {
    if (part.y2 !== undefined) return null;
    const { player, world: { solids } } = this.game, d = this.away(to), room = (a, b) => solids.sweep(a.x, a.y + 0.5, a.z, b.x, b.y + 0.5, b.z, SLIM) === 1, ax = (to.x - player.x) / d, az = (to.z - player.z) / d;
    if (held && this.away(held) > 0.3 && room(player, held) && room(held, to)) return held;
    for (let k = 0.6; k < 2.2; k += 0.5) for (let ahead = Math.min(2, d / 2); ahead >= 0; ahead -= 0.5) for (let side = -1; side < 2; side += 2) {
      const q = { x: player.x + ax * ahead - az * k * side, y: to.y, z: player.z + az * ahead + ax * k * side };
      if (room(player, q) && room(q, to)) return q;
    }
    return null;
  }

  // On the right platform, but its stairs or a bench are between them and the train: around that first.
  around(at) {
    const wait = this.coming(), stop = wait && this.stopsFor(wait)[0];
    if (!this.game.world?.solids || !stop || at.u === undefined || !at.edges?.includes(stop.edge)) return null;
    const door = this.door(stop, at.u), { stand } = this;
    if (stand.by === undefined) stand.by = this.past(at.part, door);
    return this.away(door) < 1 ? null : stand.by;
  }

  // The best point of a part to get past what is in the way to a door, or null.
  past(part, door) {
    const { player, world } = this.game, y = player.y + 0.6;
    let best = null, least = Infinity;
    for (const p of part.points) {
      const d = this.away(p) + Math.hypot(p.x - door.x, p.z - door.z);
      if (d < least && this.away(p) > 0.9 && Math.abs(p.y - player.y) < 1 && world.solids.clear(player.x, y, player.z, p.x, y, p.z) === 1) [best, least] = [p, d];
    }
    return best;
  }

  reached(p) {
    return this.away(p) < 0.9 && Math.abs(p.y - this.game.player.y) < 1;
  }

  walkLeft(path) {
    path.rest = path.lefts[0];
    path.i = 0;
    return path.points[0];
  }

  // Point by point through a station that stands above the ground. Null where that is not possible. exit: the one they come in
  // or go out by, null for somebody who is inside already and wants to stay there.
  through(at, station, exit, out) {
    const { stations } = this.game;
    const s = stations?.list[station];
    if (!s || s.kind === 'under' || !stations.way || !s.exits.length) return null;
    const i = Math.min(exit ?? 0, s.exits.length + s.st.footways.length - 1), bridge = i >= s.exits.length, hall = !at.platform && at.u !== undefined;
    if (out) {
      const from = at.platform ? (at.level ?? 0) : (this.path?.level ?? 0);
      const point = this.lead(`out ${station} ${i} ${from}`, () => (hall ? stations.out(s, i, at) : stations.way(s, i, from, at.platform ? at : null).reverse()));
      this.path.level = from;
      return point;
    }
    const stop = this.coming() && this.stopsFor(this.coming())[0];
    const to = stop?.edge?.platform ?? 0;
    if (at.platform && at.level === to) return null;
    const { player, player: { x, y, z } } = this.game, { path } = this, goal = `${station} ${to}`;
    // In the hall they go on the way they came in, whichever door that was.
    const key = hall && path?.to === goal ? path.key : at.platform || hall ? `across ${goal}` : `in ${goal} ${i}`;
    // Beside the stairs from the street their top lies behind a wall: first around its end to their foot. Only from there up.
    const low = at.street && !at.exit && !(path && !path.points[path.i].low && (bridge ? stations.onFootway(s, x, y, z, i) >= 0 : stations.descent(x, y, z, BEFORE)));
    const point = this.lead(key, () => {
      const shop = hall && this.pays(station) ? stations.shop(s, at) : null;
      if (shop) return [...shop.points, ...stations.across(s, shop, to).slice(1)];
      if (at.platform || hall) return stations.across(s, at, to);
      const way = this.pays(station) ? stations.wayIn(s, i, to) : stations.way(s, i, to), corner = low && !bridge && this.corner(s.exits[i], player);
      return corner ? [corner, ...way] : way;
    }, low);
    this.path.to = goal;
    return point;
  }

  // The way up out of a platform: the escalator below ground, the ticket hall above it.
  wayUp(station, level) {
    const st = this.planner.network.stations[station];
    if (st.kind === 'under') return this.escalator(st, level) ?? this.platform(station);
    const L = stationLayout(st);
    const [x, z] = toWorld(st, 0, (L.v0 + L.v1) / 2);
    return { x, z, y: st.y + L.hall.y };
  }

  // First to the foot of the nearest escalator and then up: beside it there is only its wall. Two stand side by side.
  // Whoever is on the one that goes down already may go on there.
  escalator(st, level) {
    const all = this.game.stations?.list[st.id]?.lifts ?? [];
    const lifts = all.filter((l) => l.platform === level);
    const { player } = this.game;
    const spot = (l, d, lane = LANE) => {
      const [x, z] = toWorld(st, l.x + l.k * d, l.z + lane);
      return { x, z, y: st.y + l.y };
    };
    let best = null;
    for (const l of lifts.length ? lifts : all) {
      const foot = spot(l, 1.6), d = this.away(foot);
      if (!best || d < best.d) best = { l, foot, d };
    }
    if (!best) return null;
    const { l, foot } = best;
    const dx = player.x - st.x, dz = player.z - st.z;
    const along = (dx * st.tx + dz * st.tz - l.x) * l.k, beside = -dx * st.tz + dz * st.tx - l.z;
    if (along < 0 && Math.abs(beside) < 1.1) return spot(l, -4.5, beside < 0 ? -LANE : LANE);
    return along < 2.4 && Math.abs(beside - LANE) < 0.4 ? spot(l, -4.5) : foot;
  }

  // To the ticket hall, where the ways to the joined stations begin.
  toHall(at) {
    if (at.under || !at.platform) return this.wayUp(at.station, at.level);
    const { exit } = this.planner.nearestExit(this.planner.network.stations[at.station], this.game.player);
    return this.through(at, at.station, exit, true) ?? this.wayUp(at.station);
  }

  // Still inside a station, although the next thing is a walk to another one.
  inTheWay(at) {
    const leg = this.leg;
    return (leg.part === 'street' || leg.part === 'in') && at.station !== undefined && at.station !== leg.to.station;
  }

  // The entrance of a station that is closest to a place.
  entrance(station, to) {
    return this.exit(this.planner.nearestExit(this.planner.network.stations[station], to));
  }

  aim(at) {
    const leg = this.leg;
    if (leg.kind === 'ride' || at.ride) return (this.buys = null);
    this.buys = at.under ? this.game.travel.hall?.shop?.(this, at) ?? null : null; // to a machine in a hall below ground
    if (this.buys) return this.buys;
    const on = at.part ? (this.toShop() ?? this.startShop(at) ?? this.walkOn(at)) : null;
    if (on) return on;
    // From a bridge or stairs down to their foot, or in where the train is.
    if (at.exit) {
      const { station, i } = at.exit, on = this.through(at, station, i, leg.part === 'out' || (leg.to?.station ?? leg.station) !== station);
      if (on) this.ahead(on, at.exit);
      if (on) return on;
    }
    const hall = at.under && this.game.travel.hall?.next(this);
    if (hall) return hall;
    if (this.inTheWay(at)) {
      if (at.under) return this.wayUp(at.station, at.level);
      const { exit } = this.planner.nearestExit(this.planner.network.stations[at.station], leg.to);
      return this.through(at, at.station, exit, true) ?? this.entrance(at.station, leg.to);
    }
    if (leg.part === 'in') {
      const door = at.street && this.low() && !(leg.from.bridge && this.onFootway(leg.to.station, leg.from.exit) >= 0) ? this.exit(leg.from) : null;
      if (door && this.away(door) > 25) return this.along(door, leg.to.station); // they went off again
      const point = this.through(at, leg.to.station, leg.from.exit, false);
      return point ?? (at.street ? this.exit(leg.from) : this.platform(leg.to.station));
    }
    if (leg.kind === 'wait' || leg.kind === 'change') {
      const station = leg.station ?? leg.to.station;
      // Out in the street again: back in through the nearest entrance, and up to the platform of a raised station.
      if (at.street) {
        const exit = this.gate(station), door = this.exit({ ...this.planner.exits[station][exit], station, exit });
        return (this.low() && this.away(door) > 25 ? null : this.through(at, station, exit, false)) ?? this.along(door, station);
      }
      const elsewhere = leg.kind === 'change' && at.station !== station && leg.from.station !== station;
      if (elsewhere) return this.toHall(at);
      const right = this.rightPlatform(at) && at.platform;
      // The other platform of a station with two levels below ground.
      if (!right && at.under && at.edges) return this.wayUp(station, at.level);
      return (right ? null : this.through(at, station, null, false)) ?? this.platform(station, at);
    }
    if (leg.part === 'out' && leg.to.door !== undefined) return at.under ? this.wayUp(at.station, at.level) : this.toMall(at, leg.to) ?? this.ground(leg.to.x, leg.to.z);
    if (leg.part === 'out') return at.under ? this.wayUp(at.station, at.level) : this.through(at, leg.from.station, leg.to.exit, true) ?? this.exit(leg.to);
    const goal = this.goalOf(leg);
    return at.street ? this.along(goal, leg.to.station) : goal;
  }

  // ---------- words and numbers ----------

  describe(at) {
    this.goal = null;
    const target = at.car ? null : this.aim(at);
    const inside = this.path?.points.includes(target);
    if (!inside) this.path = null;
    const way = this.goal && this.way;
    this.metres = !target || at.ride ? 0 : way ? way.off + way.left : Math.max(0, this.away(target) + (inside ? this.path.rest : 0));
    // How close they have been to this place so far.
    const end = this.goal ?? target;
    const same = end && this.end && Math.hypot(end.x - this.end.x, end.z - this.end.z) < (this.goal ? 5 : 1);
    this.far = way ? this.metres : target ? this.away(target) : 0;
    if (end) this.closest = Math.min(same ? this.closest : Infinity, this.far);
    this.end = end;
    this.target = target;
    this.text = at.car ? 'Get out of the car to follow the route' : this.words(at);
    this.next = this.after();
    this.left = this.remaining(at);
  }

  lineName(index) {
    return this.planner.network.lines[index].name.replace(/^(LRT|MRT) /, '');
  }

  stationName(id) {
    return this.planner.network.stations[id].name;
  }

  // 'Ampang or Sri Petaling Line' where either train will do.
  lineNames(leg) {
    const names = [...new Set((leg.any ?? [leg]).map((c) => this.lineName(c.line)))].sort();
    return names.length > 1 ? `${names.map((n) => n.replace(/ Line$/, '')).join(' or ')} Line` : names[0];
  }

  // Do trains of two lines share the platforms of a station?
  shared(station) {
    const { codes } = this.planner.network.stations[station];
    return codes.AG !== undefined && codes.SP !== undefined;
  }

  // Is this a train at the station where they wait, but not one to where they want to go?
  misses({ line, stop }) {
    if (!this.route || this.done || this.coming()?.station !== stop.station.id) return false;
    return !this.reaches(line, stop, this.rideGoal());
  }

  // Do they still have to stay on the train at this stop?
  early({ station }) {
    const goal = this.route && !this.done ? this.rideGoal() : undefined;
    return goal !== undefined && goal !== station.id;
  }

  // The station where they get off next, on the ride they are on or on the next one.
  rideGoal() {
    return this.route.legs.find((g, i) => i >= this.index && g.kind === 'ride')?.stations.at(-1);
  }

  // The train at the platform goes somewhere else.
  wrongTrain(leg, at) {
    const { trains } = this.game;
    if (!at.edges || !trains?.standing) return null;
    const want = this.stopsFor(leg);
    for (const e of at.edges) {
      if (!want.some((q) => q.track === e.track)) continue;
      const train = trains.standing(e);
      if (!train?.stop || !this.misses(train)) continue;
      return train.line.ends[this.turns(train.line, train.stop) ? 1 - train.stop.d : train.stop.d];
    }
    return null;
  }

  // 'Gombak', or 'Ampang or Putra Heights' where either train will do.
  towards(leg) {
    return [...new Set((leg.any ?? [leg]).map((c) => c.towards))].join(' or ');
  }

  // 'Ampang Line to Ampang'. Asked at every picture, so it is only put together once for each wait.
  trainName(wait) {
    if (this.named !== wait) {
      this.named = wait;
      this.train = `${this.lineNames(wait)} to ${this.towards(wait)}`;
    }
    return this.train;
  }

  exitName(spot) {
    if (spot.door !== undefined) return doorName(this.doorOf(spot));
    if (spot.bridge) return bridgeName(spot);
    const name = this.planner.network.stations[spot.station]?.exits?.[spot.exit ?? 0]?.name;
    return name ? `exit ${name}` : 'the exit';
  }

  words(at) {
    const leg = this.leg, { path } = this, shop = at.street && !at.exit ? null : this.shop();
    // From the bridge on, as high as the hall
    if (shop && Math.abs(shop.y - this.game.player.y) < 0.5) return this.buy();
    if (this.buys) return this.buy();
    if (path?.lefts && at.part) {
      const wait = this.coming(), text = at.passage.say(at.part, path.goal, wait ? this.trainName(wait) : 'your platform');
      if (text) return text;
    }
    if (this.inTheWay(at)) return `Leave ${this.stationName(at.station)}, then walk to ${leg.to.name ?? this.stationName(leg.to.station)}`;
    if (leg.kind === 'ride') return (this.slip > 0 && at.ride ? this.slipWords(at.ride) : '') + this.rideWords(at.ride, leg);
    if (leg.kind === 'wait') {
      if (at.hall && at.station === leg.station) return `${at.gates === 'before' ? 'Go in through the gates' : 'Go down to the platform'} for trains to ${this.towards(leg)}`;
      if (at.station === leg.station && at.platform && !this.rightPlatform(at)) return `Cross to the platform for trains to ${this.towards(leg)}`;
      if (at.platform && at.station === leg.station) {
        const to = this.wrongTrain(leg, at);
        if (to) return `This train goes to ${to}. Wait for the one to ${this.towards(leg)}`;
      }
      return this.shared(leg.station) ? `Take the ${this.trainName(leg)}` : `Take the train to ${this.towards(leg)}`;
    }
    if (leg.kind === 'change') return this.changeWords(leg);
    if (leg.part === 'in') {
      const wait = this.coming();
      const name = this.stationName(leg.to.station);
      return at.street ? `Go into ${name} for trains to ${this.towards(wait)}` : `Go to the platform for trains to ${this.towards(wait)}`;
    }
    if (leg.part === 'out') return `Leave ${this.stationName(leg.to.station)} by ${this.exitName(leg.to)}`;
    if (leg.to.station === undefined) return `Walk to ${leg.to.name}`;
    return `Walk to ${leg.to.name}, ${this.exitName(leg.to)}`;
  }

  // What people do at a ticket machine, see ticket() in lesson.js.
  buy() {
    const { lines } = this.planner.network;
    return `Buy a ${systemOf(lines[this.coming().line]) === 'rapid' ? 'token' : 'ticket'} at the machine, or have your card ready`;
  }

  changeWords(leg) {
    const wait = this.coming();
    const name = this.stationName(leg.to.station);
    if (leg.from.station !== leg.to.station) {
      return wait ? `Change to the ${this.lineName(wait.line)} at ${name}` : `Walk through to ${name}`;
    }
    if (!wait) return `Stay at ${name}`;
    return leg.same ? `Stay on this platform for the train to ${this.towards(wait)}` : `Change platforms for the train to ${this.towards(wait)}`;
  }

  // Why there is a new way.
  slipWords(ride) {
    return this.missed ? `You missed ${this.missed}. No problem. ` : `Wrong train, it goes to ${ride.line.ends[ride.now.d]}. `;
  }

  rideWords(ride, leg) {
    const goal = leg.stations[leg.stations.length - 1];
    const name = this.stationName(goal);
    if (!ride) return `Ride to ${name}`;
    const { now, line } = ride;
    if (now.stop?.station.id === goal) return `Get off at ${name}`;
    const at = now.stop ?? now.next, turns = !!now.stop && this.turns(line, at);
    const q = line.stops[turns ? 1 - at.d : at.d].find((o) => o.station.id === goal);
    const here = turns ? 0 : at.i;
    if (!q) return `Get off at ${name}`;
    const stops = q.i - here + (now.stop ? 0 : 1);
    // Gone past it, and the new way is not there yet.
    if (stops < 1 && this.right === ride) return `You missed ${name}. No problem.`;
    return stops <= 1 ? `Next stop is yours: ${name}` : `Stay on for ${stops} stops to ${name}`;
  }

  // What comes after the thing to do now, in a few words.
  after() {
    const legs = this.route.legs.slice(this.index);
    const rides = legs.filter((g) => g.kind === 'ride');
    const onRide = this.leg.kind === 'ride';
    const ride = rides[onRide ? 1 : 0];
    if (ride) {
      const goal = this.stationName(ride.stations[ride.stations.length - 1]);
      return `Then the ${this.lineName(ride.line)} to ${goal}`;
    }
    const last = legs[legs.length - 1];
    if (legs.length < 2) return '';
    if (last.part === 'street') return `Then walk to ${last.to.name}`;
    return last.part === 'out' ? `Then leave by ${this.exitName(last.to)}` : '';
  }

  // Seconds still to ride until the doors open at the station to get off at.
  rideLeft(ride, leg) {
    const goal = leg.stations[leg.stations.length - 1];
    const { now, line } = ride;
    const q = line.stops[now.d].find((o) => o.station.id === goal);
    if (now.stop?.station.id === goal) return 0;
    if (!q || (now.stop && this.turns(line, now.stop))) return leg.seconds;
    const next = ride.nextStop();
    const rest = next.i < q.i ? (q.arrive - next.arrive + line.loop) % line.loop : 0;
    return ride.untilNext() + rest;
  }

  // Seconds to the destination, counting on the real trains for every wait still ahead.
  remaining(at) {
    const { legs } = this.route, { path } = this;
    let t = 0;
    for (let i = this.index; i < legs.length; i++) {
      const g = legs[i];
      if (g.kind === 'wait') t = Math.min(...this.stopsFor(g).map((q) => this.planner.departs(q, t)));
      else if (i > this.index) t += g.seconds;
      else if (g.kind === 'ride') t += at.ride ? this.rideLeft(at.ride, g) : g.seconds;
      else if (path?.lefts && (g.kind === 'change' || this.over(at))) t += Math.max(0, path.seconds + path.rooms.time(this.game.player, path.points[0]));
      else if (path && g.to?.door !== undefined) t += this.metres / WALK;
      else if (g.part === 'street') t += this.inTheWay(at) ? g.seconds : (this.metres * (this.goal && this.way?.real ? 1 : DETOUR)) / WALK;
      else t += Math.max(15, g.seconds - this.since);
    }
    return t;
  }
}
