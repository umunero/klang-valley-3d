// The driver of the first Proton Saga, a figure from Blender: models/saga-driver.py. He sits in the seat with his belt on, his hands are at the wheel and his feet at the pedals.
// His hair, his brows, his eyes and his lips are painted by cabinpaint.js. Only sagacabin.js loads this.

import DRIVER from '../models/saga-driver.js';
import { PART } from './carshapes.js';
import { SEAT_Z, poured } from './sagaseats.js';

export function driver(pen) {
  pen.part(PART.driver);
  poured(pen, DRIVER, 0, SEAT_Z);
  pen.part(PART.body);
}
