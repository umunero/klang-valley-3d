# Ways on foot between two stations (step 5 of part C, job 7a)

Branch `walks`, 25 December 2026. It is built on `shared-code` (pull request 10) and has the branches of Pasar Seni with Merdeka (pull request 7) and of
KL Sentral with Muzium Negara (pull request 5) in it, because the ways begin in their ticket halls. So it goes into `main` after these three.

## What is there

| From and to | Way | In the planner | Look |
| --- | --- | --- | --- |
| MRT Pasar Seni (KG16) and LRT Pasar Seni (KJ14) | up the long escalator in the house of Entrance C, over the bridge across Jalan Sultan Mohamed. Behind the gates | 143 m, 2:20 min | `src/stations/pasarseni/link.js` |
| MRT Merdeka (KG17) and LRT Plaza Rakyat (AG8, SP8) | up an escalator, along the passage with its bends, up a long escalator into the hall of the LRT. Behind the gates | 325 m, 4:40 min | `src/stations/merdeka/link.js` |
| MRT Muzium Negara (KG15) and LRT KL Sentral (KJ15) | out through the gates, along the passage under the towers, up two escalators, over the walkway, through the main hall, up the stairs, in through the gates | 465 m, 6:30 min | `src/stations/klsentral/link.js` |

At all three, in both directions:

- One walks from train to train. The screen does not go dark, and nothing jumps.
- The guide says one step at a time and points to it. The signs alone are enough too: they show the number of the line, its colour and an arrow on
  the platform and at every corner.
- Both lines have their names, and the platforms their real numbers.
- The planner counts the real length and time of this way. The lesson tells it in the same steps. At KL Sentral it tells what lies between the two
  rows of gates, because there one pays again.
- From the street one comes into the hall of the MRT and walks to both lines, and back out by the exit the guide names.

"Skip the walk" stays, as at Masjid Jamek.

## How it works

| File | What it does |
| --- | --- |
| `src/transit/walks/<place>.js` | What is special at one place: the way, the signs in the hall, the words. About 40 lines |
| `src/transit/walks/corridor.js` | Lays the pieces of a way one behind the other: `walk` (level) and `climb` (stairs or escalators) |
| `src/transit/walks/plan.js` | Makes rooms, points, links, signs and sentences from that. No three.js, so the planner and the lesson use it too |
| `src/transit/walks/rooms.js`, `draw.js` | Draw it: the plain look, and what the file of a station changes in it (`walk`) |
| `src/transit/passage.js` | The list `PLACES`. Finds the way, the arrows and what to say. Masjid Jamek uses it too, but has rooms of its own (`jamekrooms.js`) |
| `src/stations/<place>/plan.js` | The ticket hall as numbers, read by the hall and by the way |
| `shared/through.js` | Cuts buildings of the map open where a way leads through them (`through` in `shared/stations.js`) |

## Make a new place

1. **Look at the real way first** (videos, OpenStreetMap): where does it begin, where does it turn, is it behind the gates? Write that down in
   `docs/places/`.
2. **The ticket hall** of the station below ground needs a `plan.js` with a link where the way begins: [src/stations/README.md](../../src/stations/README.md),
   section `hall`.
3. **The place:** copy `src/transit/walks/pasarseni.js` (short, behind the gates) or `klsentral.js` (long, outside the gates) and put it into `PLACES` in
   `src/transit/passage.js`. What each key means is written at the top of `plan.js`. Now one can walk there, with a plain look.
4. **The test:** copy `tests/pasarseni-walk.test.js`, give it the codes, trips and platform numbers, and run it. It walks there with the guide and by the
   signs alone, and finds walls with gaps, wrong arrows, corners without a sign, buildings of the map in the way and what the camera should not
   see. Go on until all of it passes.
5. **Houses of the map in the way:** `hide` takes a block away, `through` cuts it open.
6. **The look:** `walk` in the file of one of the two stations: [src/stations/README.md](../../src/stations/README.md), section `walk`.
7. **Look at it** by day, by night and on "lowest".

What it can do so far: from a station below ground to a raised one, straight pieces, one way without branches. Between two raised stations or two
below ground (Tun Razak Exchange, Maluri, Titiwangsa and others) `plan.js` needs more. Those are the next places, not started.

### Good to know

- Between two stairs there has to be a level piece, and stairs may turn only 12 degrees against the pieces beside them. The code says so if not.
- Stairs and escalators rise 1 m over 1.6 m. Real escalators are a little flatter (30 degrees), so the real way up is a little longer.
- The lower station must have the usual platform in the middle, with one escalator at each end.
- `near` (6.4 m, KL Sentral 5): where on the platform the signs to the two escalators hang. In the middle both are as good, and the signs on the two
  sides of one board would show different ways.
- What the camera sees around a corner has to be drawn too. The tests say from where something is missing.

### Signs that people understand

Two helpers who knew nothing but the pictures walked Masjid Jamek; what follows is from that and from the tests.

- A sign hangs **at** the turn, 2 to 3 m from the corner, not before it. People turn as soon as a way opens on the side the arrow shows.
- Beside the opening of an escalator hangs one for those who come from behind it. Its way begins on the other side.
- Over the head of an escalator whose way leads around its own opening, the back of the sign starts from there: `[undefined, 'e1']`.
- Over the escalators of the usual platform a sign hangs at 8 m from the middle. At 9 m one reads it too late.
- One hangs in the raised hall, where the way turns to the stairs of the platforms.
- Every hanging sign has text on both sides. None hangs in front of another one within 6 m, and none where the camera goes through.
- The pieces of the way get their signs by themselves: at both ends, and every 38 m.

## Better in the whole game

- **Signs hang from something.** The rods of hanging boards ended in the air or went through the roof. Now each ends at what is above it, at all 175
  stations (3,540 boards looked at). Over the platforms of raised stations that is the roof that was really drawn (`s.roofAt`, from pull request 23), elsewhere
  the ceiling. The file of a station has nothing to say for it.
- **No slits in the stairs.** Beside every escalator to the street one looked down on the road through a gap of 5 cm (`tests/slits.test.js`).
- No bench stands where people come up the stairs to a platform.
- A building of the map can be cut open, on the ground, raised, and across the edge of a map tile.
- `travelator`, `gates` and `sides` in `src/stations/parts.js`.

## Simplified

- **Pasar Seni:** the arm of the hall is shorter than the real one, because the map has the two stations closer to each other.
- **KL Sentral:** in reality one comes from the street to the walkway without passing a gate. In the game exits A and B lead into the paid hall first. The real
  passage bends twice below the towers, ours is straight. Nobody has measured the main hall. The gates of the real LRT are above its platforms, in the
  game below them, as at all raised stations.
- KLIA Transit (KT1) and the monorail (MR1) at KL Sentral are still jumps. NU Sentral is not built inside.
- Travelators do not carry anybody.
- One can walk through the handrail in the middle of wide stairs, as at Masjid Jamek. Tried with a wall there and taken back: the guide got stuck and the
  camera jumped up to 2.4 m at Masjid Jamek. The guide and the camera would need a lane on each side of it first.

## For A: joining

After pull requests 10, 7 and 5. Files of other sessions that this branch changes, and why:

| File | Why |
| --- | --- |
| `src/stations/hall.js`, `parts.js`, `README.md` | open ends and escalators where a way begins; `travelator`, `gates`, `sides` |
| `src/stations/pasarseni/`, `merdeka/`, `muziumnegara/`: new `plan.js`, `hall.js` | the numbers of the hall moved into `plan.js`, so that the way can read them; signs that show the way |
| `src/stations/pasarseni.js`, `merdeka.js`, `klsentral.js`, `muziumnegara.js`, new `link.js` | the look of the way |
| `shared/stations.js` | `hide`: Entrance C and the bridge at Pasar Seni, as closed blocks; `through` at KL Sentral |
| `tests/pasarseni-hall.test.js`, `merdeka-hall.test.js`, `klsentral-hall.test.js`, `klsentral.test.js` | what is checked for all ways stands in `tests/walks.js` now |
| `docs/places/` | what is walked now |

- `shared/stations.js` and `tests/klsentral.test.js`: pull requests 5 and 7 are already joined here, take this version.
- Pull requests 21 (`roof-light`) and 23 (`exits-clear`) are in this branch too, because 23 and the walks change the same lines of `src/transit/stations.js`.
  Both measured how high the roof is over a board. Here is one version of it: the one of pull request 23 for the platforms, this one for halls and ways.

## Not checked

- A real phone, Safari, Firefox, a simple graphics chip. `npm run check:devices`: the long test comes after this.
- Nobody who knows the real places has walked there.

## Lines for NEXT.md

**In the table at the top:** 7a: "Masjid Jamek, Pasar Seni, Merdeka with Plaza Rakyat, and Muzium Negara with KL Sentral are done, 16 places are open".

**In "Who does what", C, step 5:** done, see the pull request.

**Still open in 7a:** two raised stations, two below ground, the monorail and KLIA Transit at KL Sentral through NU Sentral.
