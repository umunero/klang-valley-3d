// The small map at the bottom left. It turns with the camera, so up on the map is ahead.
// The ground with streets and train lines is painted on a canvas of its own, north at the top and larger
// than what can be seen. When the map turns or moves, that picture is only copied. Painting everything
// anew each time kept the graphics chip from the city, and every fourth picture of the city came late.

import { TILE, inWorld } from '../../shared/geo.js';
import { MAP } from '../../shared/palette.js';
import { clamp, ease } from '../core/math.js';
import { el, tap } from './dom.js';

const ACROSS = 210; // metres from the middle to the edge when on foot
const EVERY = 0.03, SELDOM = 0.095; // seconds between drawings, normal and on weak devices
const CORNER = 1.42, MARGIN = 0.5; // how far the corners are, and how much more is painted, in reaches
const KEEP = 30; // tile pictures held at most
const NEAR = 1000; // stations further away than this are not looked at
const GO = '#ffc62b', INK = '#12212c', PAPER = '#f5f2ea', NIGHT = '#0f1c26';

export class Minimap {
  constructor(ui) {
    this.game = ui.game;
    this.canvas = el('canvas.kv-minimap-canvas');
    this.node = el('button.kv-panel.kv-minimap', { type: 'button', title: 'Open the map (M)', 'aria-label': 'Open the map' }, this.canvas);
    tap(this.node, () => ui.open('map'));
    this.g = this.canvas.getContext('2d', { alpha: false });
    const canvas = document.createElement('canvas');
    this.ground = { canvas, g: canvas.getContext('2d', { alpha: false }), x: NaN, z: NaN, reach: 0, out: 0 };
    this.stale = true; // the ground has to be painted anew
    this.size = 0;
    this.reach = ACROSS;
    this.since = 1;
    this.tiles = new Map(); // number of the tile -> { tx, tz, image, failed, retry }
    this.asking = false;
    this.fresh = true;
    this.last = { x: NaN, z: NaN, yaw: 0, turn: 0, reach: 0, tx: NaN, tz: NaN };
    this.stations = [];
    this.around = { x: NaN, z: NaN };
    this.path = null; // the guidance line
    this.dash = [0, 0];
    this.solid = [];
    this.taken = new Float32Array(2 * 40); // where station codes have been written
    new ResizeObserver(() => this.resize()).observe(this.node);
    document.fonts?.load('600 12px "Signika Variable"').then(() => (this.fresh = true));
  }

  resize() {
    const size = this.canvas.clientWidth;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (!size || (size === this.size && ratio === this.ratio)) return;
    this.size = size;
    this.ratio = ratio;
    this.canvas.width = this.canvas.height = Math.round(size * ratio);
    this.fresh = this.stale = true;
  }

  // The rest of the route: the walk of now along the streets, later ones as straight dotted lines, rides
  // along the rails.
  buildGuide(route, from, way) {
    const { network } = this.game;
    this.route = route;
    this.index = from;
    this.way = way;
    this.step = way?.i;
    this.path = route ? { walk: new Path2D(), ride: new Path2D() } : null;
    if (!route) return;
    const point = [0, 0, 0];
    for (const leg of route.legs.slice(from)) {
      if (leg.kind === 'ride') {
        const line = network.lines[leg.line];
        const way = line.paths[leg.d];
        const a = line.stops[leg.d][leg.i].s, b = line.stops[leg.d][leg.j].s;
        way.at(a, point);
        this.path.ride.moveTo(point[0], point[2]);
        for (let i = way.index(a) + 1; i < way.s.length && way.s[i] < b; i++) this.path.ride.lineTo(way.x[i], way.z[i]);
        way.at(b, point);
        this.path.ride.lineTo(point[0], point[2]);
      } else if (way?.real && leg === route.legs[from]) {
        this.path.walk.moveTo(way.points[way.i - 1].x, way.points[way.i - 1].z);
        for (const p of way.points.slice(way.i)) this.path.walk.lineTo(p.x, p.z);
      } else if (leg.from && leg.to) {
        this.path.walk.moveTo(leg.from.x, leg.from.z);
        this.path.walk.lineTo(leg.to.x, leg.to.z);
      }
    }
  }

  update(dt) {
    const { game } = this;
    this.since += dt;
    if (this.since < (game.quality?.plain ? SELDOM : EVERY) || !this.size || !game.player || !game.network) return;
    const step = Math.min(this.since, 0.5);
    this.since = 0;
    const { x, z } = game.player;
    const yaw = game.follow.yaw;

    // A wider view when going fast.
    const car = game.mode?.isCar ? game.mode : null;
    const want = game.travel?.ride ? 600 : car ? clamp(ACROSS * 1.3 + Math.abs(car.speed) * 8, ACROSS * 1.3, 460) : ACROSS;
    this.reach = Math.abs(this.reach - want) < 1 ? want : ease(this.reach, want, 2.5, step);

    const guide = game.guide;
    const route = guide?.route ?? null;
    const way = (route && guide.goal && guide.way) || null;
    if (route !== (this.route ?? null) || (route && guide.index !== this.index) || way !== (this.way ?? null) || way?.i !== this.step) {
      this.buildGuide(route, guide?.index ?? 0, way);
      this.stale = true;
    }
    this.gather(x, z);
    // Another width: the picture of the ground is stretched while it changes, and painted anew at the end.
    if (this.reach === want && Math.abs(this.ground.reach / want - 1) > 0.04) this.stale = true;
    if (this.stale) this.fresh = true;

    const last = this.last;
    const target = route ? guide.goal ?? guide.target : null;
    const still = Math.abs(x - last.x) < 0.3 && Math.abs(z - last.z) < 0.3 && Math.abs(yaw - last.yaw) < 0.008 && Math.abs(game.player.turn - last.turn) < 0.03
      && this.reach === last.reach && (target?.x ?? 0) === last.tx && (target?.z ?? 0) === last.tz;
    if (still && !this.fresh) return;
    last.x = x;
    last.z = z;
    last.yaw = yaw;
    last.turn = game.player.turn;
    last.reach = this.reach;
    last.tx = target?.x ?? 0;
    last.tz = target?.z ?? 0;
    this.fresh = false;
    this.draw(x, z, yaw, target);
  }

  // ---------- tile pictures ----------

  // Makes sure the pictures around the player are there, the closest first, one at a time.
  gather(x, z) {
    const { world } = this.game;
    const now = performance.now();
    const far = this.reach * (CORNER + MARGIN);
    let wanted = null, near = Infinity;
    const x1 = Math.floor((x + far) / TILE), z1 = Math.floor((z + far) / TILE);
    for (let tx = Math.floor((x - far) / TILE); tx <= x1; tx++) {
      for (let tz = Math.floor((z - far) / TILE); tz <= z1; tz++) {
        if (!inWorld(tx, tz)) continue;
        const id = (tx + 500) * 1000 + tz + 500;
        let tile = this.tiles.get(id);
        if (!tile) this.tiles.set(id, (tile = { tx, tz, key: `${tx}_${tz}`, image: null, shown: null, fails: 0, retry: 0 }));
        const image = this.pictureOf(tile);
        if (image !== tile.shown) this.stale = true;
        if (image || tile.retry > now) continue;
        const d = Math.hypot((tx + 0.5) * TILE - x, (tz + 0.5) * TILE - z);
        if (d < near) {
          wanted = tile;
          near = d;
        }
      }
    }
    if (wanted && !this.asking && world?.mapImage) this.ask(wanted);
    if (this.tiles.size > KEEP) this.forget(x, z);
  }

  // The world keeps a picture of every tile close by; that one costs nothing.
  pictureOf(tile) {
    const image = tile.image ?? this.game.world?.tiles?.get?.(tile.key)?.image;
    return image?.width ? image : null;
  }

  async ask(tile) {
    this.asking = true;
    let image = null;
    try {
      image = await this.game.world.mapImage(tile.tx, tile.tz, 512);
    } catch {
      // try again later
    }
    this.asking = false;
    if (image) tile.image = image;
    else {
      // No picture: the workers were busy, or there is no such tile.
      tile.fails++;
      tile.retry = performance.now() + (tile.fails < 8 ? 500 : 30000);
    }
  }

  forget(x, z) {
    const list = [...this.tiles].sort((a, b) => this.gap(b[1], x, z) - this.gap(a[1], x, z));
    for (const [id, tile] of list.slice(0, this.tiles.size - KEEP + 6)) {
      tile.image?.close?.();
      this.tiles.delete(id);
    }
  }

  gap(tile, x, z) {
    return Math.hypot((tile.tx + 0.5) * TILE - x, (tile.tz + 0.5) * TILE - z);
  }

  // ---------- stations nearby ----------

  nearby(x, z) {
    this.stations = this.game.network.stations.filter((s) => Math.hypot(s.x - x, s.z - z) < NEAR);
    this.around.x = x;
    this.around.z = z;
    this.fresh = true;
  }

  // ---------- drawing ----------

  draw(x, z, yaw, target) {
    const { g, size, ground, reach } = this;
    const half = size / 2;
    const k = half / reach; // pixels per metre
    const zoom = ground.reach / reach;
    if (this.stale || !(Math.max(Math.abs(x - ground.x), Math.abs(z - ground.z)) + reach * CORNER < ground.out) || zoom < 0.75 || zoom > 1.3) this.paint(x, z);
    g.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    g.fillStyle = MAP.land;
    g.fillRect(0, 0, size, size);
    g.save();
    g.translate(half, half);
    g.rotate(yaw);
    g.scale(k, k);
    g.drawImage(ground.canvas, ground.x - ground.out - x, ground.z - ground.out - z, ground.out * 2, ground.out * 2);
    g.restore();

    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.drawStations(x, z, c, s, k);
    if (target) this.drawTarget(target.x - x, target.z - z, c, s, k);
    this.drawNorth(c, s);
    this.drawPlayer(this.game.player.turn + yaw);
  }

  // The ground around a place, for a while.
  paint(x, z) {
    const { ground, reach, size, ratio } = this;
    const { canvas, g } = ground, out = reach * (CORNER + MARGIN), k = size / 2 / reach;
    const dots = Math.ceil(out * 2 * k * ratio);
    if (canvas.width !== dots) canvas.width = canvas.height = dots;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = MAP.land;
    g.fillRect(0, 0, dots, dots);
    const s = dots / (out * 2);
    g.setTransform(s, 0, 0, s, (out - x) * s, (out - z) * s);
    this.drawTiles(g, x, z, out);
    this.drawLines(g, k, x, z, out);
    this.drawGuide(g, k);
    Object.assign(ground, { x, z, reach, out });
    this.stale = false;
  }

  drawTiles(g, x, z, far) {
    for (const tile of this.tiles.values()) {
      const left = tile.tx * TILE, top = tile.tz * TILE;
      if (left > x + far || left + TILE < x - far || top > z + far || top + TILE < z - far) continue;
      const image = this.pictureOf(tile);
      // A little overlap, so that no seam shows.
      if (image) g.drawImage(image, left, top, TILE + 1.5, TILE + 1.5);
      tile.shown = image;
    }
  }

  // Only the pieces of the train lines that are close by.
  drawLines(g, k, x, z, far) {
    const { lines } = this.game.network, x0 = x - far, x1 = x + far, z0 = z - far, z1 = z + far;
    const paths = [];
    for (const { paths: [way], color } of lines) {
      const px = way.x, pz = way.z;
      let path = null, last = -1;
      for (let i = 1; i < px.length; i++) {
        const ax = px[i - 1], az = pz[i - 1], bx = px[i], bz = pz[i];
        if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (az < z0 && bz < z0) || (az > z1 && bz > z1)) continue;
        path ??= new Path2D();
        if (last !== i - 1) path.moveTo(ax, az);
        path.lineTo(bx, bz);
        last = i;
      }
      if (path) paths.push([path, color]);
    }
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = NIGHT;
    g.lineWidth = 7 / k;
    for (const [path] of paths) g.stroke(path);
    g.lineWidth = 4 / k;
    for (const [path, color] of paths) {
      g.strokeStyle = color;
      g.stroke(path);
    }
  }

  drawGuide(g, k) {
    const { path } = this;
    if (!path) return;
    g.strokeStyle = GO;
    g.lineWidth = 2.5 / k;
    g.stroke(path.ride);
    this.dash[0] = 0.1 / k;
    this.dash[1] = 7 / k;
    g.setLineDash(this.dash);
    g.strokeStyle = NIGHT;
    g.lineWidth = 7 / k;
    g.stroke(path.walk);
    g.strokeStyle = GO;
    g.lineWidth = 4 / k;
    g.stroke(path.walk);
    g.setLineDash(this.solid);
  }

  drawStations(x, z, c, s, k) {
    const { g, size, taken } = this;
    if (!(Math.hypot(x - this.around.x, z - this.around.z) < 150)) this.nearby(x, z);
    const half = size / 2;
    let used = 0;
    g.font = '600 12px "Signika Variable", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'top';
    g.lineJoin = 'round';
    g.fillStyle = PAPER;
    g.lineWidth = 2;
    g.strokeStyle = INK;
    for (const station of this.stations) {
      const dx = station.x - x, dz = station.z - z;
      g.beginPath();
      g.arc(half + (dx * c - dz * s) * k, half + (dx * s + dz * c) * k, 4, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    for (const station of this.stations) {
      const dx = station.x - x, dz = station.z - z;
      const sx = half + (dx * c - dz * s) * k, sy = half + (dx * s + dz * c) * k;
      if (sx < -10 || sy < -10 || sx > size + 10 || sy > size + 10) continue;
      // Codes that would cover each other are left out.
      // Under the player's arrow the code would be hidden, so it moves down.
      const ty = Math.abs(sx - half) < 24 && sy > half - 26 && sy < half + 8 ? half + 13 : sy + 6;
      let free = used < taken.length;
      for (let i = 0; free && i < used; i += 2) free = Math.abs(taken[i] - sx) > 32 || Math.abs(taken[i + 1] - ty) > 15;
      if (!free || sx < 16 || sx > size - 16 || ty > size - 12) continue;
      taken[used++] = sx;
      taken[used++] = ty;
      g.lineWidth = 3;
      g.strokeStyle = NIGHT;
      g.strokeText(station.code, sx, ty);
      g.fillStyle = PAPER;
      g.fillText(station.code, sx, ty);
    }
  }

  // A pin on the place to walk to, or an arrow at the edge when it is out of view.
  drawTarget(dx, dz, c, s, k) {
    const { g, size } = this;
    const half = size / 2;
    let px = (dx * c - dz * s) * k, py = (dx * s + dz * c) * k;
    const edge = half - 11;
    const out = Math.max(Math.abs(px), Math.abs(py)) / edge;
    g.save();
    g.translate(half, half);
    g.strokeStyle = INK;
    g.fillStyle = GO;
    g.lineWidth = 2;
    g.beginPath();
    if (out > 1) {
      px /= out;
      py /= out;
      g.translate(px, py);
      g.rotate(Math.atan2(py, px));
      g.moveTo(9, 0);
      g.lineTo(-5, -8);
      g.lineTo(-5, 8);
      g.closePath();
    } else g.arc(px, py, 6, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
  }

  drawNorth(c, s) {
    const { g, size } = this;
    const half = size / 2;
    // North is (0, -1) in the world.
    const nx = s, ny = -c;
    const out = (half - 11) / Math.max(Math.abs(nx), Math.abs(ny));
    const x = half + nx * out, y = half + ny * out;
    g.beginPath();
    g.arc(x, y, 9, 0, Math.PI * 2);
    g.fillStyle = PAPER;
    g.fill();
    g.fillStyle = INK;
    g.font = '700 12px "Signika Variable", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('N', x, y + 1);
  }

  drawPlayer(angle) {
    const { g, size } = this;
    g.save();
    g.translate(size / 2, size / 2);
    g.rotate(angle);
    g.beginPath();
    g.moveTo(11, 0);
    g.lineTo(-8, -7.5);
    g.lineTo(-4, 0);
    g.lineTo(-8, 7.5);
    g.closePath();
    g.lineWidth = 3;
    g.strokeStyle = INK;
    g.stroke();
    g.fillStyle = GO;
    g.fill();
    g.restore();
  }
}
