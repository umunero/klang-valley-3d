// The arrow on the camera picture: leads somebody who really stands in the street to the entrance of a station, along the streets.
// The picture and the position stay on the device: nothing here keeps or sends them. Without a camera the arrow stands on a dark ground.

import './camera.css';
import { latToZ, lonToX } from '../../shared/geo.js';
import { siteOf } from '../../shared/stations.js';
import { handheld } from '../core/settings.js';
import { Compass, FAR, ROUGH, Trail, lost, minutes, round, towards, turnText } from '../transit/pointing.js';
import { StreetWay } from '../world/streetway.js';
import { el, setText, show, tap } from './dom.js';
import { farText } from './finder.js';
import { icon } from './icons.js';

const THERE = 25; // metres from an entrance that count as being there
const NEARBY = 45; // the same where the map does not know the real entrance
const AGAIN = 12e3; // milliseconds until another way is looked for
const OLD = 15e3; // a position older than this says nothing any more
const STEADY = 400; // milliseconds that new words have to be right before they are shown
const NS = 'http://www.w3.org/2000/svg';

export const canPoint = () => handheld() && !!navigator.geolocation && globalThis.isSecureContext !== false;

// Only for some raised stations the real stairs are known, for the others the data script chose a place. See shared/stations.js.
export const knows = (st) => {
  const exits = siteOf(st)?.exits;
  return st.kind === 'under' || Object.values(st.codes).some((c) => exits?.[c]);
};

function drawArrow() {
  const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', 'M50 6L88 50H66V94H34V50H12Z');
  svg.append(path);
  return svg;
}

export class CameraScreen {
  constructor(ui) {
    this.full = true; // nothing of the city can be seen behind it
    this.ui = ui;
    this.back = 'map';
    this.turn = 0; // of the arrow as it is drawn
    this.run = 0; // counts how often it was started: answers for an older one are too late
    this.moved = (e) => this.compass.take(e, globalThis.screen?.orientation?.angle ?? globalThis.orientation ?? 0);
    this.shown = () => (document.hidden ? this.dark() : this.light());
    this.build();
  }

  build() {
    this.video = el('video.kv-cam-video', { muted: true, autoplay: true });
    this.video.setAttribute('playsinline', '');
    this.arrow = drawArrow();
    this.arrowBox = el('div.kv-cam-arrow', { hidden: true }, this.arrow);
    this.title = el('h2.kv-cam-title');
    this.far = el('div.kv-cam-far');
    this.words = el('div.kv-cam-words', { role: 'status' });
    this.note = el('p.kv-cam-note');
    const close = tap(el('button.kv-btn.kv-btn--icon', { type: 'button', 'aria-label': 'Close the camera' }, icon('close', 20)), () => this.leave());
    this.ready = tap(el('button.kv-btn.kv-btn--main', { type: 'button', hidden: true }), () => this.leave());
    this.live = el('div.kv-cam-live', { hidden: true }, this.arrowBox, el('div.kv-panel.kv-cam-foot', this.words, this.note, this.ready));
    // A real click: for an iPhone only that counts as a wish of the person, and it asks them for the movement of the phone.
    this.go = el('button.kv-btn.kv-btn--main', { type: 'button' }, icon('camera', 22), 'Open the camera');
    this.go.addEventListener('click', () => this.start());
    this.intro = el('div.kv-panel.kv-cam-intro',
      el('p', 'An arrow on the picture of your camera shows you the way along the streets.'),
      el('ul', el('li', 'Your phone asks for the camera, your position and its movement. Please allow them.'),
        el('li', 'The picture and your position stay on this phone.'),
        el('li', 'The arrow can be some metres wrong. Look at the traffic, not only at the phone.')),
      this.go);
    this.node = el('div.kv-screen.kv-cam', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'The way with the camera' },
      this.video, el('div.kv-panel.kv-cam-head', el('div', this.title, this.far), close), this.intro, this.live);
  }

  // ids: the stations to go to, one place with several platforms. back: the screen to go back to.
  open({ ids, name, back = 'map' }) {
    const { network, planner } = this.ui.finder;
    this.back = back;
    this.name = name;
    this.goals = ids.flatMap((id) => {
      const st = network.stations[id];
      // Only the exits with stairs: that the footbridges really lead into the hall was not seen in photos.
      return planner.exits[id].filter((e) => !e.way).map(({ x, z }, i) => ({ x, z, known: knows(st), exit: st.exits?.[i]?.name }));
    });
    setText(this.title, `To ${name} station`);
    setText(this.far, '');
    show(this.intro, true);
    show(this.live, false);
  }

  // Everything that asks for a permission comes at once, while the click still counts.
  start() {
    const run = ++this.run;
    this.compass = new Compass();
    this.here = this.trail = this.goal = this.trouble = null;
    this.there = this.straight = this.busy = false;
    this.asked = -Infinity;
    this.said = this.next = '';
    this.arrowBox.hidden = this.ready.hidden = true;
    show(this.intro, false);
    show(this.live, true);
    this.say('Finding where you are', 'Stand still for a moment, away from walls and roofs.', true);
    const listen = () => {
      if (run !== this.run) return;
      for (const type of ['deviceorientationabsolute', 'deviceorientation']) addEventListener(type, this.moved);
    };
    const ask = globalThis.DeviceOrientationEvent?.requestPermission;
    // Whatever the answer is: with a no nothing comes, and then the way they walk has to do.
    if (ask) ask.call(DeviceOrientationEvent).then(listen, listen);
    else listen();
    this.watch = navigator.geolocation.watchPosition((p) => this.place(p), (err) => this.unplaced(err), { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
    document.addEventListener('visibilitychange', this.shown);
    this.light();
  }

  // ---------- the picture ----------

  async light() {
    const run = this.run;
    if (this.stream || this.lighting) return;
    this.lighting = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } });
      if (run !== this.run || document.hidden) return stream.getTracks().forEach((t) => t.stop()); // closed meanwhile
      this.stream = stream;
      this.video.srcObject = stream;
      await this.video.play();
      this.awake ??= await navigator.wakeLock?.request('screen').catch(() => null);
      if (run !== this.run) this.dark();
    } catch (err) {
      console.warn('camera', err.message); // the arrow works without it
    } finally {
      this.lighting = false;
      if (run !== this.run && this.watch !== undefined) this.light(); // closed and opened again meanwhile
    }
    return undefined;
  }

  // The camera is off as soon as nobody looks at it.
  dark() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = this.video.srcObject = null;
    this.awake?.release?.().catch(() => {});
    this.awake = null;
  }

  // ---------- where they are ----------

  place({ coords: { latitude, longitude, accuracy, heading, speed } }) {
    this.here = { x: lonToX(longitude), z: latToZ(latitude), accuracy, at: performance.now() };
    this.trouble = null;
    this.compass.walked(heading, speed);
    this.seek();
  }

  unplaced(err) {
    if (err.code === 1) this.trouble = ['Your position is not allowed', 'Allow it for this page in the settings of your phone, then open the camera again. The map shows the way, too.'];
    else if (!this.here || performance.now() - this.here.at > OLD) this.trouble = ['Your phone does not find your position', 'Go out from under the roof and wait a moment.'];
  }

  // The way along the streets, when there is none yet or they have left it.
  async seek() {
    const { here, run } = this, now = performance.now();
    if (this.there || here.accuracy > ROUGH || this.distance(here) > FAR || this.busy) return;
    if (this.trail && !this.straight && !lost(this.trail.at(here, here.accuracy).off, here.accuracy)) return;
    if (now - this.asked < AGAIN) return;
    this.asked = now;
    this.busy = true;
    this.helper ??= new StreetWay();
    let points = null;
    try {
      points = await this.helper.find(here, this.goals);
    } catch (err) {
      console.warn('way', err.message);
    }
    if (run !== this.run) return;
    this.busy = false;
    this.straight = !points;
    const goal = points?.at(-1) ?? this.near(here);
    this.goal = this.goals.find((g) => g.x === goal.x && g.z === goal.z) ?? this.near(here);
    this.trail = new Trail(here, points ?? [this.goal]);
  }

  near = (p) => this.goals.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a));

  distance(p) {
    const g = this.near(p);
    return Math.hypot(g.x - p.x, g.z - p.z);
  }

  // ---------- what is shown ----------

  update(dt) {
    if (this.live.hidden || this.there) return;
    const { here, compass, trail } = this;
    if (this.trouble) return this.stay(...this.trouble);
    if (!here) return;
    if (here.accuracy > ROUGH) return this.stay('Your position is not clear yet', `Your phone knows it only to ${farText(here.accuracy)}. Go where you can see the sky.`);
    const away = this.distance(here);
    if (away > FAR) return this.stay('Too far to walk', `${this.name} station is ${farText(away)} from here. Take a train or a car.`);
    const near = this.near(here);
    if (away < (near.known ? THERE : NEARBY)) return this.arrive(near);
    if (!trail) return this.stay('Looking for the way', '');
    const { x, z, metres } = trail.at(here, here.accuracy);
    setText(this.far, `${farText(metres)}, ${minutes(metres)} min on foot`);
    if (compass.heading === null) return this.stay('Walk a few steps', 'Then the arrow knows which way you look.', true);
    const turn = round(towards(here, { x, z }) - compass.heading);
    this.turn = round(this.turn + round(turn - this.turn) * Math.min(1, dt * 8));
    this.arrow.style.transform = `rotateX(55deg) rotateZ(${this.turn.toFixed(3)}rad)`;
    show(this.arrowBox, true);
    this.say(turnText(turn), this.straight ? 'The streets could not be loaded. The arrow points straight to the station: follow the footpaths.'
      : !compass.sure ? 'The compass is not sure. Move the phone like the figure 8.'
        : here.accuracy > 35 ? `Your position is only good to ${farText(here.accuracy)}.` : '');
    return undefined;
  }

  // Words without an arrow.
  stay(words, note, far = false) {
    show(this.arrowBox, false);
    if (!far) setText(this.far, '');
    this.say(words, note, true);
  }

  // Not to and fro between two words when the hand shakes.
  say(words, note, now = false) {
    setText(this.note, note);
    show(this.note, !!note);
    const time = performance.now();
    if (words !== this.next) [this.next, this.since] = [words, time];
    if (words === this.said || (!now && this.said && time - this.since < STEADY)) return;
    this.said = words;
    setText(this.words, words);
  }

  arrive({ known, exit }) {
    this.there = true;
    this.stay(known && exit ? `You are at entrance ${exit}` : `You are close to ${this.name} station`,
      known ? 'Look for the sign of the station and go in.' : 'Look for the sign of the station. The entrance can be on the other side.');
    this.ready.textContent = this.back === 'learn' ? 'Go on with the lesson' : 'Done';
    show(this.ready, true);
    this.rest();
  }

  // The phone has nothing to measure any more.
  rest() {
    if (this.watch !== undefined) navigator.geolocation.clearWatch(this.watch);
    this.watch = undefined;
    for (const type of ['deviceorientationabsolute', 'deviceorientation']) removeEventListener(type, this.moved);
    document.removeEventListener('visibilitychange', this.shown);
    this.dark();
  }

  leave() {
    this.ui.open(this.back);
  }

  close() {
    this.run++;
    this.there = false;
    this.rest();
    this.helper?.close();
    this.helper = null;
  }
}
