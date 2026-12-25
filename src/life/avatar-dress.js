// What the avatar wears: shells around the body, shoes, hair and the things somebody carries. The drafts at the end are the three people
// the owner can choose from. Shells follow the same rings as the body, a little wider, so a sleeve never leaves its arm.

import { ARM_Z, B } from './rig.js';
import { ACCENT, ARM, BAG, BOTTOM, DARK, FOOT, HAIR, LEG, Mesh, NECK, PLAIN, SHOE, SKIN, SLOT, SOLE, TOP, TOP2, TORSO, TRIM, at, bone, faceX, head, hand, lerp, skullHalf, skullRing, smooth01 } from './avatar-shape.js';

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
function shirt(m, fig, { hem, t = 0.01, flare = 0, slot = TOP, top = 1.485, sides = 20, loose = 0 }) {
  if (m.level === PLAIN) t += 0.008; // with few rings the trousers would show through at the hips
  // below the hips a shirt hangs straight down
  // (and a little looser than on the trunk, so that the thighs stay inside)
  const out = (y) => t + 0.006 * smooth01((1 - y) / 0.12) + flare * (1 - smooth01((y - hem) / 0.09)) + loose * smooth01((1.34 - y) / 0.3);
  const ring = (y) => (y < 0.92 ? [...trunk(0.92, fig, out(y))].map((v, i) => (i === 1 ? y : v)) : trunk(y, fig, out(y)));
  m.tube(grid(hem, top).map(ring), { sides, slot, skin: hung, caps: 'none' });
}

function sleeves(m, fig, { end, t, slot = TOP, cuff = 0, cuffSlot = TOP2 }) {
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    m.tube(armRings(s, end, 1.5, t, fig.limb, fig.arm), { sides: 12, slot, skin: ARM(k), caps: 'start' });
    if (cuff) m.tube(armRings(s, end - 0.004, end + cuff, t * 0.5 + 0.004, fig.limb, fig.arm).map(([x, y, z, a, b]) => [x, y, z, a + 0.002, b + 0.002]), { sides: 12, slot: cuffSlot, skin: ARM(k), caps: 'none', thin: false });
  }
}

// The arms without sleeves: the part that shows
function forearms(m, fig, from) {
  for (const s of [-1, 1]) m.tube(armRings(s, 0.9, from, 0.0, fig.limb, fig.arm), { sides: 10, slot: SKIN, skin: ARM(s < 0 ? 'L' : 'R'), caps: 'start' });
}

function trousers(m, fig, { t = 0.012, hem = 0.05, slot = BOTTOM, belt = true, flare = 0, wide = 0, waist = 1.04 }) {
  m.tube(grid(0.76, waist).map((y) => trunk(y, fig, Math.max(0.004, t - 0.005))), { sides: 20, slot, skin: TORSO, caps: 'none' });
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
function dome(d, side, top) {
  const [cx, , , a, b] = skullRing(WIDEST, 0), h = EGG + top, k = Math.sqrt(Math.max(0, 1 - d * d));
  return [cx * k, WIDEST + d * h, 0, (a + side) * k, (b + side) * k];
}

// Hair as a cap that follows the head. grow: how thick it is at a height below the crown; side and top: how thick over the crown.
function cap(m, grow, floor, { side = grow(WIDEST), top = 0.02, y0 = 1.575, jaw = 1 } = {}) {
  const rows = [];
  for (const y of [1.575, 1.6, 1.63, 1.66]) if (y >= y0) rows.push(skullRing(y, grow(y), jaw));
  for (const d of DOME) rows.push(dome(d, side, top));
  m.tube(rows, { sides: 20, slot: HAIR, skin: bone(B.head), caps: 'end', thin: false, floor });
}

// A lock of hair, lying on the head
function lock(m, pts, w = 0.022, h = 0.0075) {
  const n = pts.length;
  m.tube(pts.map(([x, y, z], i) => [x, y, z, h * (i === 0 ? 0.7 : i === n - 1 ? 0.35 : 1), w * (i === 0 ? 0.7 : i === n - 1 ? 0.4 : 1)]), { sides: 6, slot: HAIR, skin: bone(B.head), caps: 'end', thin: false, fine: true });
}

// A band over the head (headphones, glasses) that sits on the hair
function band(m, grow, { side = grow(WIDEST), top = 0.02, lift = 0.011, radius = [0.0125, 0.0045], y0 = 1.628, slot = DARK }) {
  const left = [[-0.006, y0, -(skullHalf(y0) + grow(y0) + lift), ...radius], [-0.006, WIDEST, -(skullHalf(WIDEST) + side + lift), ...radius]];
  for (const d of [0.3, 0.55, 0.74, 0.88]) {
    const [, y, , , b] = dome(d, side, top);
    left.push([-0.006, y, -(b + lift), ...radius]);
  }
  const right = [...left].reverse().map(([x, y, z, a, b]) => [x, y, -z, a, b]);
  m.tube([...left, [-0.006, WIDEST + EGG + top + lift - 0.003, 0, ...radius], ...right], { sides: 6, slot, skin: bone(B.head), caps: 'both', thin: false, ref: [1, 0, 0] });
}

// Glasses: two frames, a bridge and the arms to the ears
function glasses(m, { r = 0.0185, y = 1.6335, gap = 0.031, w = 0.0016, slot = DARK, stand = 0.013 }) {
  for (const s of [-1, 1]) {
    const loop = [];
    for (let i = 0; i < 10; i++) {
      const p = (i / 10) * 2 * Math.PI, yy = y + Math.cos(p) * r * 0.82, zz = s * gap + Math.sin(p) * r;
      loop.push([faceX(yy, Math.abs(zz)) + stand, yy, zz, w, w]);
    }
    m.tube(loop, { sides: 4, slot, skin: bone(B.head), closed: true, caps: 'none', thin: false, fine: true });
    const e = gap + r, x0 = faceX(y + 0.004, e) + stand;
    m.tube([[x0, y + 0.004, s * e], [0.045, y + 0.007, s * 0.071], [0.0, y + 0.009, s * 0.0795], [-0.014, y + 0.0, s * 0.0795], [-0.018, y - 0.03, s * 0.0775]].map((q) => [...q, w, w]), { sides: 4, slot, skin: bone(B.head), caps: 'both', thin: false, fine: true });
  }
  const x1 = faceX(y + 0.006, gap - r) + stand;
  m.tube([[x1, y + 0.006, -(gap - r)], [x1 + 0.004, y + 0.01, 0], [x1, y + 0.006, gap - r]].map((q) => [...q, w, w]), { sides: 4, slot, skin: bone(B.head), caps: 'both', thin: false, fine: true });
}

// A moustache: grey hair over the lip, thickest in the middle, getting thinner and lower towards the corners of the mouth. Like the lips,
// it lies on the face (it follows faceX), is sunk a little into the skin and is shaded like the skin round it. The weak level has it only painted.
function moustache(m, jaw = 1) {
  const wide = m.grow(8), lean = [0.984, -0.18, 0];
  const rows = [-0.037, -0.028, -0.019, -0.0095, 0, 0.0095, 0.019, 0.028, 0.037].map((z) => {
    const u = Math.abs(z) / 0.037, y = 1.5835 - 0.01 * u ** 1.6, tall = 0.0046 * (1 - 0.5 * u * u) + 0.0006, out = 0.0042 * (1 - 0.65 * u * u) + 0.0006, a = 0.002 + out;
    return [faceX(y, z, jaw) + out - a * wide, y, z, a, tall * wide];
  });
  m.tube(rows, { sides: 6, slot: HAIR, skin: bone(B.head), caps: 'both', thin: false, fine: true, ref: lean, soft: [...lean, 0.5] });
}

// ---------- the drafts ----------

export const LOOKS = {};

// A student: slim, tall for the age, short untidy hair, headphones, a backpack, a teal sweatshirt.
LOOKS.student = {
  name: 'student',
  style: 0,
  fig: { ...FIG, sh: 0.97, wa: 0.93, hp: 0.95, limb: 0.9 },
  face: { nose: 1, lips: 0.95 },
  colors: { skin: 0xc58f66, hair: 0x15110f, top: 0x2b8088, bottom: 0x2b3f63, shoe: 0xe8e5dc, sole: 0x2b2b2e, trim: 0xece8de, bag: 0x30353b, dark: 0x1b1c1f, accent: 0xd8573d, top2: 0x236a71, light: 0xffffff },
  build(m) {
    const f = this.fig;
    head(m, this);
    hand(m, -1, this);
    hand(m, 1, this);
    // sweatshirt
    shirt(m, f, { hem: 0.8, t: 0.013, flare: 0.004 });
    m.tube(grid(0.79, 0.84).map((y) => trunk(y, f, 0.017)), { sides: 20, slot: TOP2, skin: TORSO, caps: 'none', thin: false });
    sleeves(m, f, { end: 0.89, t: 0.011, cuff: 0.035 });
    // The hood lies on the shoulders. Its rim fits round the neck, and its edges open from low on the chest up to the neck, so that
    // there is no gap between the neck and the hood to look through
    const gap = (y) => lerp(0.3, 1.35, smooth01((y - 1.43) / 0.1));
    m.tube([[-0.03, 1.4, 0, 0.1, 0.13], [-0.045, 1.44, 0, 0.1, 0.12], [-0.05, 1.485, 0, 0.086, 0.096], [-0.034, 1.52, 0, 0.065, 0.073], [-0.017, 1.54, 0, 0.056, 0.062]], { sides: 16, slot: TOP, skin: NECK, caps: 'none', window: gap });
    m.tube([[-0.02, 1.455, 0, 0.061, 0.066], [-0.011, 1.512, 0, 0.056, 0.059]], { sides: 14, slot: TOP2, skin: NECK, caps: 'none', thin: false });
    // Strings
    for (const s of [-1, 1]) m.tube([[0.118, 1.43, s * 0.03, 0.004, 0.004], [0.133, 1.36, s * 0.034, 0.004, 0.004], [0.133, 1.27, s * 0.036, 0.004, 0.004], [0.131, 1.215, s * 0.036, 0.005, 0.005]], { sides: 5, slot: TRIM, skin: TORSO, caps: 'both', fine: true });
    // jeans
    trousers(m, f, { t: 0.011, hem: 0.045, belt: false, waist: 1.02, flare: 0.004 });
    for (const s of [-1, 1]) shoe(m, s, { sole: 0.034, lace: true, midsole: TRIM, upper: SHOE });
    // hair: short and untidy, a bit longer on top
    const grow = (y) => 0.01 + 0.004 * smooth01((y - 1.6) / 0.06);
    cap(m, grow, hairline(1.7, 1.646, 1.586), { top: 0.02 });
    for (const z of [-0.04, -0.004, 0.034]) lock(m, [[0.0, 1.771, z * 0.5], [0.05, 1.761, z * 0.9], [0.088, 1.736, z * 1.1], [0.108, 1.7, z * 1.2]], 0.017, 0.006);
    // headphones: a band over the head, a cup over each ear
    band(m, grow, { top: 0.02 });
    for (const s of [-1, 1]) {
      m.ball(-0.006, 1.628, s * 0.101, 0.036, 0.043, 0.0135, { slot: DARK, skin: bone(B.head), rows: 4 });
      m.ball(-0.006, 1.628, s * 0.1145, 0.02, 0.026, 0.005, { slot: ACCENT, skin: bone(B.head), rows: 3, fine: true });
    }
    // a backpack with two straps
    m.tube([[-0.2, 0.96, 0, 0.065, 0.115], [-0.205, 1.0, 0, 0.082, 0.14], [-0.208, 1.15, 0, 0.088, 0.148], [-0.205, 1.3, 0, 0.084, 0.145], [-0.195, 1.4, 0, 0.07, 0.13], [-0.18, 1.445, 0, 0.045, 0.095], [-0.175, 1.462, 0, 0.02, 0.05]], { sides: 14, slot: BAG, skin: bone(B.pack), caps: 'start', round: 0.7, thin: false });
    m.tube([[-0.29, 1.1, 0, 0.012, 0.09], [-0.292, 1.2, 0, 0.012, 0.09], [-0.288, 1.32, 0, 0.012, 0.08]], { sides: 8, slot: BAG, skin: bone(B.pack), caps: 'both', round: 0.6, fine: true });
    for (const s of [-1, 1]) {
      const z = s * 0.088;
      m.tube([[-0.16, 1.4, z, 0.0055, 0.0125], [-0.04, 1.465, z, 0.0055, 0.0125], [0.07, 1.447, z * 1.05, 0.0055, 0.0125], [0.125, 1.375, z * 1.15, 0.0055, 0.0125], [0.13, 1.27, z * 1.4, 0.0055, 0.0125], [0.07, 1.17, s * 0.186, 0.0055, 0.0125], [-0.05, 1.12, s * 0.185, 0.0055, 0.0125], [-0.13, 1.06, s * 0.15, 0.0055, 0.0125]], { sides: 5, slot: BAG, skin: TORSO, caps: 'both', thin: false, ref: [0, 1, 0] });
    }
  },
};

// An office worker: a woman of about thirty, a tudung, a blouse, trousers, flat shoes, a pass on a ribbon and a bag in the hand.
LOOKS.office = {
  name: 'office',
  style: 1,
  ears: false,
  hand: 0.92,
  fig: { ...FIG, sh: 0.88, wa: 0.84, hp: 1.07, bust: 0.016, hpd: 0.006, limb: 0.88, arm: 0.89 },
  face: { nose: 0.88, lips: 1.1, jaw: 0.93, wings: 0.9 },
  colors: { skin: 0xd5a07a, hair: 0x2a1f1a, top: 0xefe7da, bottom: 0x2f3441, shoe: 0x201d1d, sole: 0x3a3532, trim: 0xece8de, bag: 0xae7a4c, dark: 0x2a2a2e, accent: 0x2e7fbf, top2: 0x8a5d78, light: 0xf4f4f2 },
  build(m) {
    const f = this.fig;
    head(m, this);
    hand(m, -1, this);
    hand(m, 1, this);
    // blouse, with long sleeves
    shirt(m, f, { hem: 0.79, t: 0.01, flare: 0.007, top: 1.41 });
    sleeves(m, f, { end: 0.885, t: 0.008 });
    // trousers with a wide leg, flat shoes
    trousers(m, f, { t: 0.01, hem: 0.05, belt: false, waist: 1.02, flare: 0.006, wide: 0.02 });
    for (const s of [-1, 1]) shoe(m, s, { sole: 0.016, high: 0.8, round: 0.9, toe: 0.232, midsole: SOLE, upper: SHOE });
    // the tudung: a round, loose cloth over the head, closed round the neck, and down over the shoulders like a cape that ends in a soft point
    // on the chest, longer in front and behind than at the sides. The face is left open by sinking the cloth into the skin there.
    const few = m.level === PLAIN ? 0.007 : 0; // few sides: the sleeves would show through
    // [height, more room in front and behind, more room at the sides]: the cape lies over the sleeves, so that no white shoulder shows
    const cape = [[1.19, 0.022, 0.026], [1.25, 0.024, 0.034], [1.32, 0.026, 0.05], [1.37, 0.026, 0.056], [1.41, 0.024, 0.052], [1.44, 0.02, 0.046], [1.465, 0.018, 0.034], [1.485, 0.018, 0.018], [1.5, 0.018, 0.017]].map(([y, ta, tb]) => {
      const [x, yy, z, a, b] = trunk(y, f, 0);
      return [x, yy, z, a + ta + few, b + tb + few];
    });
    // more room at the back of the head: the cloth is full there. It dies away slowly towards the crown, because the rings of a tube
    // lean when their middles move, and a face that leans too much would show the skin through the cloth
    const room = (y) => 0.03 * smooth01((y - 1.53) / 0.07) * (1 - smooth01((y - 1.6) / 0.1));
    const nape = (y) => -(0.085 + 0.2 * (y - 1.5)); // the back hangs from the back of the head and does not go in to the neck
    const crown = (y) => {
      const [x, yy, z, a, b] = skullRing(y, 0.016, 0.93), front = x + a, back = Math.min(x - a - room(y), nape(y));
      return [(front + back) / 2, yy, z, (front - back) / 2, Math.max(b + 0.004, 0.073)];
    };
    const top = DOME.map((d) => dome(d, 0.024, 0.018)); // over the crown: round
    const open = (th, y) => 0.021 * (1 - smooth01((Math.abs(th) - 0.6) / 0.3)) * smooth01((y - 1.503) / 0.02) * (1 - smooth01((y - 1.686) / 0.02)); // the opening reaches just over the brows
    // a few soft folds on the shoulders and the chest (not on the plain level, where a few sides could not show them)
    const fold = m.level === PLAIN ? () => 0 : (th, y) => 0.0066 * smooth01((1.47 - y) / 0.1) * (0.6 * Math.sin(5 * th + 0.5 + y * 7) + 0.4 * Math.sin(3 * th - 1 - y * 5));
    const hem = (th) => 1.2 + 0.1 * Math.abs(Math.sin(th)) ** 1.3 + 0.03 * smooth01((Math.abs(th) - 2.4) / 0.7);
    m.tube([...cape, [-0.003, 1.512, 0, 0.066, 0.076 + few], ...[1.524, 1.545, 1.57, 1.6, 1.64, 1.664].map(crown), ...top], { sides: m.level === PLAIN ? 24 : 32, slot: TOP2, skin: NECK, caps: 'end', thin: false, dent: (th, y) => open(th, y) - fold(th, y), floor: hem }); // (more sides: a smoother edge round the face)
    // a pass on a ribbon, coming out from under the tudung
    for (const s of [-1, 1]) m.tube([[0.129, 1.226, s * 0.034, 0.0026, 0.007], [0.133, 1.205, s * 0.018, 0.0026, 0.007], [0.134, 1.188, 0, 0.0026, 0.007]], { sides: 4, slot: ACCENT, skin: bone(B.dangle), caps: 'both', thin: false, ref: [1, 0, 0] });
    m.tube([[0.1335, 1.19, 0, 0.0028, 0.027], [0.1335, 1.118, 0, 0.0028, 0.027]], { sides: 8, slot: LIGHT, skin: bone(B.dangle), caps: 'both', thin: false, round: 0.4, ref: [1, 0, 0] });
    // a bag in the left hand
    const hz = ARM_Z[2] * f.arm, z = -(hz + 0.023);
    m.tube([[0.0, 0.54, z, 0.095, 0.036], [0.0, 0.58, z, 0.14, 0.046], [0.0, 0.68, z, 0.15, 0.05], [0.0, 0.77, z, 0.138, 0.045], [0.0, 0.79, z, 0.1, 0.034]], { sides: 12, slot: BAG, skin: bone(B.handL), caps: 'both', round: 0.5, thin: false });
    m.tube([[-0.07, 0.78, z, 0.003, 0.012], [-0.03, 0.835, z * 0.95, 0.003, 0.012], [0.0, 0.845, -hz, 0.003, 0.012], [0.03, 0.835, z * 0.95, 0.003, 0.012], [0.07, 0.78, z, 0.003, 0.012]], { sides: 5, slot: DARK, skin: bone(B.handL), caps: 'both', thin: false, ref: [0, 0, 1] });
  },
};

// A traveller: a man of about fifty-five, a little heavy, grey short hair, glasses, a batik shirt, khaki trousers and a camera.
LOOKS.traveller = {
  name: 'traveller',
  style: 2,
  hand: 1.06,
  fig: { ...FIG, sh: 1.03, wa: 1.1, hp: 1.04, belly: 0.05, back: 0.006, hpd: 0.008, bust: 0.01, limb: 1.1, arm: 0.97 },
  face: { nose: 1.12, lips: 0.88, jaw: 1.06, wings: 1.1, ears: 1.0, neck: 1.1 },
  colors: { skin: 0xb98058, hair: 0x9a9a9c, top: 0x6a3f24, bottom: 0xb5a07a, shoe: 0x3a2a20, sole: 0x1e1b19, trim: 0xe9dfc8, bag: 0x232326, dark: 0x30241c, accent: 0x9a2a2a, top2: 0xd9a441, light: 0xcfd3d6 },
  build(m) {
    const f = this.fig;
    head(m, this);
    hand(m, -1, this);
    hand(m, 1, this);
    // batik shirt, short sleeves, worn outside the trousers: it hangs loose from the chest, so there is no belt to be seen over it
    shirt(m, f, { hem: 0.77, t: 0.012, flare: 0.008, loose: 0.022 });
    forearms(m, f, 1.21);
    sleeves(m, f, { end: 1.18, t: 0.012 });
    m.tube([[-0.014, 1.462, 0, 0.066, 0.07], [-0.008, 1.494, 0, 0.062, 0.066]], { sides: 14, slot: TRIM, skin: NECK, caps: 'none', thin: false, window: () => 0.42 });
    // khaki trousers, brown shoes (the belt is under the shirt)
    trousers(m, f, { t: 0.011, hem: 0.045, belt: false, waist: 1.04, flare: 0.004 });
    for (const s of [-1, 1]) shoe(m, s, { sole: 0.03, midsole: SOLE, upper: SHOE, toe: 0.226, wide: 1.05 });
    // grey hair, high on the forehead
    const grow = (y) => 0.008 + 0.004 * smooth01((y - 1.6) / 0.06);
    cap(m, grow, hairline(1.69, 1.655, 1.58), { top: 0.016, jaw: 1.06 });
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

export { wrap };
