# Handover: Masjid Jamek (job 7a)

**Do not go on here.** Another device did the same step at the same time and is further: go on with the branch
`claude/intelligent-rosalind-d60f31` (from `3123564`), where the walk was tried in the game. This branch is only kept to compare.
See the overview on the branch `handover-2026-12-25`, `docs/handover/README.md`.

Branch `claude/job-7a-again-5348db`. Stopped on 25 December 2026, before the first walk in the browser.

## Done

- Up to `d0a1e38` (the session before): the rooms, stairs, passage, signs, floor arrows, guide and lesson.
- `805f9c3` (WIP): `bukit-bintang-looks` at `017650e` is merged in, and with it `main` at `c31a9ff`. The walk is connected, and the
  button "Get on" warns. The commit is called WIP because nobody has walked it in the browser. No conflict marks are left.

## How the conflicts were settled

- `src/transit/stations.js`
  - Imports, and `s.passage` with `s.own` in `prepare`: both sides kept.
  - `cutGround`: the numbers of `main` (-4.4 to 4.2, half width 1.8; plain devices 4.6 and 2.1), drawn with our `hole()`.
    `openGround`, for the stairs at Masjid Jamek, still has its old size without extra for the soft edge.
  - Doors in `hallInside`: street exits, `own.file.doors` (Bukit Bintang) and `passage.plan.doors` together, as [from, to].
  - Exit signs over the escalators in `underRooms`: left out where there is a way on foot, and where the station has a hall.
- `docs/NEXT.md`: our text, with the point about the bridges at Bukit Bintang. `docs/STATUS.md`: the text of `main` with our lines.
- Merged by itself: `guide.js`, `signs.js`, `hud.js`. In `guide.js` the hall hook comes after `walkOn`. `signs.js` and `hud.js`
  were not read line by line. `paint.js` still has `fillStyle = '#000'` before the loop over `holes`.

## The patch `job-7a-travel.js.patch`

All parts are in `src/transit/travel.js`, so it is not copied here. `seat()`, `sit()`, `bound()` and `layoutOf(line).doors` are as in `main`.
New besides the patch: `warns(train)` in `guide.js`. The button then says "Wrong train, to ..." in place of "Get on, to ...". It only
looks at the station where the guide waits for a train, and one can still get on. A line in `tests/passage.test.js` checks it.

## Open, in this order

The walk:

1. In the browser: from the Kelana Jaya Line to the right train to Ampang and back, without a dark screen; with the guide and by the
   signs alone. Also the list of exits at the stairs, "Skip the walk", and the button at a wrong train.
2. Walk the hall at Bukit Bintang again: `travel.js` and `guide.js` now serve both.
3. Look at the edges of the ground around the stairs (`openGround`), also on "lowest".
4. Then change "not connected yet" in `docs/NEXT.md` (table, and "One step is left there") and in `docs/STATUS.md`.
5. On a phone, and `npm run check:devices` on a computer that does nothing else.

The looks: nothing is begun. No video, photo or Street View was looked at by this session.

1. Watch walk-through videos of the change and compare levels, stairs, escalators, passage, gates, signs, platform numbers and colours.
   Where `docs/NEXT.md` and a recent video disagree, follow the video.
2. Outside: entrances and street, the mosque, the river side, Merdeka Square with the Sultan Abdul Samad Building.
3. Write `docs/places/masjidjamek.md` with source, what matches and what differs. Write "not known" where no source shows it.
4. Look at it by day and by night, on "high" and "lowest".

Known to be missing: gates between the plaza and the street, and lifts.

## Another station with a way on foot

One file for each station, like `src/transit/masjidjamek.js` (`codes`, `build`, `doors`, `goals`, `platforms`, `numbers`, `words`, `boards`).
Add it to `PLACES` in `src/transit/passage.js`. Not general yet: `stations.js` calls `jamekrooms.js` directly to draw the rooms, `onfoot.js`
uses the point names `of` and `wm` and the part `out`, and `passage.js` takes station 0 as the one below ground and 1 as the raised one.

## Checked, and not checked

- Checked on the merged code: `npm test`, 189 of 189 pass; `npm run build` passes. The tests walk all ways, with the guide and by the
  signs, but without the real `travel.js`.
- Not checked: anything in the browser, light and camera on the way, Bukit Bintang after the merge, phones, speed.
- The session before walked it in the browser, but on the older code (see `docs/STATUS.md`).
