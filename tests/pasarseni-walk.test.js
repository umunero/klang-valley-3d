// The way on foot at Pasar Seni between the MRT below the ground and the raised LRT station: up a long escalator in the house of
// Entrance C, and over the street on a bridge. Run: node --test tests/pasarseni-walk.test.js

import './known.js';
import { walkTests } from './walks.js';

walkTests('KG16', 'KJ14', {
  trips: [
    { from: 'KG20', to: 'KJ10', id: 'KJ', d: 0, over: ['up', 'bridge'] },
    { from: 'KG20', to: 'KJ18', id: 'KJ', d: 1, over: ['up', 'bridge'] },
    { from: 'KJ10', to: 'KG20', id: 'KG', d: 1, over: ['bridge', 'up'] },
    { from: 'KJ10', to: 'KG12', id: 'KG', d: 0, over: ['bridge', 'up'] },
  ],
  numbers: [{ Kajang: 1, 'Kwasa Damansara': 2 }, { Gombak: 1, 'Putra Heights': 2 }],
  metres: [90, 220], seconds: [70, 220],
});
