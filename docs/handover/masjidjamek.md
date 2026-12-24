# Handover: the walk at Masjid Jamek (H1, job 7a)

Branch `claude/intelligent-rosalind-d60f31`, session C, 25 December 2026. It has `main` in it, also the Blender tool. Nothing here was made
with Blender: the rooms have to fit the map, and they are flat.

`docs/NEXT.md` and `docs/STATUS.md` are those of `main` again. Their old text on this branch ("not finished", "one test fails") is out of
date. What belongs there now is at the end of this page.

## Done

- One walks from the Kelana Jaya Line to both raised platforms (Ampang and Sri Petaling Lines) and back, through the real rooms: the hall
  above the platform, the plaza north of Jalan Tun Perak, the passage under the street, the stairs. The screen does not go dark.
- The guide, arrows on the floor, 65 boards, the lesson and the planner lead the same way. The signs alone are enough, too.
- **Signs:** the platform with its own number, the lines and where the trains end. On the platform a sign says which trains stop there.
- **The wrong train:** the button says "Get on the wrong train, to ..." when it does not go where the guide leads.
- **Camera, in the whole game:** it stays below ceilings and doors, above stairs, and does not go through walls. From room to room it moves
  softly. A sign that comes between the camera and the player fades, with its case and its rods.
- **Stairs:** people walk on the steps, not on the edge of the escalator. Three wide flights have a handrail in the middle.
- **Mended on the way:** the hole in the wall next to the stairs of platform 1; `hallInside` crashed when an exit had a `board` but its
  station no file; the city was seen through the wall on the landing below platform 1.

## For other places

A new place gets a file like `src/transit/masjidjamek.js` (points, links, rooms, signs, sentences) in the list `PLACES` of
`src/transit/passage.js`, and one that draws its rooms, like `jamekrooms.js`.

**Still made only for Masjid Jamek**, to be made general before the next place (step 5 of C):

- `src/transit/stations.js` calls `jamekrooms.js` by name (`prepare`, `shell`, `below`, `above`, `outline`).
- `src/transit/onfoot.js` knows the part `out`, `src/transit/travel.js` the goal `'both'`.
- `src/transit/passage.js` takes station 0 as the one below ground and station 1 as the raised one.

**Good to know, also for `src/stations/`:**

- A board that hangs over a way: draw it with `signs.hang(draw, rods)` and its case with `signs.case(...)`. Then it fades when the camera goes
  through it. A flat board on a wall needs nothing.
- The wall above a door: `t.lintel(x0, z0, x1, z1, low)`, not `t.wall`. Only the camera knows it and goes below it. With `t.wall` the camera
  jumps to the player at every door.
- An opening in the ground with thin walls around it: `openGround()` cuts exactly, `cutGround()` paints a soft hole. Openings must not lie on the
  edge of a map tile.
- Two parts of a way that see each other through an opening need `hole: true`, or the rooms below are left out. `tests/view.test.js` finds that.
- Tests: `tests/walker.js` walks by the signs or the guide, `tests/drawn.js` finds what is seen first from a place, `tests/jamek.js` builds the
  two stations. They are not tests themselves.

## Guesses

- Lengths and the exact places of stairs. The order of the rooms and the levels are from [how-to-travel.md](../how-to-travel.md#changing-at-masjid-jamek).
- The platform numbers of the Kelana Jaya Line (1 to Gombak, 2 to Putra Heights) are taken from KLCC and Pasar Seni.

## Not built

- Gates between the plaza and the street, lifts, other people.
- The station from outside, the mosque and the river side: that is H2 (B4).

## Open, and seen on the way

Small, at Masjid Jamek:

- On the smallest screen (320 × 568) the text of the guide is narrow, a long sentence takes 7 to 9 lines. On long stairs up the player stands
  behind the panel of the guide. The panel and the map can cover a sign that hangs there.
- "Get off at Masjid Jamek" is offered right after getting on, while the guide says to stay on.
- The goods in the kiosks of the plaza seem to float a little.
- The strip of pavement with the yellow line runs into the west wall of the small house over the stairs. Not looked into.
- Behind the player's back there may be a wall, right after getting off or at the head of the stairs on platform 2. Then the camera is so close for a
  second or two that one looks with the player's eyes. Idea: lift it over low walls.

At all stations, older than this branch:

- People can walk on the balustrade between two escalators of an underground platform.
- Some exits of Titiwangsa, Pudu and Sultan Ismail stop the walker of the review. Not looked into.
- The clock runs 24 times faster than the trains drive. So "3 min" on the board is over sooner than somebody thinks.
- The ceilings of the raised halls and over the platform of underground stations are only drawn, the camera does not know them. It keeps below them
  through the height of the room.
- At Hang Tuah the camera jumps once, by 1.7 m, on the stairs down to the platform.

