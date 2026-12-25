// The way on foot between the MRT station Merdeka and the raised LRT station Plaza Rakyat: up an escalator, through the long passage
// under the street, and up a long escalator into the hall of the LRT, which has two platforms at its sides.
// Run: node --test tests/plazarakyat-walk.test.js

import './known.js';
import { walkTests } from './walks.js';

walkTests('KG17', 'AG8', {
  trips: [
    { from: 'KG14', to: 'AG4', id: 'AG', d: 1, over: ['up', 'passage', 'long escalator'] },
    { from: 'KG14', to: 'AG12', id: 'AG', d: 0, over: ['up', 'passage', 'long escalator'] },
    { from: 'KG20', to: 'SP16', id: 'SP', d: 0, over: ['up', 'passage', 'long escalator'] },
    { from: 'AG4', to: 'KG20', id: 'KG', d: 1, over: ['long escalator', 'passage', 'up'] },
    { from: 'SP14', to: 'KG12', id: 'KG', d: 0, over: ['long escalator', 'passage', 'up'] },
  ],
  numbers: [{ Kajang: 1, 'Kwasa Damansara': 2 }, { 'Sentul Timur': 1, Ampang: 2, 'Putra Heights': 2 }],
  metres: [240, 420], seconds: [200, 420],
});
