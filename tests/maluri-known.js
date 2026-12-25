// The station file of Maluri, known to the tests before the stations are built (as tests/known.js does for the others): import it
// before place.js.

import { know } from '../src/stations/index.js';
import maluri from '../src/stations/maluri.js';

know(maluri);
