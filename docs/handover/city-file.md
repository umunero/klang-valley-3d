# The file of the city (issue 30, 27 December 2026)

Every place in `src/stations/` is now a file of its own, and three.js is one too.

| Built, plain / packed | `main` | now |
| --- | --- | --- |
| File of the city | 1,857 / 631 kB | 591 / 222 kB |
| three.js, loaded beside it | (inside it) | 555 / 134 kB |
| All scripts at the start at KLCC, without helpers | 2,210 / 773 kB | 2,033 / 714 kB |

So most of the drop of the city file is three.js, which moved. The start loads about 180 kB less (59 kB packed). Without the split of
three.js (commit of its own) the city file is 1,206 kB.

These numbers are from this issue alone. With all fifteen issues of that day joined, the file of the city has 613 kB.

**When a place is loaded** (`src/transit/late.js`): 400 m before its street is shown; after a jump, while it is dark (at most 6 s more); at the
start (at most 8 s); and when a trip is chosen. A file is only put in while nothing of its stations is built and its street is out of reach, so
nobody sees a change. With a network that is cut or slow the usual look stays until one has left.

**Checked in the cloud** (processor draws): cut, slow (25 s for every place) and normal network in hidden Chrome against the built game; a walk
through the city; pictures of `main` and this side by side. Start at KLCC, level medium, 7 times each in turns: 15.6 s `main`, 15.4 s now.

**Not checked:** the 8.5 s on the Surface, a phone, a real slow network, Safari and Firefox.
