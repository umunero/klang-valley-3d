// Two ways on foot from one ticket hall below the ground, to two raised stations. Each has to do what every way on foot has to do, see walks.js:
// it is walked with the guide and by the signs, from train to train and from the street. Run: node --test tests/twoways-walk.test.js

import './twoways.js';
import { walkTests } from './walks.js';

const down = { 'Putrajaya Sentral': 2, 'Kwasa Damansara': 1 };

walkTests('PY17', 'AG3', {
  trips: [
    { from: 'PY13', to: 'AG10', id: 'AG', d: 0, over: ['to the LRT', 'up to the LRT'] },
    { from: 'PY13', to: 'AG1', id: 'AG', d: 1, over: ['to the LRT', 'up to the LRT'] },
    { from: 'AG1', to: 'PY13', id: 'PY', d: 1, over: ['up to the LRT', 'to the LRT'] },
    { from: 'AG1', to: 'PY18', id: 'PY', d: 0, over: ['up to the LRT', 'to the LRT'] },
  ],
  numbers: [down, { Ampang: 2, 'Putra Heights': 2, 'Sentul Timur': 1 }],
  metres: [150, 300], seconds: [150, 300],
});

walkTests('PY17', 'MR11', {
  trips: [
    { from: 'PY13', to: 'MR9', id: 'MR', d: 1, over: ['to the monorail', 'up to the monorail'] },
    { from: 'MR9', to: 'PY13', id: 'PY', d: 1, over: ['up to the monorail', 'to the monorail'] },
    { from: 'MR9', to: 'PY20', id: 'PY', d: 0, over: ['up to the monorail', 'to the monorail'] },
  ],
  numbers: [down, { Titiwangsa: 1, 'KL Sentral': 1 }],
  metres: [150, 300], seconds: [150, 300],
});
