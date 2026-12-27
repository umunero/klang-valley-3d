# Handover: the walk at Masjid Jamek (H1, job 7a)

Branch `claude/intelligent-rosalind-d60f31`, session C, 25 December 2026. It has `main` in it, also the Blender tool. Nothing here was made
with Blender: the rooms have to fit the map, and they are flat.

`docs/NEXT.md` and `docs/STATUS.md` are those of `main` again. Their old text on this branch ("not finished", "one test fails") is out of
date. What belongs there now is [at the end of this page](#lines-for-nextmd).

It joins `main`, `bukit-bintang-looks` and the branches of KLCC, KL Sentral and Pasar Seni without conflicts (tried with `git merge-tree`, not
built). With `job-4` it clashes in `signs.js` and `stations.js`; C solves that in job 4a.

## Done

- One walks from the Kelana Jaya Line to both raised platforms (Ampang and Sri Petaling Lines) and back, through the real rooms: the hall
  above the platform, the plaza north of Jalan Tun Perak, the passage under the street, the stairs. The screen does not go dark.
- The guide, arrows on the floor, 66 boards, the lesson and the planner lead the same way. The signs alone are enough, too.
- **Signs:** the platform with its own number, the lines and where the trains end. On the platform a sign says which trains stop there. Two
  signs that are read together never show different ways to the same line.
- **The wrong train:** the button says "Get on the wrong train, to ..." when it does not go where the guide leads.
- **Stairs:** people walk on the steps or on the escalator, not on the edge between them. Three wide flights have a handrail in the middle.

In the whole game:

- **Camera.** It knows the rooms of all stations, also the covered stairs from the street. It stays below ceilings and doors and above stairs, does
  not go through walls, and moves softly from room to room. On the way from the street to the platforms above the ground nothing hides the player any
  more; before, the roof did so on 43 % of the way over the street stairs. A sign that comes in between fades, with its case and its rods. In a jump the
  camera stays calm.
- **15 stations on the ground** (such as Chan Sow Lin): one walked with the head through the platform roof on the stairs. The roof begins further out
  now, and the stairs have a small roof of their own.
- **Boards over the platform doors** below the ground were half inside the wall where the platform is curved ("d Jamek"). Each hangs on a flat piece of
  the wall now.
- **Upright phones:** the words of the guide have the whole width, so two lines are enough instead of up to nine. The small map stands at the right and
  no longer covers the player.
- **Mended on the way:** the hole in the wall next to the stairs of platform 1; `hallInside` crashed when an exit had a `board` but its
  station no file; the city was seen through the wall on the landing below platform 1; the goods in the kiosks of the plaza lie on shelves.

## Checked

- `npm test`: 310 tests, all pass. `npm run build` works.
- **By nothing but the signs:** the tests walk from every door of a train and from the street. Two testers who knew nothing but the pictures walked it
  in the game, there and back. What they misread is mended, but nobody has walked it again since.
- **With the guide**, in hidden Chrome on Windows, from one train into the next: to Ampang and to Gombak on a computer, on an imitated phone
  (390 × 844) and on the smallest one (320 × 568), by day, and once at night. The console stays clean.
- From the street to the platform and back, by day and by night, at Masjid Jamek (both exits), Bangsar and Chan Sow Lin.
- Along the streets to Masjid Jamek from twelve directions, each time with the guide into the right hall.
- A script walked all ways between street and platform at every station that is not below the ground, in and out (916 ways). Nobody gets stuck.
- Loading the page again on the way, a trip from "Where I am" on the way, the list of exits at stations with one and with two levels.

**Not checked:** `npm run check:devices`, so nobody knows whether weak phones are as fast as before. A real phone. Safari and Firefox. A simple
graphics chip.

## For other places

How to make a way on foot at another place: [walks.md](walks.md). That is much shorter than what was needed here: `src/transit/masjidjamek.js` and
`jamekrooms.js` are only for Masjid Jamek, with its plaza and its two raised platforms.

**Good to know, also for `src/stations/`:**

- **The camera has to know every room.** `roomsOf()` in `src/transit/rooms.js` lists stairs, halls, platforms and ways to the street of all stations,
  with the height of the ceiling. A station with its own roof or hall has to give its own heights there. `src/stations/hall.js` still tells the camera one
  height for the whole hall.
- **A roof one can stand under** goes into `t.floor` as well, a wall into `t.wall`, both as they are drawn. What is only drawn, the camera goes through.
- **The wall above a door:** `t.lintel(x0, z0, x1, z1, low)`. Only the camera knows it and goes below it. If somebody can walk into it, `t.wall` too.
- **Along an escalator** `side(t, x0, x1, y0, y1, z)` in `stations.js` is a wall that rises with it. Without it people walk on its edge. The escalators in
  `src/stations/hall.js` do not have it yet.
- **A board that hangs over a way:** draw it with `signs.hang(draw, rods)` and its case with `signs.case(...)`. Then it fades when the camera goes
  through it. A flat board on a wall needs nothing. On a curved wall give `sign()` a `slope`.
- **An opening in the ground** with thin walls around it: `openGround()` cuts exactly, `cutGround()` paints a soft hole. Openings must not lie on the
  edge of a map tile.
- Two parts of a way that see each other through an opening need `hole: true`, or the rooms below are left out. `tests/view.test.js` finds that.
- **Tests:** `tests/street.test.js` walks from the street to the platform and looks through the camera; add the code of a station to its lists.
  `tests/walker.js` walks by the signs or the guide, `tests/drawn.js` finds what is seen first from a place, `tests/jamek.js` builds the two stations.

## The six entrances (issue 45, 27 December 2026)

- Exits A to F of KJ13 are in `SITES` (`shared/stations.js`), one look each in `src/stations/masjidjamek/entrances.js`. What each one is:
  [places](../places/masjidjamek.md#the-six-entrances). The walk between the lines did not change.
- Station boards have the letters A to D only. E and F bring their own boards (`exitE`, `exitF`).
- An entrance look with `stairs: true` has no escalator beside the steps (`src/transit/stations.js`).
- A new soft hole in the ground must stay 12 m from the first corner of an exact opening, or `tests/openings.test.js` fails. That is why E stands where it does.
- F stands 4 m from its OpenStreetMap point, so that the foot of the footbridge stairs beside it stays free.
- Over the stairs of every entrance below ground (all stations), raised ways of the map lower than 2.3 m are cut out, with their rails
  (`src/world/cut.js`, `src/world/make.js`), and nobody stands on them (`src/world/solids.js`). Test: `tests/open-over-stairs.test.js`.
- Tests: `tests/masjidjamek-entrances.test.js`. Pictures: `npm run look -- scripts/views/masjidjamek-entrances.json`.

## Guesses

- Lengths and the exact places of stairs. The order of the rooms and the levels are from [how-to-travel.md](../how-to-travel.md#changing-at-masjid-jamek).
- The platform numbers of the Kelana Jaya Line (1 to Gombak, 2 to Putra Heights) are taken from KLCC and Pasar Seni.

## Not built

- Gates between the plaza and the street, lifts, other people.
- The station from outside, the mosque and the river side: that is H2 (B4).

## Open, and seen on the way

Small, at Masjid Jamek:

- Who turns at the foot of the wide stairs has the handrail right before the camera for a moment.

At all stations, older than this branch:

- The clock runs 24 times faster than the trains drive. So "3 min" on the board is over sooner than somebody thinks.
- The ceilings of the raised halls and over the platform of underground stations are only drawn. The camera keeps below them through the height
  of the room.

## Lines for NEXT.md

**In the table at the top:** 7a: "Masjid Jamek is done, 19 places are open".

**In "Who does what", C, step 1:** done, see the pull request. The device check of the walk is part of the long test (step 2).

**Job 7a, "Where it stands":** One walks at Masjid Jamek: from the Kelana Jaya Line to both raised platforms and back, with the guide or by the signs
alone, without a dark screen. How it is made, and what a new place needs, is in [handover/masjidjamek.md](handover/masjidjamek.md). At the other 19
places nobody walks. The guide only says "Change to ...". On the escalator a list comes up, the screen goes dark, and you stand in the ticket hall
of the other station.

**Job 7a, "What is missing", now only at the 19 other places:** a way to walk; signs to the other line; a guide that says one step at a time; the
real platform numbers (`platformNo` in `src/transit/passage.js` has those of Masjid Jamek); the bridges at Bukit Bintang; the same in the lesson.

**Done for all stations, so take it out of the list:** the guide warns before somebody gets on a train to the wrong end, and says why it makes a
new route. It names both lines where either train will do.

**Job 7a, "Where it is in the code", new first line:** One place is one file: `src/transit/masjidjamek.js` has the points, links, rooms, signs and
sentences, `src/transit/jamekrooms.js` draws them. `src/transit/passage.js` finds the way and the arrows for any such file.
`src/transit/onfoot.js` tells the game where on the way the player is. `src/transit/rooms.js` tells the camera about the rooms of all stations.

## Lines for STATUS.md

**Summary:** take out "What is missing: the way on foot from one line to another inside a station" and write: "At Masjid Jamek one walks from one line
to the other; at 19 other places the screen still goes dark."

**Done:**

- **Changing on foot at Masjid Jamek**: one walks between the Kelana Jaya Line and both raised platforms without a dark screen, with signs, floor
  arrows, the guide and the lesson.
- **Camera in stations**: it stays inside the rooms, and no roof, wall or sign hides the player on the way from the street to the platform.

**How it was checked:** `npm test` has 310 tests. At Masjid Jamek in hidden Chrome on Windows: with the guide to and from the raised platforms, by day
and at night, on a computer and on imitated phones (390 × 844 and 320 × 568), and there and back by the signs alone.

**Not checked:** the walk on a real phone, in Safari and Firefox, and on a simple graphics chip.
