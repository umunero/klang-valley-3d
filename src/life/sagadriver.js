// The driver of the first Proton Saga, a figure from Blender: models/saga-driver.py. He sits in the seat with his belt on, his hands are at the wheel and his feet at the pedals.
// His hair, his brows, his eyes and his lips are painted by cabinpaint.js. Only sagacabin.js loads this.

import DRIVER from '../models/saga-driver.js';
import { clamp01 } from './carshapes.js';
import { LEVER, PIVOTS, moved } from './sagalevers.js';
import { SEAT_Z, poured } from './sagaseats.js';

const SHOES = 0x1c1917, TROUSERS = 0x2b2d33;
// How far down a place is between a knee and the shoe, 0 to 1
const shin = ([x, y]) => clamp01(((x - 0.385) * 0.64 - (y - 0.7) * 0.77) / 0.23 - 0.35);

export function driver(pen) {
  poured(pen, DRIVER, 0, SEAT_Z, (draw, { hex }, places) => {
    // The left shoe goes with the clutch, the right one with the gas, and each leg follows from the knee down
    const pedal = places[0][2] > SEAT_Z + 0.1 ? 'gas' : 'clutch';
    if (hex === SHOES || (hex === TROUSERS && places.some((p) => shin(p) > 0))) moved(pen, LEVER[pedal], [...PIVOTS[pedal], SEAT_Z], draw, hex === SHOES ? null : shin);
    else draw();
  });
}
