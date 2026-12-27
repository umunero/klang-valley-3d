// What the avatar wears: shells around the body, shoes, hair and the things somebody carries. At the end is the one person the owner chose
// (25 December 2026): a traveller of about fifty-five in a batik shirt. The student and the office worker are in commit 835a39b, see
// docs/handover/avatar.md. Shells follow the same rings as the body, a little wider, so a sleeve never leaves its arm.

import { ARM_Z, B, BUILT } from './rig.js';
import { ACCENT, ARM, BAG, BOTTOM, COLLAR, DARK, FOOT, HAIR, LEG, Mesh, NECK, PLAIN, SHOE, SKIN, SLEEVE, SLOT, SOLE, TOP, TOP2, TORSO, TRIM, at, bone, faceX, head, hand, lerp, skullHalf, skullRing, smooth01 } from './avatar-shape.js';

const LIGHT = SLOT.light;

// The trunk of a man of 1.75 m: y, front, back, half the width.
const TORSO_TABLE = [[0.74, 0.098, 0.098, 0.134], [0.82, 0.114, 0.116, 0.168], [0.92, 0.121, 0.122, 0.18], [1.0, 0.115, 0.108, 0.17], [1.08, 0.106, 0.1, 0.15], [1.16, 0.11, 0.098, 0.154], [1.24, 0.12, 0.1, 0.17], [1.31, 0.121, 0.1, 0.172], [1.37, 0.108, 0.097, 0.176], [1.41, 0.092, 0.09, 0.18], [1.43, 0.08, 0.082, 0.178], [1.45, 0.068, 0.073, 0.145], [1.47, 0.059, 0.064, 0.112], [1.485, 0.054, 0.058, 0.082], [1.5, 0.05, 0.054, 0.058]];
const GRID = [0.74, 0.8, 0.86, 0.92, 0.98, 1.04, 1.1, 1.16, 1.22, 1.28, 1.34, 1.38, 1.415, 1.45, 1.48];
const FIG = { sh: 1, wa: 1, hp: 1, belly: 0, bust: 0, back: 0, hpd: 0, limb: 1, arm: 1 }; // arm: 1 is 0.45 m from outside to outside, with sleeves (a woman 0.40 m)

// A ring around the trunk. fig: how this person is built. t: thickness of what is worn.
function trunk(y, fig, t = 0) {
  let [f, b, h] = at(TORSO_TABLE, y);
  const hips = 1 - smooth01((y - 0.9) / 0.12), waist = smooth01((y - 0.95) / 0.08) * (1 - smooth01((y - 1.15) / 0.08)), chest = smooth01((y - 1.18) / 0.12) * (1 - smooth01((y - 1.4) / 0.05)), top = smooth01((y - 1.25) / 0.14) * (1 - smooth01((y - 1.44) / 0.05));
  h *= 1 + (fig.hp - 1) * hips + (fig.wa - 1) * waist + (fig.sh - 1) * top;
  f += fig.belly * waist + fig.bust * chest + fig.hpd * hips;
  b += fig.back * chest;
  return [(f - b) / 2, y, 0, (f + b) / 2 + t, h + t];
}
const grid = (y0, y1) => [y0, ...GRID.filter((y) => y > y0 + 0.012 && y < y1 - 0.012), y1];
// A point on the trunk at a height and an angle (0 in front, a quarter turn to the right), t further out
function wrap(y, th, fig, t) {
  const [cx, , , a, b] = trunk(y, fig, t);
  return [cx + a * Math.cos(th), y, b * Math.sin(th)];
}

// What an arm is, by height: the radius, and where its middle is (s is -1 for the left).
const ARM_R = [[0.855, 0.026], [0.9, 0.029], [0.95, 0.034], [1.03, 0.04], [1.105, 0.037], [1.2, 0.04], [1.3, 0.043], [1.37, 0.047], [1.395, 0.047]];
// the middle of the arm goes through the joints of the skeleton: the shoulder, the elbow and the wrist (aw: how wide the shoulders are)
const armZ = (y, s, aw) => s * aw * (y > 1.105 ? ARM_Z[0] + ((1.395 - y) / 0.29) * (ARM_Z[1] - ARM_Z[0]) : ARM_Z[1] + ((1.105 - y) / 0.25) * (ARM_Z[2] - ARM_Z[1]));
const CAP = 0.042; // how high a sleeve rises over the joint of the shoulder: a round shoulder
const ARM_Y = [0.9, 1.03, 1.07, 1.14, 1.2, 1.3, 1.37];
function armRings(s, y0, y1, t, limb = 1, aw = 1) {
  const ys = [y0, ...ARM_Y.filter((y) => y > y0 + 0.02 && y < y1 - 0.02)];
  if (y1 > 1.4) ys.push(1.395, 1.395 + CAP * 0.55, 1.395 + CAP * 0.86, 1.395 + CAP * 0.985);
  else ys.push(y1);
  return ys.map((y) => {
    const r = y <= 1.395 ? at(ARM_R, y)[0] * limb + t : (at(ARM_R, 1.395)[0] * limb + t) * Math.sqrt(Math.max(0.01, 1 - ((y - 1.395) / CAP) ** 2));
    return [0, y, armZ(Math.min(y, 1.395), s, aw), r, r];
  });
}

// Legs: radius by height, from the ankle up.
const LEG_R = [[0.05, 0.039], [0.2, 0.044], [0.32, 0.051], [0.42, 0.055], [0.5, 0.054], [0.6, 0.065], [0.72, 0.078], [0.82, 0.087], [0.92, 0.092], [1.02, 0.096]];
const LEG_Y = [0.12, 0.22, 0.34, 0.43, 0.49, 0.55, 0.64, 0.76, 0.88, 0.97];
function legRings(s, y0, y1, t, limb = 1, flare = 0, wide = 0) {
  const ys = LEG_Y.filter((y) => y > y0 + 0.02 && y < y1 - 0.03);
  return [y0, ...ys, y1].map((y) => {
    const top = smooth01((y - 0.78) / 0.22); // the thigh runs into the hip
    const r = at(LEG_R, y)[0] * limb + t + flare * (1 - smooth01((y - y0) / 0.1)) + wide * smooth01((0.85 - y) / 0.8) - 0.032 * top;
    return [y < 0.45 ? -0.004 : 0.003, y, s * (0.09 + 0.0015 * y - 0.016 * top), r, r * 0.97];
  });
}

// ---------- the pieces of clothes ----------

// Below the hips a shirt hangs from the hips, but the sides ride on the thighs a little (more, the lower they are), so that a leg
// that swings does not come out through the hem
const skirt = (x, y, z, px, py, pz) => {
  if (y > 0.93 || pz === undefined) return TORSO(x, y);
  return [B.hips, pz < 0 ? B.thighL : B.thighR, smooth01((0.93 - y) / 0.14) * 0.6 * smooth01(Math.abs(pz) / 0.08)];
};

// The shoulders of a shirt follow the arm halfway at the tip of the shoulder, so that a shoulder rises with the arm and does not stay behind
const shoulders = (x, y, z, px, py, pz) => {
  if (pz === undefined || y < 1.3 || y > 1.5) return TORSO(x, y);
  const k = 0.55 * smooth01((Math.abs(pz) - 0.1) / 0.07) * smooth01((y - 1.3) / 0.06) * (1 - smooth01((y - 1.455) / 0.03));
  return k < 0.01 ? TORSO(x, y) : [B.chest, pz < 0 ? B.uarmL : B.uarmR, k];
};
const hung = (x, y, z, px, py, pz) => (y < 0.93 ? skirt(x, y, z, px, py, pz) : shoulders(x, y, z, px, py, pz));

// loose: how much room there is round the waist and the hips (a shirt that is worn outside the trousers and hangs from the chest)
// curve: how much higher the hem is at the sides than in front and behind (a shirt tail), slit: a short opening in each side seam,
// folds: how deep the soft folds are, from the waist down to the hem
function shirt(m, fig, { hem, t = 0.01, flare = 0, slot = TOP, top = 1.485, sides = 20, loose = 0, curve = 0, slit = 0, folds = 0, buttons = [] }) {
  if (m.level === PLAIN) t += 0.008; // with few rings the trousers would show through at the hips
  // below the hips a shirt hangs straight down
  // (and a little looser than on the trunk, so that the thighs stay inside)
  const out = (y) => t + 0.006 * smooth01((1 - y) / 0.12) + flare * (1 - smooth01((y - hem) / 0.09)) + loose * smooth01((1.34 - y) / 0.3);
  const ring = (y) => (y < 0.92 ? [...trunk(0.92, fig, out(y))].map((v, i) => (i === 1 ? y : v)) : trunk(y, fig, out(y)));
  // the hem is a smooth curve (lowest in front and behind); on the fine level the side seams are open a little way above it
  const sew = m.level === PLAIN ? 0 : slit;
  const edge = (th) => hem + curve * Math.sin(th) ** 2 + sew * Math.exp(-(((Math.abs(th) - Math.PI / 2) / 0.1) ** 2));
  const fold = (th, y) => folds * smooth01((1.26 - y) / 0.3) * (0.6 * Math.sin(5 * th + 0.6) + 0.4 * Math.sin(8 * th + 2.1));
  const rings = grid(hem, top).map(ring);
  m.tube(rings, { sides, slot, skin: hung, caps: 'none', floor: curve || sew ? edge : null, dent: folds ? (th, y) => -fold(th, y) : null });
  // Buttons down the front, each sitting on the cloth as it is drawn: flat between two rings
  const front = (y) => {
    const i = Math.max(1, rings.findIndex((r) => r[1] >= y)), [a, b] = [rings[i - 1], rings[i]], k = (y - a[1]) / (b[1] - a[1]);
    return lerp(a[0] + a[3] - -fold(0, a[1]), b[0] + b[3] - -fold(0, b[1]), k);
  };
  for (const y of buttons) {
    const x = front(y);
    m.tube([[x - 0.002, y, 0, 0.0056, 0.0056], [x + 0.0028, y, 0, 0.0048, 0.0048]], { sides: 6, slot: TRIM, skin: hung, caps: 'end', thin: false, fine: true, ref: [0, 1, 0] });
  }
}

// flare: how much wider a sleeve is at its end than the arm in it (a loose short sleeve), hem: the height of the turned edge
function sleeves(m, fig, { end, t, slot = TOP, flare = 0, hem = 0 }) {
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    const open = ([x, y, z, a, b]) => { const e = flare * smooth01((1.34 - y) / 0.16); return [x, y, z, a + e, b + e]; };
    m.tube(armRings(s, end, 1.5, t, fig.limb, fig.arm).map(open), { sides: 12, slot: slot + SLEEVE, skin: ARM(k), caps: 'start' });
    // the turned edge: a short band a little thicker than the sleeve (the stitch is painted, see avatar.js)
    if (hem) {
      const band = [end, end + hem].map((y) => open(armRings(s, y, y + 0.03, t, fig.limb, fig.arm)[0])).map(([x, y, z, a, b]) => [x, y, z, a + 0.0035, b + 0.0035]);
      m.tube(band, { sides: 12, slot: slot + SLEEVE, skin: ARM(k), caps: 'none', thin: false });
    }
  }
}

// The arms without sleeves: the part that shows
function forearms(m, fig, from) {
  for (const s of [-1, 1]) m.tube(armRings(s, 0.9, from, 0.0, fig.limb, fig.arm), { sides: 10, slot: SKIN, skin: ARM(s < 0 ? 'L' : 'R'), caps: 'start' });
}

function trousers(m, fig, { t = 0.012, hem = 0.05, slot = BOTTOM, belt = true, flare = 0, wide = 0, waist = 1.04 }) {
  // (its lower edge goes in between the thighs: under the hem of the shirt, higher at the sides, it would show as a rim)
  const hips = (y) => { const [x, , z, a, b] = trunk(y, fig, Math.max(0.004, t - 0.005)), k = 1 - 0.3 * (1 - smooth01((y - 0.76) / 0.1)); return [x, y, z, a * k, b * k]; };
  m.tube(grid(0.76, waist).map(hips), { sides: 20, slot, skin: TORSO, caps: 'none' });
  for (const s of [-1, 1]) m.tube(legRings(s, hem, 1.0, t, fig.limb, flare, wide), { sides: 12, slot, skin: LEG(s < 0 ? 'L' : 'R'), caps: 'end' });
  if (belt) m.tube([trunk(1.02, fig, t + 0.004), trunk(1.045, fig, t + 0.004)], { sides: 20, slot: DARK, skin: TORSO, caps: 'none', thin: false });
}

// A shoe, from heel to toe. spec: how high the sole is, how high the shoe goes, how long and pointed.
function shoe(m, s, { sole = 0.028, high = 1, round = 1, toe = 0.222, upper = SHOE, midsole = TRIM, wide = 1, lace = false } = {}) {
  const k = s < 0 ? 'L' : 'R', z = s * 0.09, w = FOOT(k);
  const T = (x, yc, a, b) => [x, yc, z, a, b * wide];
  m.tube([T(-0.066, sole / 2, sole / 2, 0.028), T(-0.04, sole / 2, sole / 2, 0.037), T(0.03, sole / 2, sole / 2, 0.043), T(0.12, sole / 2, sole / 2, 0.047), T(0.19, sole / 2 + 0.004, sole / 2 - 0.002, 0.041), T(toe, sole / 2 + 0.01, sole / 2 - 0.008, 0.022)], { sides: 8, slot: midsole, skin: w, ref: [0, 1, 0], round: 0.55, caps: 'both', thin: false });
  m.tube([T(-0.064, 0.06, 0.034, 0.027), T(-0.04, 0.066, 0.041, 0.035), T(0.03, 0.063, 0.039, 0.04), T(0.11, 0.05, 0.026, 0.046), T(0.17, 0.044, 0.02, 0.041), T(0.205, 0.04, 0.013, 0.03), T(toe - 0.004, 0.036, 0.007, 0.012)].map(([x, y, zz, a, b]) => [x, y + (sole - 0.028) * 0.8, zz, a * (high < 1 ? 0.8 : 1), b]), { sides: 10, slot: upper, skin: w, ref: [0, 1, 0], round, caps: 'both', thin: false });
  if (lace) m.tube([T(0.015, 0.098, 0.006, 0.026), T(0.05, 0.088, 0.006, 0.03), T(0.09, 0.075, 0.006, 0.032)], { sides: 5, slot: TRIM, skin: w, ref: [0, 1, 0], caps: 'both', fine: true });
}

const hairline = (front, side, back) => (th) => {
  const a = Math.abs(th);
  return a < 0.5 ? front : a < 1.5 ? lerp(front, side, smooth01((a - 0.5) / 1.0)) : lerp(side, back, smooth01((a - 1.5) / 1.64));
};

// Over the crown the hair is a bigger egg round the skull. side and top say how much bigger it is at the widest place and on top.
const WIDEST = 1.66, EGG = 0.082; // where the head is widest, and how high the skull goes above that
const DOME = [0.3, 0.55, 0.74, 0.88, 0.96, 0.995]; // rings of the egg, as a share of its height
// sweep: [forward, to the right]: the top of the hair is brushed that far, more the higher up (a quiff, a side parting)
function dome(d, side, top, sweep = [0, 0]) {
  const [cx, , , a, b] = skullRing(WIDEST, 0), h = EGG + top, k = Math.sqrt(Math.max(0, 1 - d * d)), w = d * d;
  return [cx * k + sweep[0] * w, WIDEST + d * h, sweep[1] * w, (a + side) * k, (b + side) * k];
}

// Hair as a cap that follows the head. grow: how thick it is at a height below the crown; side and top: how thick over the crown.
function cap(m, grow, floor, { side = grow(WIDEST), top = 0.02, y0 = 1.575, jaw = 1, sweep } = {}) {
  const rows = [];
  for (const y of [1.575, 1.6, 1.63, 1.66]) if (y >= y0) rows.push(skullRing(y, grow(y), jaw));
  for (const d of DOME) rows.push(dome(d, side, top, sweep));
  m.tube(rows, { sides: 20, slot: HAIR, skin: bone(B.head), caps: 'end', thin: false, floor });
}

// Glasses: two frames, a bridge and the arms to the ears
function glasses(m, { r = 0.0185, y = 1.6335, gap = 0.031, w = 0.0021, slot = DARK, stand = 0.013 }) {
  for (const s of [-1, 1]) {
    const loop = [];
    for (let i = 0; i < 12; i++) {
      const p = (i / 12) * 2 * Math.PI, cp = Math.cos(p), sp = Math.sin(p), yy = y + Math.sign(cp) * Math.abs(cp) ** 0.8 * r * 0.8, zz = s * gap + Math.sign(sp) * Math.abs(sp) ** 0.8 * r;
      loop.push([faceX(yy, Math.abs(zz)) + stand, yy, zz, w, w]);
    }
    m.tube(loop, { sides: 4, slot, skin: bone(B.head), closed: true, caps: 'none', thin: false, fine: true });
    const e = gap + r, x0 = faceX(y + 0.004, e) + stand;
    m.tube([[x0, y + 0.004, s * e], [0.045, y + 0.007, s * 0.071], [0.0, y + 0.009, s * 0.0795], [-0.014, y + 0.0, s * 0.0795], [-0.018, y - 0.03, s * 0.0775]].map((q) => [...q, w, w]), { sides: 4, slot, skin: bone(B.head), caps: 'both', thin: false, fine: true });
  }
  const x1 = faceX(y + 0.006, gap - r) + stand;
  m.tube([[x1, y + 0.006, -(gap - r)], [x1 + 0.004, y + 0.01, 0], [x1, y + 0.006, gap - r]].map((q) => [...q, w, w]), { sides: 4, slot, skin: bone(B.head), caps: 'both', thin: false, fine: true });
}

// A moustache: grey hair over the lip, in two halves that meet under the nose, thickest beside the middle, getting thinner and lower towards
// the corners of the mouth. Like the lips, it lies on the face (it follows faceX), is sunk a little into the skin and is shaded like the skin
// round it. The single hairs and the ragged edge are painted (avatar.js), and the weak level has all of it only painted.
function moustache(m, jaw = 1) {
  const wide = m.grow(8), lean = [0.984, -0.18, 0];
  for (const s of [-1, 1]) {
    const rows = [-0.0006, 0.0055, 0.0125, 0.021, 0.029, 0.0355, 0.041].map((z) => {
      const u = Math.max(0, z) / 0.04, y = 1.5835 - 0.01 * u ** 1.6, tall = (0.0064 * (1 - 0.55 * u * u) + 0.0006) * (z < 0.004 ? 0.86 : 1), out = 0.0044 * (1 - 0.65 * u * u) + 0.0006, a = 0.002 + out;
      return [faceX(y, z, jaw) + out - a * wide, y, s * z, a, tall * wide];
    });
    m.tube(rows, { sides: 6, slot: HAIR, skin: bone(B.head), caps: 'both', thin: false, fine: true, ref: lean, soft: [...lean, 0.5] });
  }
}

// A watch on the left wrist: a dark strap and a round silver case on the back of the wrist
function watch(m, fig) {
  const y = 0.885, r = at(ARM_R, y)[0] * fig.limb + 0.003, z = armZ(y, -1, fig.arm), skin = ARM('L');
  m.tube([[0, y - 0.008, z, r, r], [0, y + 0.008, z, r, r]], { sides: 10, slot: DARK, skin, caps: 'none', thin: false, fine: true });
  m.tube([[0, y, z - r + 0.002, 0.0125, 0.0125], [0, y, z - r - 0.0045, 0.0125, 0.0125]], { sides: 10, slot: LIGHT, skin, caps: 'both', thin: false, fine: true, ref: [1, 0, 0] });
}

// A shirt collar: a band round the neck and the part that folds over it, a little wider at the bottom, open in front in a V
function collar(m) {
  const open = (y) => 0.34 + 0.95 * smooth01((1.512 - y) / 0.05);
  m.tube([[-0.016, 1.46, 0, 0.0665, 0.0705], [-0.012, 1.485, 0, 0.0645, 0.0685], [-0.01, 1.506, 0, 0.0635, 0.0675]], { sides: 18, slot: TOP + COLLAR, skin: NECK, caps: 'none', thin: false, window: (y) => 0.5 + 0.8 * smooth01((1.512 - y) / 0.05) });
  m.tube([[-0.011, 1.514, 0, 0.0675, 0.072], [-0.0112, 1.505, 0, 0.0715, 0.0775], [-0.0118, 1.49, 0, 0.0765, 0.0865], [-0.0125, 1.472, 0, 0.0825, 0.0985], [-0.0128, 1.459, 0, 0.0855, 0.1045]], { sides: 22, slot: TOP + COLLAR, skin: NECK, caps: 'none', thin: false, window: open });
}

// ---------- the person ----------

export const LOOKS = {};

// A traveller: a man of about fifty-five, a little heavy, grey short hair, glasses, a batik shirt, khaki trousers and a camera.
LOOKS.traveller = {
  name: 'traveller',
  tall: 1.69, // metres up to the top of his hair, like an ordinary man in Malaysia. All shapes here are those of a man of 1.77 m, the skeleton makes him smaller
  hand: 1.06,
  fig: { ...FIG, sh: 1.03, wa: 1.1, hp: 1.04, belly: 0.05, back: 0.006, hpd: 0.008, bust: 0.01, limb: 1.1, arm: 0.97 },
  face: { nose: 1.12, lips: 0.88, jaw: 1.06, wings: 1.1, ears: 1.0, neck: 1.1, smile: 0.0032 },
  colors: { skin: 0xb98058, hair: 0x9a9a9c, top: 0x6a3f24, bottom: 0xb5a07a, shoe: 0x5c3d27, sole: 0xd9c9a3, trim: 0xe9dfc8, bag: 0x232326, dark: 0x30241c, accent: 0x9a2a2a, top2: 0xd9a441, light: 0xcfd3d6 },
  build(m) {
    const f = this.fig;
    head(m, this);
    hand(m, -1, this);
    hand(m, 1, this);
    // batik shirt, short sleeves, worn outside the trousers: it hangs loose from the chest, so there is no belt to be seen over it
    shirt(m, f, { hem: 0.775, t: 0.012, flare: 0.008, loose: 0.022, sides: 32, curve: 0.06, slit: 0.035, folds: 0.005, buttons: [0.855, 0.945, 1.035, 1.125, 1.305, 1.378] });
    forearms(m, f, 1.21);
    sleeves(m, f, { end: 1.18, t: 0.012, flare: 0.013, hem: 0.014 });
    collar(m);
    // khaki trousers, brown shoes (the belt is under the shirt)
    trousers(m, f, { t: 0.011, hem: 0.045, belt: false, waist: 1.04, flare: 0.004 });
    for (const s of [-1, 1]) shoe(m, s, { sole: 0.03, midsole: SOLE, upper: SHOE, toe: 0.226, wide: 1.05, lace: true });
    watch(m, f);
    // grey hair, high on the forehead
    // (thin where it ends low on the sides, so that no sliver of it stands off the head seen from the front)
    const grow = (y) => 0.004 + 0.008 * smooth01((y - 1.595) / 0.065);
    cap(m, grow, hairline(1.69, 1.655, 1.58), { top: 0.024, jaw: 1.06, sweep: [0.011, 0.007] });
    moustache(m, this.face.jaw);
    glasses(m, {});
    // a camera on a strap
    for (const s of [-1, 1]) m.tube([[-0.06, 1.5, s * 0.04, 0.0035, 0.011], [-0.02, 1.48, s * 0.078, 0.0035, 0.011], [0.05, 1.46, s * 0.075, 0.0035, 0.011], [0.115, 1.395, s * 0.05, 0.0035, 0.011], [0.152, 1.29, s * 0.045, 0.0035, 0.011], [0.17, 1.23, s * 0.04, 0.0035, 0.011]], { sides: 4, slot: ACCENT, skin: bone(B.dangle), caps: 'both', thin: false, ref: [1, 0, 0] });
    m.tube([[0.172, 1.152, 0, 0.026, 0.05], [0.172, 1.162, 0, 0.031, 0.058], [0.172, 1.216, 0, 0.031, 0.058], [0.172, 1.228, 0, 0.025, 0.048]], { sides: 10, slot: BAG, skin: bone(B.dangle), caps: 'both', round: 0.45, thin: false });
    m.tube([[0.196, 1.188, -0.012, 0.023, 0.023], [0.222, 1.188, -0.012, 0.025, 0.025], [0.236, 1.188, -0.012, 0.02, 0.02]], { sides: 10, slot: ACCENT, skin: bone(B.dangle), caps: 'both', thin: false, ref: [0, 1, 0] });
  },
};

// A phone, on the right hand. It is there only when somebody looks at it: see rig.js, where it grows out of the hand and shrinks again.
// It lies on the palm, with the screen to the side the palm looks to.
function phone(m, look) {
  const z = ARM_Z[2] * (look.fig?.arm ?? 1) - 0.0245, skin = bone(B.phone);
  m.tube([[0.004, 0.722, z, 0.034, 0.0045], [0.004, 0.878, z, 0.034, 0.0045]], { sides: 12, slot: DARK, skin, caps: 'both', thin: false, round: 0.35, ref: [1, 0, 0] });
  m.tube([[0.004, 0.73, z - 0.0051, 0.0305, 0.0006], [0.004, 0.87, z - 0.0051, 0.0305, 0.0006]], { sides: 8, slot: LIGHT, skin, caps: 'both', thin: false, round: 0.3, ref: [1, 0, 0] });
}

// Build the shape of a look at a level of detail.
export function buildShape(look, level = 0) {
  const m = new Mesh(level);
  look.build(m);
  phone(m, look);
  return m.done();
}

// So many times as big as in real life everything is beside the avatar. The owner, 27 December 2026: "the ratio on the station should be bigger
// than a human". Stations, trains and streets keep the metres of the map, or they would not fit each other any more. So he and the camera
// behind him are that much smaller: in the picture he is as big as before, and all the rest is bigger.
export const RATIO = 1.2;
// TALL: how tall he is, in metres. For such a man are the walls and ceilings that stop him. SIZE: how big he is drawn, beside the man that the
// shapes and the steps are made for.
export const TALL = LOOKS.traveller.tall, SIZE = TALL / BUILT / RATIO;

export { wrap };
