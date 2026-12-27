// All boards of Maluri in one list: those of the Ampang Line (the hall of the LRT keeps its look), the hall and the platform room of the
// MRT, the four entrances, and what stands in the street. Every file here adds its own, with names that start differently.

import ampang from '../lines/ampang.js';
import { boards as aeon } from './aeon.js';
import { boards as entrances } from './entrances.js';
import { boards as hall } from './hall.js';
import { boards as school } from './school.js';
import { boards as street } from './street.js';
import { boards as velocity } from './velocity.js';

export const boards = { ...ampang.boards, ...hall, ...entrances, ...street, ...aeon, ...velocity, ...school };
