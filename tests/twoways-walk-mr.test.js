// The way on foot from the ticket hall of Putrajaya Sentral to the monorail at Titiwangsa, see twoways-walk.test.js for the other one and
// for what the tests are. Run: node --test tests/twoways-walk-mr.test.js

import './twoways.js';
import { walkTests } from './walks.js';

const down = { 'Putrajaya Sentral': 2, 'Kwasa Damansara': 1 };

walkTests('PY17', 'MR11', {
  trips: [
    { from: 'PY13', to: 'MR9', id: 'MR', d: 1, over: ['to the monorail', 'up to the monorail'] },
    { from: 'MR9', to: 'PY13', id: 'PY', d: 1, over: ['up to the monorail', 'to the monorail'] },
    { from: 'MR9', to: 'PY20', id: 'PY', d: 0, over: ['up to the monorail', 'to the monorail'] },
  ],
  numbers: [down, { Titiwangsa: 1, 'KL Sentral': 1 }],
  metres: [150, 300], seconds: [150, 300],
});
