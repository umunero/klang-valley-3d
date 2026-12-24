// Time limits in the tests are meant for a middling laptop. A slower computer, or one that is busy or saves its battery,
// gets more time: how many times as much? Measured at the same moment, with the test that the game itself uses.

import { brainTest } from '../src/core/speed.js';

export const slowness = async () => Math.max(1, 1 / (await brainTest()));
