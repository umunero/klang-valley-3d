// Everything you hear, made on the spot with WebAudio: the city, birds and insects, footsteps,
// trains from outside and inside, doors, spoken announcements, underground halls, the car and rain.
// update() looks at the game and decides what should sound; the files in ./sounds make the sounds.
//
//   const sound = new Sound(game);
//   sound.unlock();            from the first click or key press
//   sound.update(dt);          every frame
//   sound.play('tap');         'tap', 'open', 'arrive', 'horn', 'step'
//   sound.say(text, 'en');     spoken by the browser, 'ms' or 'en'
//   sound.set({ on, voice, volume });
//   sound.setRain(0.6);

import { passedGates } from '../../shared/station.js';
import { settings } from './settings.js';
import Maker from './sounds/maker.js?worker';
import { Announcer, arriveText, nextText } from './sounds/announce.js';
import { Around } from './sounds/around.js';
import { Engine } from './sounds/car.js';
import { Rain, Traffic, Water, Wind, airBrake, busy, passBy } from './sounds/city.js';
import { airRelease, doorShut, doorSlide } from './sounds/doors.js';
import { Escalator, Hall } from './sounds/hall.js';
import { clamp, filter, gain, glide, rand, step } from './sounds/kit.js';
import { MADE, change } from './sounds/made.js';
import { REACH, TrainVoice } from './sounds/passing.js';
import { RideSound, motorOf } from './sounds/ride.js';
import { footstep } from './sounds/steps.js';
import { doorBeeps, gateBeep, horn, melody, tap } from './sounds/tones.js';
import { Insects, bird, pickBird } from './sounds/wildlife.js';

const TICK = 0.045, SELDOM = 0.12; // seconds between two looks at the game, normal and on weak devices (footsteps are checked every frame)
const DUCK = 0.5; // how loud the world stays while somebody speaks

export class Sound {
  // context and speech are only given by tests
  constructor(game, { context = null, speech = globalThis.speechSynthesis } = {}) {
    this.game = game;
    this.on = settings.sound !== false;
    this.voice = settings.voice !== false;
    this.volume = settings.volume ?? 0.8;
    // what the settings said last time, to notice when a screen changes them
    this.seen = { sound: settings.sound, voice: settings.voice, volume: settings.volume };
    this.rain = 0;
    this.ctx = null;
    this.asleep = false;
    this.errors = 0;
    this.stamp = 0; // when update was last called
    this.clock = 0;
    this.pending = 0;
    this.later = []; // things to do a moment from now
    this.layers = {}; // the sounds that keep playing, only while they can be heard
    this.around = new Around();
    this.announcer = new Announcer(speech);
    this.announcer.volume = this.volume;
    this.listener = { x: 0, y: 0, z: 0, yaw: 0, ride: null, car: null, under: false, height: 0 };
    this.timers = { look: 0, cars: 2, bikes: 0, birds: 1, trains: 0 };
    this.walk = { beat: null, air: 0, rest: 1, foot: 1 };
    this.ridden = { ride: null, station: null, since: 0, tell: false };
    this.rideNow = { v: 0, push: 0, tunnel: 0, outside: false };
    this.doorState = { open: 0, warned: false };
    this.edges = new Map(); // door state of the platform edges near you
    this.gateV = null;
    this.driving = false;
    this.rode = false; // whether what was driven last is a motorbike
    // the two trains outside that sound loudest
    this.probe = {};
    this.point = [0, 0, 0];
    this.found = [{ score: 0 }, { score: 0 }];
    this.voices = [0, 1].map(() => ({ layer: null, id: -1, last: 0, idle: 0, doppler: 1, what: { distance: 0, v: 0, push: 0, pan: 0, doppler: 1, linear: false, echo: 0, hush: 1 } }));
    try {
      if (context) this.build(context);
      else this.guard();
    } catch (err) {
      this.fail(err);
    }
  }

  // ---------- switching on and off ----------

  // Browsers only allow sound after a click or a key press.
  unlock() {
    try {
      if (!this.ctx) {
        const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!Context) return;
        this.build(new Context({ latencyHint: 'interactive' }));
      }
      if (this.on && this.live && !globalThis.document?.hidden && this.ctx.state !== 'running') this.ctx.resume()?.catch?.(() => {});
      this.announcer.prime();
    } catch (err) {
      this.fail(err);
    }
  }

  set({ on, voice, volume } = {}) {
    try {
      if (on !== undefined) this.on = !!on;
      if (voice !== undefined) this.voice = !!voice;
      if (volume !== undefined) this.volume = clamp(Number(volume) || 0, 0, 1);
      this.announcer.volume = this.volume;
      if (!this.on || !this.voice) this.announcer.cancel();
      if (!this.ctx) return;
      glide(this.master.gain, this.on ? this.volume ** 1.5 : 0, this.ctx.currentTime, 0.05);
      if (this.on) this.unlock();
    } catch (err) {
      this.fail(err);
    }
  }

  // A screen may only save a setting without telling us.
  follow() {
    const { seen } = this;
    if (settings.sound === seen.sound && settings.voice === seen.voice && settings.volume === seen.volume) return;
    const change = {};
    if (settings.sound !== seen.sound) change.on = seen.sound = settings.sound;
    if (settings.voice !== seen.voice) change.voice = seen.voice = settings.voice;
    if (settings.volume !== seen.volume) change.volume = seen.volume = settings.volume;
    this.set(change);
  }

  setRain(amount) {
    this.rain = clamp(Number(amount) || 0, 0, 1);
  }

  // Also stops the sound when the game is paused, hidden or no longer calls update.
  guard() {
    if (!globalThis.document) return;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.quiet(true);
    });
    setInterval(() => {
      if (!this.ctx) return;
      if (document.hidden || this.game.paused || !this.on) this.quiet(document.hidden);
      else if (performance.now() - this.stamp > 2000) this.quiet(false);
    }, 250);
    // If the browser stopped the sound or has not allowed it yet, the next click or key press brings
    // it back. On phones a finger only counts once it is lifted.
    for (const type of ['pointerdown', 'pointerup', 'keydown']) {
      addEventListener(type, () => {
        if (!this.ctx || !this.on || this.asleep) return;
        if (this.ctx.state !== 'running') this.ctx.resume()?.catch?.(() => {});
        this.announcer.prime();
      });
    }
  }

  // Fades the world out; a little later the sound card is let go.
  quiet(now) {
    if (!this.ctx) return;
    if (!this.asleep) {
      this.asleep = true;
      this.sleptAt = performance.now();
      glide(this.duck.gain, 0, this.ctx.currentTime, 0.04);
      this.announcer.cancel();
    }
    if (this.live && this.ctx.state === 'running' && (now || performance.now() - this.sleptAt > 1500)) this.ctx.suspend()?.catch?.(() => {});
  }

  wake() {
    if (!this.asleep) return;
    this.asleep = false;
    if (this.live && this.ctx.state !== 'running') this.ctx.resume()?.catch?.(() => {});
  }

  fail(err) {
    if (this.errors++ < 3) console.warn('sound:', err);
  }

  build(ctx) {
    this.ctx = ctx;
    this.live = !(globalThis.OfflineAudioContext && ctx instanceof globalThis.OfflineAudioContext);
    // After the lock screen an iPhone carries out the order to pause only when the page is back in
    // front. Without this the sound would stay off until the next touch.
    if (this.live) {
      ctx.onstatechange = () => {
        if (ctx.state === 'suspended' && this.on && !this.asleep && !globalThis.document?.hidden) ctx.resume()?.catch?.(() => {});
      };
    }
    this.made = {}; // see learn
    this.ready = false;

    // the end of the chain: gentle compressor, a soft limit so nothing can ever clip, volume
    this.master = gain(ctx, this.on ? this.volume ** 1.5 : 0, ctx.destination);
    const limit = ctx.createWaveShaper();
    limit.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const x = i / 1024 - 1, a = Math.abs(x);
      return Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26));
    });
    limit.connect(this.master);
    const trim = gain(ctx, 0.66, limit); // takes back the lift the compressor adds by itself
    const press = ctx.createDynamicsCompressor();
    press.threshold.value = -16;
    press.knee.value = 18;
    press.ratio.value = 2.5;
    press.attack.value = 0.006;
    press.release.value = 0.28;
    press.connect(trim);

    this.duck = gain(ctx, 1, press); // everything but the buttons of the screens
    this.ui = gain(ctx, 1, press);
    this.world = gain(ctx, 1, this.duck);
    this.hush = gain(ctx, 1, this.duck);
    this.open = ctx.sampleRate * 0.45; // a filter here is as good as none
    this.outdoor = filter(ctx, 'lowpass', this.open, 0.5, this.hush); // the city, muffled inside a train
    const echo = () => {
      const c = ctx.createConvolver();
      c.normalize = false;
      c.connect(gain(ctx, 0.9, this.duck));
      return c;
    };
    // Sounds are sent into short and long. The long hall echo costs some work, so it is only
    // connected while you are underground.
    this.carriageEcho = echo();
    this.short = gain(ctx, 1, this.carriageEcho);
    this.long = gain(ctx, 1);
    this.hallEcho = echo();
    this.hallOn = false;
    this.hallLeft = 0;
    this.learn();
  }

  // Gets the sounds that are worked out in advance. The city stays silent until all are there, less
  // than a second. Without a helper in the background they are made here.
  learn() {
    const { ctx } = this;
    const finish = () => {
      this.carriageEcho.buffer = this.made.carriage;
      this.hallEcho.buffer = this.made.hall;
      this.ready = true;
    };
    const here = () => {
      for (const name in MADE) this.made[name] ??= MADE[name](ctx);
      finish();
    };
    if (!this.live) return void here();
    let maker;
    try {
      maker = new Maker();
    } catch {
      return void here();
    }
    maker.onerror = () => {
      maker.terminate();
      if (!this.ready) here();
    };
    maker.onmessage = ({ data }) => {
      if (data.done) {
        maker.terminate();
        finish();
        return;
      }
      this.made[data.name] = change(data.sound, (v) => {
        if (!v.parts) return undefined;
        const buffer = ctx.createBuffer(v.parts.length, v.parts[0].length, ctx.sampleRate);
        v.parts.forEach((p, c) => buffer.getChannelData(c).set(p));
        return buffer;
      });
    };
    maker.postMessage(ctx.sampleRate);
  }

  // ---------- one-off sounds ----------

  play(name, volume = 1) {
    if (!this.ready || !this.on) return;
    try {
      if (this.live && this.ctx.state !== 'running' && !globalThis.document?.hidden) {
        this.sleptAt = performance.now();
        this.ctx.resume()?.catch?.(() => {});
      }
      const ui = { to: this.ui, loud: 0.12 * volume };
      if (name === 'tap') tap(this, volume);
      else if (name === 'open') melody(this, 'open_ui', ui);
      else if (name === 'arrive') melody(this, 'arrive', ui);
      else if (name === 'horn') horn(this, volume);
      else if (name === 'step') this.footfall(this.floor(), { loud: volume });
      else if (name === 'gate') gateBeep(this);
      else if (name === 'chime-open') melody(this, 'open', { loud: 0.13 * volume, echo: 0.2 });
      else if (name === 'chime-close') melody(this, 'close', { loud: 0.13 * volume, echo: 0.2 });
      else if (name === 'beeps') doorBeeps(this, { loud: 0.07 * volume, echo: 0.15 });
    } catch (err) {
      this.fail(err);
    }
  }

  say(text, lang = 'en') {
    if (!this.on || !this.voice || !text) return;
    try {
      const malay = /^(ms|id)/i.test(lang);
      if (malay && this.announcer.known && !this.announcer.ms) return;
      this.announcer.say([[String(text), malay ? 'ms' : 'en']]);
    } catch (err) {
      this.fail(err);
    }
  }

  // ---------- every frame ----------

  update(dt) {
    this.stamp = globalThis.performance?.now() ?? 0;
    if (!this.ctx) return;
    try {
      this.follow();
      if (!this.on || this.game.paused || (this.live && globalThis.document?.hidden)) return void this.quiet(!!globalThis.document?.hidden && this.live);
      this.wake();
      // while the browser holds the sound back, nothing is queued up to come out all at once later
      if (!this.ready || (this.live && this.ctx.state !== 'running')) return;
      this.footsteps(dt);
      this.pending += dt;
      if (this.pending < (this.game.quality?.plain ? SELDOM : TICK)) return;
      const d = Math.min(this.pending, 0.25);
      this.pending = 0;
      this.clock += d;
      this.listen(d);
      this.city(d);
      this.bikes(d);
      this.birds(d);
      this.outside(d);
      this.riding(d);
      this.platform(d);
      this.underground(d);
      this.car(d);
      this.speech(d);
      this.due();
    } catch (err) {
      this.fail(err);
    }
  }

  // A sound that keeps playing: made when it can be heard, ended after a while of silence.
  keep(name, level, Make, dt, arg) {
    let layer = this.layers[name];
    if (level > 0.004) {
      if (!layer) layer = this.layers[name] = new Make(this, arg);
      layer.idle = 0;
      layer.level(level);
      return layer;
    }
    if (layer) {
      layer.level(0);
      if ((layer.idle += dt) > 2) {
        layer.end();
        this.layers[name] = null;
      }
    }
    return null;
  }

  after(seconds, run) {
    this.later.push({ at: this.clock + seconds, run });
  }

  due() {
    for (let i = this.later.length - 1; i >= 0; i--) {
      if (this.later[i].at > this.clock) continue;
      const { run } = this.later[i];
      this.later.splice(i, 1);
      run();
    }
  }

  // Where the ears are and what the player is doing.
  listen(d) {
    const { game, listener: l } = this;
    const { player, travel } = game;
    l.x = player.x;
    l.y = player.y;
    l.z = player.z;
    l.yaw = game.follow?.yaw ?? 0;
    l.ride = travel?.ride ?? null;
    l.car = game.mode?.isCar ? game.mode : null;
    l.under = !l.ride && !l.car && (!!travel?.room || (travel?.inside ?? 0) > 0.5);
    l.height = l.under ? 0 : player.y - (game.terrain?.at(l.x, l.z) ?? player.y);
    if ((this.timers.look -= d) <= 0) {
      this.timers.look = 0.5;
      if (!l.under) this.around.look(game.world, l.x, l.y, l.z, l.yaw);
    }
  }

  // ---------- the city ----------

  city(d) {
    const { game, listener: l, around } = this;
    const t = this.ctx.currentTime;
    const hours = game.hours;
    const inside = game.travel?.inside ?? 0;
    const open = l.under ? 0 : clamp(1 - inside, 0, 1);
    const inTrain = l.ride && l.ride.camera !== 2;
    glide(this.outdoor.frequency, inTrain ? 620 : l.car ? 2600 : this.open, t, 0.15);
    glide(this.hush.gain, inTrain ? 0.45 : l.car ? 0.6 : 1, t, 0.15);

    const high = step(9, 70, l.height);
    const rush = busy(hours);
    // Without the cars of the whole city only those in the jams are heard.
    const road = game.traffic ? around.road : game.jam?.loud ?? 0;
    const traffic = open * (game.traffic ? 0.16 + 0.84 * road : road) * (0.35 + 0.65 * rush) * (1 - 0.35 * high) * 0.27;
    this.keep('traffic', traffic, Traffic, d)?.set(road);
    this.keep('wind', inTrain || l.car ? 0 : open * step(8, 80, l.height) * 0.2, Wind, d);
    this.keep('rain', this.rain * open * (inTrain || l.car ? 0.4 : 1) * 0.24, Rain, d);
    const { fountains } = game, away = fountains?.away(l.x, l.z) ?? Infinity;
    const splash = this.keep('water', away < 150 ? (open * (inTrain || l.car ? 0.3 : 1) * 0.17) / (1 + (away / 16) ** 2) : 0, Water, d);
    if (splash) splash.set((((fountains.next.x - l.x) * Math.cos(l.yaw) - (fountains.next.z - l.z) * Math.sin(l.yaw)) / Math.max(away, 6)) * 0.7);

    const day = step(5.8, 7.2, hours) * (1 - step(18.7, 19.6, hours));
    const quietRoad = 1 - 0.45 * road;
    const crickets = (1 - day) * (0.35 + 0.65 * around.green) * quietRoad * (1 - high);
    const cicadas = ((1 - day) * (0.2 + 0.8 * around.green) * 0.45 + day * around.green * 0.3) * quietRoad * (1 - high * 0.7);
    const insects = this.keep('insects', Math.max(crickets, cicadas) > 0.02 ? open * (1 - this.rain * 0.7) * 0.17 : 0, Insects, d);
    insects?.set(crickets, cicadas);

    // single cars and motorbikes
    if (game.traffic && (this.timers.cars -= d) <= 0) {
      const rate = around.road * rush * 0.42;
      this.timers.cars = clamp(-Math.log(1 - Math.random()) / (rate + 0.001), 1.1, 14);
      if (open > 0.6 && !l.ride && around.near < 90) {
        const near = 1 / (1 + (around.near / 30) ** 2);
        const side = Math.random() < 0.5 ? -1 : 1;
        passBy(this, { side, away: clamp(around.near * rand(0.8, 1.4), 7, 80), speed: rand(8, 17), bike: Math.random() < 0.32, loud: (0.18 + 0.45 * near) * open * (1 - 0.3 * high) });
        if (Math.random() < 0.04) airBrake(this, around.side * 0.6, 0.04 * near + 0.01);
      }
    }
  }

  // Motorbikes that ride past between the cars of a jam.
  bikes(d) {
    const { game, listener: l } = this;
    if (!game.jam || (this.timers.bikes -= d) > 0) return;
    this.timers.bikes = 0.25;
    if (l.under || l.ride || (game.travel?.inside ?? 0) > 0.4) return;
    const bike = game.jam.coming(l.yaw);
    if (!bike) return;
    this.timers.bikes = 2 + Math.random() * 3;
    passBy(this, { side: bike.side, away: bike.away, speed: bike.speed, bike: true, loud: 0.42 / (1 + (bike.away / 30) ** 2) });
  }

  birds(d) {
    if ((this.timers.birds -= d) > 0) return;
    const { game, listener: l, around } = this;
    const hours = game.hours;
    const day = step(6, 7.1, hours) * (1 - step(18.6, 19.4, hours));
    // loudest at dawn, lively again before dusk
    const lively = 1 + 2 * Math.exp(-(((hours - 7.3) / 1.1) ** 2)) + Math.exp(-(((hours - 18) / 0.9) ** 2));
    const rate = 0.16 * day * lively * (0.45 + 1.8 * around.green) * (1 - 0.55 * (game.traffic ? around.road : game.jam?.loud ?? 0));
    this.timers.birds = clamp(-Math.log(1 - Math.random()) / (rate + 0.001), 0.3, 9);
    const open = l.under || l.ride || l.car ? 0 : (1 - step(12, 60, l.height) * 0.8) * (1 - this.rain * 0.85);
    if (rate < 0.01 || open < 0.1) return;
    bird(this, pickBird(hours, around.green), { pan: rand(-0.95, 0.95), far: rand(0.05, 0.95), loud: open * 0.8 });
  }

  // ---------- trains seen from outside ----------

  outside(d) {
    if ((this.timers.trains -= d) > 0) return;
    this.timers.trains = 0.2;
    this.scan();
    const { found, voices } = this;
    // keep the same voice on the same train
    for (const voice of voices) voice.used = false;
    for (const f of found) {
      f.voice = null;
      if (f.score <= 0) continue;
      for (const voice of voices) if (voice.id === f.id && !voice.used) f.voice = voice;
      if (f.voice) f.voice.used = true;
    }
    for (const f of found) {
      if (f.score <= 0 || f.voice) continue;
      for (const voice of voices) if (!voice.used && !f.voice) f.voice = voice;
      f.voice.used = true;
    }
    for (const f of found) if (f.voice) this.hear(f);
    for (const voice of voices) {
      if (voice.used || !voice.layer) continue;
      voice.layer.level(0);
      if ((voice.idle += 0.2) > 1.6) {
        voice.layer.end();
        voice.layer = null;
        voice.id = -1;
      }
    }
  }

  // Finds the two trains that sound loudest here.
  scan() {
    const { listener: l, found, point, probe } = this;
    const net = this.game.network;
    found[0].score = found[1].score = 0;
    if (!net || l.car) return;
    const inTunnel = l.ride && (this.game.travel?.inside ?? 0) > 0.5;
    const hidden = !!(l.under || inTunnel);
    for (let i = 0; i < net.lines.length; i++) {
      const line = net.lines[i];
      const half = (line.cars * line.carLen) / 2;
      for (let k = 0; k < line.count; k++) {
        if ((l.ride && l.ride.line === line && l.ride.k === k) || this.game.trains?.far(line, k)) continue;
        const t = net.train(line, k, probe);
        const path = line.paths[t.d];
        path.at(t.s, point);
        if (Math.abs(point[0] - l.x) > REACH + half || Math.abs(point[2] - l.z) > REACH + half) continue;
        // above ground you do not hear the trains in the tunnels, below ground only those
        if (deep(path, t.s) !== hidden) continue;
        // the nearest part of the train: its front, middle or back
        let best = Infinity, bx = 0, bz = 0;
        for (let end = -1; end <= 1; end++) {
          path.at(t.s + end * half, point);
          const d = Math.hypot(point[0] - l.x, point[1] - l.y, point[2] - l.z);
          if (d < best) {
            best = d;
            bx = point[0];
            bz = point[2];
          }
        }
        if (best > REACH) continue;
        const score = (0.25 + Math.min(1, t.v / 12)) / (1 + (best / 26) ** 2);
        const slot = found[0].score <= found[1].score ? found[0] : found[1];
        if (score <= slot.score) continue;
        slot.score = score;
        slot.id = i * 1000 + k;
        slot.distance = best;
        slot.v = t.v;
        slot.push = t.push;
        slot.x = bx;
        slot.z = bz;
        slot.linear = line.id === 'KJ';
        slot.rubber = line.type === 'Monorail';
      }
    }
  }

  hear(f) {
    const { listener: l } = this;
    const voice = f.voice;
    voice.layer ??= new TrainVoice(this);
    voice.idle = 0;
    if (voice.id !== f.id) {
      voice.id = f.id;
      voice.last = f.distance;
      voice.doppler = 1;
    }
    // coming closer sounds higher, going away lower
    const closing = clamp((f.distance - voice.last) / 0.2, -45, 45);
    voice.last = f.distance;
    voice.doppler += (343 / (343 + closing) - voice.doppler) * 0.5;
    const w = voice.what;
    w.distance = f.distance;
    w.v = f.v;
    w.push = f.push;
    w.pan = ((f.x - l.x) * Math.cos(l.yaw) - (f.z - l.z) * Math.sin(l.yaw)) / Math.max(f.distance, 12);
    w.doppler = voice.doppler;
    w.linear = f.linear;
    w.rubber = f.rubber;
    w.echo = l.under ? 0.55 : 0;
    w.hush = l.ride && l.ride.camera !== 2 ? 0.35 : l.under ? 0.8 : 1;
    voice.layer.set(w);
  }

  // ---------- inside a train ----------

  riding(d) {
    const { game, listener: l, ridden } = this;
    const ride = l.ride;
    if (!ride) {
      ridden.ride = null;
      this.keep('ride', 0, RideSound, d);
      return;
    }
    const t = ride.now;
    const station = t.stop?.station ?? null;
    if (ridden.ride !== ride) {
      // another train: forget the old one
      this.layers.ride?.end();
      this.layers.ride = null;
      ridden.ride = ride;
      ridden.station = station;
      ridden.since = 0;
      ridden.tell = !station;
      this.doorState.open = t.doors;
      this.doorState.warned = false;
      this.later.length = 0;
    }
    const outside = ride.camera === 2;
    const path = ride.line.paths[t.d];
    const now = this.rideNow;
    now.v = t.v;
    now.push = t.push;
    now.outside = outside;
    now.tunnel = deep(path, t.s) ? 1 : (game.travel.inside ?? 0) > 0.5 ? 1 : 0;
    this.keep('ride', 0.46, RideSound, d, motorOf(ride.line))?.set(d, now);

    if (station && !ridden.station) this.arrive(t.stop);
    else if (!station && ridden.station) {
      ridden.since = 0;
      ridden.tell = true;
      this.doorState.warned = false;
    }
    ridden.station = station;
    // ten seconds after leaving: where the train goes next
    if (!station && ridden.tell) {
      ridden.since += d;
      if (ridden.since >= 10 || (t.left < 24 && ridden.since >= 3)) {
        ridden.tell = false;
        if (t.left > 9) this.tell(nextText(t.next));
      }
    }
    this.doors(this.doorState, t.doors, t.left, !!station, outside ? 0.6 : 1, 0);
  }

  arrive(stop) {
    const loud = this.listener.ride?.camera === 2 ? 0.6 : 1;
    this.ridden.tell = false;
    this.doorState.warned = false;
    airRelease(this, { loud: 0.6 * loud });
    melody(this, 'open', { loud: 0.12 * loud, echo: 0.15 });
    this.tell(arriveText(this.game.network, stop), 1.5);
  }

  // A soft two-note chime, then the words.
  tell(words, wait = 0) {
    if (!this.voice) return;
    this.after(wait, () => {
      melody(this, 'speak', { loud: 0.09, echo: 0.2 });
      this.after(0.9, () => this.voice && this.announcer.announce(words));
    });
  }

  // Follows the doors of one train and makes their sounds. state remembers how they were.
  doors(state, open, left, standing, loud, pan) {
    const was = state.open;
    state.open = open;
    if (loud < 0.03) return;
    if (standing) {
      if (was <= 0 && open > 0 && open < 0.6) doorSlide(this, true, { loud, pan });
      if (!state.warned && left < 5.1 && left > 1.6 && open > 0.99) {
        state.warned = true;
        melody(this, 'close', { loud: 0.12 * loud, pan, echo: 0.15 });
      }
      if (was >= 0.999 && open < 0.999 && left < 4) {
        doorSlide(this, false, { loud, pan });
        doorBeeps(this, { loud: 0.06 * loud, pan, echo: 0.12 });
      }
    }
    if (was > 0 && was < 0.4 && open <= 0) doorShut(this, { loud, pan });
  }

  // ---------- on a platform ----------

  platform() {
    const { game, listener: l } = this;
    const at = game.travel?.at;
    const trains = game.trains;
    if (l.ride || !at?.on || !trains) {
      if (this.edges.size) this.edges.clear();
      return;
    }
    const { st } = at.s;
    for (let i = 0; i < at.edges.length; i++) {
      const edge = at.edges[i];
      let state = this.edges.get(edge);
      if (!state) this.edges.set(edge, (state = { open: 0, warned: false, here: true, fresh: true }));
      let train = null;
      for (let k = 0; k < edge.stops.length; k++) {
        const q = edge.stops[k].train;
        if (q && q.frame === trains.frame) train = q;
      }
      const gap = Math.abs((edge.side < 0 ? edge.p.a(at.u) : edge.p.b(at.u)) - at.v);
      const loud = 0.75 / (1 + (gap / 8) ** 2);
      // towards the edge, seen from where the camera looks
      const pan = 0.6 * edge.side * (-st.tz * Math.cos(l.yaw) - st.tx * Math.sin(l.yaw));
      if (!train) {
        state.here = false;
        state.open = 0;
        state.warned = false;
      } else {
        if (!state.here && !state.fresh) {
          airRelease(this, { loud, pan });
          melody(this, 'open', { loud: 0.11 * loud, pan, echo: 0.3, long: l.under });
        }
        if (state.fresh) state.open = train.doors;
        state.here = true;
        this.doors(state, train.doors, train.left, true, loud, pan);
      }
      state.fresh = false;
    }
  }

  // ---------- stations ----------

  // Connects the echo of the big halls while it is needed, and a little longer for its tail.
  hallSound(needed, d) {
    if (needed) {
      this.hallLeft = 3;
      if (!this.hallOn) this.long.connect(this.hallEcho);
      this.hallOn = true;
    } else if (this.hallOn && (this.hallLeft -= d) <= 0) {
      this.long.disconnect();
      this.hallOn = false;
    }
  }

  underground(d) {
    const { game, listener: l } = this;
    const s = l.ride ? null : game.travel?.room;
    // a train standing underground with its doors open lets the hall in
    const now = l.ride?.now;
    const through = now?.stop?.station.kind === 'under' ? 0.13 * now.doors : 0;
    this.hallSound(!!s || l.under || through > 0, d);
    this.keep('hall', s ? 0.17 : through, Hall, d);
    // the nearest escalator
    let near = Infinity, side = 0;
    if (s?.lifts) {
      const { st } = s;
      for (let i = 0; i < s.lifts.length; i++) {
        const q = s.lifts[i];
        const u = q.k * 13;
        const x = st.x + st.tx * u - st.tz * q.z - l.x, z = st.z + st.tz * u + st.tx * q.z - l.z;
        const away = Math.hypot(x, z);
        if (away < near && Math.abs(st.y + q.y - l.y) < 5) {
          near = away;
          side = (x * Math.cos(l.yaw) - z * Math.sin(l.yaw)) / Math.max(away, 4);
        }
      }
    }
    // Stations whose rooms are all built have escalators of their own.
    const own = s?.passage?.rolling(l.x, l.y, l.z);
    if (own && own.away < near) {
      near = own.away;
      side = ((own.x - l.x) * Math.cos(l.yaw) - (own.z - l.z) * Math.sin(l.yaw)) / Math.max(near, 4);
    }
    const loud = 0.3 / (1 + (near / 6) ** 2);
    const escalator = this.keep('escalator', loud > 0.025 ? loud : 0, Escalator, d);
    if (escalator?.pan.pan) glide(escalator.pan.pan, side * 0.8, this.ctx.currentTime, 0.2);

    // ticket gates beep as you walk through
    const at = game.travel?.at;
    if (!at?.hall) {
      this.gateV = null;
      return;
    }
    if (this.gateV !== null && passedGates(at.s, this.gateU, this.gateV, at.u, at.v)) gateBeep(this);
    this.gateU = at.u;
    this.gateV = at.v;
  }

  // ---------- driving ----------

  car(d) {
    const { car } = this.listener;
    if (!!car !== this.driving) {
      // a car door on the way in and out; a motorbike has none
      if (!(car?.bike ?? this.rode)) doorShut(this, { loud: 0.6 });
      this.driving = !!car;
      if (car) this.rode = car.bike;
    }
    this.keep('engine', car ? 0.6 : 0, Engine, d)?.set(d, car?.speed || 0, car?.bike);
  }

  // ---------- footsteps ----------

  floor() {
    const { game } = this;
    const { travel, player } = game;
    if (travel?.ride) return 'train';
    if (travel?.station) return 'tile';
    const ground = game.terrain?.at(player.x, player.z) ?? player.y;
    return player.y - ground < 0.02 && this.around.lawn(game.world, player.x, player.z) ? 'grass' : 'street'; // pavements and all that is laid on the land are higher
  }

  footfall(floor, options) {
    const { travel } = this.game;
    const under = !!travel?.room && !travel.ride;
    const echo = travel?.ride ? 0.1 : travel?.station ? 0.3 : 0;
    footstep(this, floor, { echo, long: under, ...options });
  }

  footsteps(dt) {
    const { game, walk } = this;
    const { player } = game;
    if (game.mode?.isCar) return void (walk.beat = null);
    // a step every time a foot touches the ground, see phase() in gait.js
    const beat = Math.floor(player.step / Math.PI - 0.5);
    walk.rest = player.speed > 0.2 ? 0 : walk.rest + dt; // whoever stops still puts one foot down
    const jumping = !game.travel?.ride && player.ground === false;
    if (jumping) walk.air += dt;
    else {
      if (walk.air > 0.18) {
        const floor = this.floor();
        this.footfall(floor, { hard: true, loud: 1.1 });
        this.footfall(floor, { hard: true, loud: 0.7, when: 0.035, side: -1 });
      }
      walk.air = 0;
    }
    if (beat === walk.beat) return;
    const moved = walk.beat !== null && Math.abs(beat - walk.beat) < 3;
    walk.beat = beat;
    if (!moved || jumping || walk.rest > 0.5) return;
    walk.foot = -walk.foot;
    const run = player.speed > 4.4;
    this.footfall(this.floor(), { hard: run, loud: run ? 1 : 1.05 + Math.min(0.3, player.speed * 0.08), side: walk.foot });
  }

  // ---------- speech ----------

  speech(d) {
    this.announcer.update(d);
    glide(this.duck.gain, this.announcer.busy ? DUCK : 1, this.ctx.currentTime, 0.18);
  }
}

// Is this place on a train's way inside a tunnel?
function deep(path, s) {
  const list = path.deep;
  for (let i = 0; i < list.length; i++) if (s >= list[i][0] && s <= list[i][1]) return true;
  return false;
}
