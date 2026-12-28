// Cars for the studio page: node studio.mjs dev/cars.js#sedan cars/sedan "6,215,1.5,0.7,16"
// Every export shows one model or a line of them. The game does not use this file.

import { CAR_GLSL, MODELS, Pen, carPaint, colorFor } from '../src/life/carshapes.js';
import { CAR_TOP, carLight } from '../src/life/carshine.js';

// The studio has no numbers per car, so the lamps simply go on at night.
// It does not know the colour of a car any more either, so all paint is metallic here. fleet.html shows it as in the city.
const STUDIO = carPaint('vec4(0.0, 0.0, smoothstep(0.3, 0.7, uNight), 3.0)', '1.0', 'at');

// The studio cannot colour each car, so the colour is baked into the points here.
function tinted(pen, color, make) {
  const from = pen.b.paint.length / 4;
  make();
  const { paint, info } = pen.b;
  for (let i = from; i < paint.length / 4; i++) {
    const t = info[i * 4 + 3] / 255;
    if (!t) continue;
    for (let k = 0; k < 3; k++) paint[i * 4 + k] = Math.round(paint[i * 4 + k] * (1 - t + (t * ((color >> (16 - k * 8)) & 255)) / 255));
  }
}

// cars: [model, colour, x, z, turn]
function show(id, cars, lod = 0) {
  return {
    id: `cars-${id}`,
    paint: STUDIO,
    paintTop: CAR_TOP + CAR_GLSL,
    paintLight: carLight('at', 'vec2(1.0, 0.0)', 'vec3(0.0)'),
    near(b, { glass }) {
      const pen = new Pen(b, glass);
      for (const [model, color, x, z, turn = 0] of cars) {
        pen.place(x, 0, z, turn);
        tinted(pen, color, () => MODELS[model].make(pen, lod));
      }
    },
  };
}

const one = (model, color, lod = 0) => show(`${model}${lod}`, [[model, color, 0, 0]], lod);

export const hatch = one('hatch', 0x9b2a22);
export const sedan = one('sedan', 0xaab0b3);
export const suv = one('suv', 0x1f3a63);
export const mpv = one('mpv', 0xe4e2dc);
export const pickup = one('pickup', 0x62676c);
export const taxi = one('taxi', 0x9e2a27);
export const bus = one('bus', 0xe4e2dc);
export const lorry = one('lorry', 0x2b4f86);
export const bike = one('bike', 0x8e2320);
export const delivery = one('delivery', 0x2f8f52);
export const kancil = one('kancil', 0xa3201f);
export const saga = one('saga', 0x2f6284);
export const wira = one('wira', 0x17191c);
export const myvi = one('myvi', 0xa3171d);
export const bezza = one('bezza', 0xaab0b3);
export const axia = one('axia', 0xaab0b3);
export const viva = one('viva', 0xaab0b3);
export const savvy = one('savvy', 0xaab0b3);

export const hatch1 = one('hatch', 0x9b2a22, 1);
export const hatch2 = one('hatch', 0x9b2a22, 2);
export const kancil1 = one('kancil', 0xa3201f, 1);
export const kancil2 = one('kancil', 0xa3201f, 2);
export const saga1 = one('saga', 0x2f6284, 1);
export const saga2 = one('saga', 0x2f6284, 2);
export const wira1 = one('wira', 0x17191c, 1);
export const wira2 = one('wira', 0x17191c, 2);
export const myvi1 = one('myvi', 0xa3171d, 1);
export const myvi2 = one('myvi', 0xa3171d, 2);
export const bezza1 = one('bezza', 0xaab0b3, 1);
export const bezza2 = one('bezza', 0xaab0b3, 2);
export const viva1 = one('viva', 0xaab0b3, 1);
export const viva2 = one('viva', 0xaab0b3, 2);
export const savvy1 = one('savvy', 0xaab0b3, 1);
export const savvy2 = one('savvy', 0xaab0b3, 2);
export const gen2 = one('gen2', 0xaab0b3);
export const gen21 = one('gen2', 0xaab0b3, 1);
export const gen22 = one('gen2', 0xaab0b3, 2);
export const waja = one('waja', 0xaab0b3);
export const waja1 = one('waja', 0xaab0b3, 1);
export const waja2 = one('waja', 0xaab0b3, 2);
export const newsaga = one('newsaga', 0x9c1f22);
export const newsaga1 = one('newsaga', 0x9c1f22, 1);
export const newsaga2 = one('newsaga', 0x9c1f22, 2);
export const inspira = one('inspira', 0x7d1a24);
export const inspira1 = one('inspira', 0x7d1a24, 1);
export const inspira2 = one('inspira', 0x7d1a24, 2);
export const kenari = one('kenari', 0xaab0b3);
export const kenari1 = one('kenari', 0xaab0b3, 1);
export const kenari2 = one('kenari', 0xaab0b3, 2);
export const neo = one('neo', 0x9c1f22);
export const neo1 = one('neo', 0x9c1f22, 1);
export const neo2 = one('neo', 0x9c1f22, 2);
export const rusa = one('rusa', 0xaab0b3);
export const rusa1 = one('rusa', 0xaab0b3, 1);
export const rusa2 = one('rusa', 0xaab0b3, 2);
export const arena = one('arena', 0xaab0b3);
export const arena1 = one('arena', 0xaab0b3, 1);
export const arena2 = one('arena', 0xaab0b3, 2);
export const axia1 = one('axia', 0xaab0b3, 1);
export const axia2 = one('axia', 0xaab0b3, 2);

const ORDER = ['hatch', 'sedan', 'suv', 'mpv', 'pickup', 'taxi'];
const row = (lod) => ORDER.map((m, i) => [m, colorFor(m, [0.55, 0.4, 0.8, 0.1, 0.65, 0.2][i]), 0, (i - 2.5) * 2.6]);
export const line = show('line', row(0));
export const lineMid = show('line-mid', row(1), 1);
export const lineFar = show('line-far', row(2), 2);
export const taxis = show('taxis', [['taxi', 0x9e2a27, 0, -1.3], ['taxi', 0x2a5796, 0, 1.3]]);
export const bikes = show('bikes', [['bike', 0x8e2320, 0, -1.6], ['delivery', 0x2f8f52, 0, 0], ['delivery', 0xc9406f, 0, 1.6]]);
const big = (lod) => [['bus', 0xe4e2dc, 0, -2.4], ['lorry', 0xe4e2dc, 0, 2.4]];
export const large = show('large', big(0));
export const largeMid = show('large-mid', big(1), 1);
export const largeFar = show('large-far', big(2), 2);
export const street = show('street', [
  ['hatch', 0xe4e2dc, 0, 0], ['sedan', 0x17191c, -5.2, 0], ['mpv', 0xaab0b3, 5.6, 0], ['bike', 0x1d3f7a, 2.2, 1.9], ['suv', 0x6e1d22, -2, -3.4, Math.PI], ['bus', 0xe4e2dc, 6, -7, Math.PI],
]);
