// The files of the stations with a way on foot. The tests know them only when they say so, and before the stations are built:
// import this before place.js.

import { know } from '../src/stations/index.js';
import bukitNanas from '../src/stations/bukitnanas.js';
import dangWangi from '../src/stations/dangwangi.js';
import klSentral from '../src/stations/klsentral.js';
import merdeka from '../src/stations/merdeka.js';
import muziumNegara from '../src/stations/muziumnegara.js';
import pasarSeni from '../src/stations/pasarseni.js';

[pasarSeni, merdeka, muziumNegara, klSentral, dangWangi, bukitNanas].forEach((file) => know(file));
