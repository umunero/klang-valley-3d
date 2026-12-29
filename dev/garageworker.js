// Makes the shapes of the cars for the garage in the background: one takes up to some seconds on a phone, and the page has to answer meanwhile.

import '../src/core/old.js';
import { movingShape } from '../src/life/carparts.js';
import { help } from '../src/workshop/helper.js';

help({ moving: movingShape });
