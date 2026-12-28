// What can be made without the page and without the graphics chip: shapes as plain lists of numbers, and
// pictures. Used by worker.js in the background, or by index.js on the page. The cars for the streets are not
// here, because they are only loaded when there are any, see cars.js.

import { buildCar } from '../transit/cars.js';
import { distance } from '../world/distance.js';
import { leafPicture } from '../world/leaves.js';
import { noise } from '../world/spots.js';

export const CRAFTS = { train: buildCar, leaves: leafPicture, noise, distance };
