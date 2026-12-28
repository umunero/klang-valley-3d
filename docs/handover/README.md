# Handover from the MacBook (25 December 2026)

For the main device. **Nothing here is assigned to anybody.** The owner stopped the building work on the Mac, so that the main
device can hand out the tasks again. Please put them into "Who does what" in [NEXT.md](../NEXT.md#who-does-what).

## Read this first

That table was made before this work was on GitHub. So that nothing is built twice:

- **B1, the walk at Masjid Jamek:** the branch in the table is the right one, `claude/intelligent-rosalind-d60f31`. It is further
  than the table says: since `3123564` the walk is connected and was tried in the game. Two devices did this step at the same time.
  The second version, from the Mac, is `claude/job-7a-again-5348db`. **Do not go on with that one**, it is only kept to compare.
- **B2, KLCC:** a first version is on `claude/place-klcc-e5a298`. Go on there, do not start again on `job-7b-klcc`.
- **KL Sentral with Muzium Negara** and **Pasar Seni with Merdeka and Plaza Rakyat** have begun too. **Bukit Bintang** has a newer
  version than `main`, and the real place is measured already.

None of this is in `main`, and there are no pull requests for it yet.

## What was done on the Mac

**In `main` already:** Bukit Bintang with its exits, ticket hall and monorail (pull request 2), clear stairs at all underground
stations (3), no other people and no cars, real seats, line ends and tile edges (4).

**On branches:**

| Branch | What is there | Tests | Notes |
| --- | --- | --- | --- |
| `bukit-bintang-looks` | The big crossing after photos, the footbridges to Lot 10 and Sungei Wang after Street View, holes in footbridges closed. The real place is studied: shapes, sizes, colours, names, all links. Most of that is not built yet | 170 pass | [bukitbintang.md][bb] |
| `claude/place-klcc-e5a298` | Street stairs, a hall to walk through, the tunnel to Suria KLCC, the front of Avenue K | 175 pass | [klcc.md][klcc] |
| `claude/place-kl-sentral-80661d` | Entrances of Muzium Negara, the front of the National Museum, name boards around KL Sentral | 174 pass | [klsentral.md][kls] |
| `claude/place-pasar-seni-312d2f` | The real exits of all three stations, the gates of Petaling Street, the temple, Central Market | 173 pass | [pasarseni.md][ps] |
| `claude/job-7a-again-5348db` | Do not use: the second version of the walk at Masjid Jamek. Nobody walked it in the browser | 189 pass | [masjidjamek.md][mj] |

All of them build. What matches the real place, what does not, and from which picture we know it, stands in `docs/places/` on each
branch. For Bukit Bintang it is in the notes themselves.

## How the branches fit together

1. **`bukit-bintang-looks` goes first.** The others in the list above are cut from it (`017650e`); it is at `a85a421` now.
2. Each of them joins `main` (`774392a`) without conflicts. So does the walk, `claude/intelligent-rosalind-d60f31` (`08b1173`), and
   it joins the branches of the places without conflicts too.
3. KLCC, KL Sentral and Pasar Seni clash with each other in one place in `shared/stations.js`: each adds its stations at the end of
   `SITES`. Keep all of them, each in its own `{ … },`.
4. When KL Sentral and Pasar Seni are both in, delete the line in `tests/klsentral.test.js` that expects no entry for `KG16`.
5. `job-4` clashes with the walk in `src/transit/signs.js` and `src/transit/stations.js`, and with `bukit-bintang-looks` in
   `src/stations/index.js`.

This was tried in a copy that is deleted again: `main` with the walk and the four branches of places. It builds, and 214 of 215 tests
pass; the one that fails is the slit in the wall of H1. Nobody looked at it, and its speed was not measured.

## Tasks to continue

The numbers are only names, not an order of who does what.

**H1. Finish the walk at Masjid Jamek.** Branch `claude/intelligent-rosalind-d60f31`. The list "What is left" is in job 7a in the
[`NEXT.md` of that branch][walk]: a slit of 6 cm in a wall, for which 1 of 201 tests fails, the way back from platform 1 by the
signs alone, some looks in the browser, the check of the devices and a review. The build works, that was tried on the Mac. Do not
merge it before the list is done.

**H2. Masjid Jamek like the real one.** After H1. Nothing has begun. The station after videos of the change; outside the entrances,
the mosque, the river side, Merdeka Square with the Sultan Abdul Samad Building.

**H3. KLCC.** Branch `claude/place-klcc-e5a298`. In this order: the platform, the side on which Avenue K lies, lifts, the sail canopy
of Suria, the Petronas Towers from close by. Our tunnel is 121 m long, the real one about 90 m.

**H4. KL Sentral and Muzium Negara.** Branch `claude/place-kl-sentral-80661d`. First mend two mistakes that Street View showed: the
pictures on the museum are earth tones, not bright, and the locomotive stands on the east side. Then the ticket halls, the walkway of
240 m, and the way through NU Sentral to the monorail. What the videos show is written down in its notes already.

**H5. Pasar Seni.** Branch `claude/place-pasar-seni-312d2f`. Ticket halls after videos, the link between the two lines, the
"Confluence" theme, the wings of the temple, the cornice of Central Market, the bus hub.

**H6. Merdeka and Plaza Rakyat.** Same branch as H5. Ticket hall and art, the link between the two, the bridge to Pudu Sentral, the
stadiums. There was hardly any Street View, so look for videos.

**H7. Bukit Bintang.** Branch `bukit-bintang-looks`. Nobody has to search again: begin with "Open, in this order" in
[its notes][bb]. The walkways, Lot 10 and the ground before it (the owner: "that part is all wrong"), the monorail, Sungei Wang,
Fahrenheit 88, Starhill, Pavilion, the crossing. Pintu D was built new after the owner said that it was wrong; compare it once more.
The owner wants to be asked before there is a pull request.

**H8. What the stations need from the shared code**, most of it in `src/transit/`:

- a station file can replace the look of the platform (KLCC), and draw its own roof, deck and columns (Bukit Bintang),
- a road of the map can be moved: at Bukit Bintang it lies under the monorail (`mend()` in `shared/stations.js`),
- exits farther away from the hall (exit D of KJ14 is 59 m from the middle, the code allows about 27),
- ways on foot at more places: KL Sentral to Muzium Negara, through NU Sentral to the monorail, Pasar Seni (65 m), Merdeka to Plaza
  Rakyat (180 m). What is still made only for Masjid Jamek stands in [masjidjamek.md][mj],
- `hallInside` in `stations.js` crashes when an exit has a `board` but its station has no file: guard it with `s.own &&`.

**H9. The other stations** in the table of job 7b, from Tun Razak Exchange on. Nothing has begun.

**H10. At the end**, with everything joined: `npm run check:devices`, a look by night and on "lowest", and a real iPhone.

**What can go on at the same time.** H1, H2 and H8 all change `src/transit/`, so only one session should have them. H3, H4, H5 with
H6, and H7 have files of their own. They share only `shared/stations.js` and small additions to `parts.js`, `hall.js`, `boards.js`
and `tests/stations.test.js`.

## Questions for the owner

- The corner of Lot 10 at the crossing is being rebuilt, and no picture shows it finished. Show the white folded metal that everybody
  knows? Our advice: yes, and change it later.

Answered by the owner on 27 December 2026 (issue 49):

- KL Sentral keeps its name everywhere. Only the name signs of its LRT station have a smaller second line, "sponsored by redONE"
  (`SPONSORS` in `src/transit/signs.js`).
- The tower has two names: "Merdeka 118" and, smaller, "Menara Merdeka Maybank". Where only one has room, "Merdeka 118". The search also
  finds it by "MMM" (`second` and `words` in `shared/landmarks.js`).
- No made-up shops at the foot of towers. Shop houses along the streets keep theirs. The rule is in `src/world/buildings.js` (`BARE`,
  `isTower`, `touching`, `atFoot`): a house of shops of 30 m or more (up to 4200 m2, or higher than 62 m) has a plain ground floor of
  glass and stone, and so have the walls of a shopping centre within 20 m of a tower (higher than 62 m) that it touches.
- The clock stays as it is.

## What the owner wants from the looks

- Tourists use the game to find their way, so it should be as close to the real place as possible. Check every model against
  current photos and videos, not from memory.
- Buildings from outside only. The inside of malls can be left out.
- Stations after videos of people walking through them.
- What still differs is written down in `docs/places/`, with the source and its date, so that it can be explained. Write "not known"
  instead of guessing.

**How to look things up.** Use Claude in Chrome. The first round of three sessions did without it and had to guess. Street View opens
with `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=LAT,LON&heading=DEGREES`; wait five seconds, then take a
screenshot. On YouTube open the video, jump to a time, take a screenshot. "Jalan Jalan MRT" has walking guides for many stations.
Chapter 3 of the [notes on Bukit Bintang][bb] says more, also how to measure sizes from pictures.
Pictures are only for looking: none go into the game or the repository.

## Not checked

- Nobody has compared the whole of these branches with the real places. Many shapes and colours are still guesses; the notes say
  which.
- `npm run check:devices` was not run on any of them, and no real phone was tried.

Already in `main` and no longer needed on GitHub: `job-3`, `job-6`, `job-7b-bukit-bintang`, `stairs-clear`.

[bb]: https://github.com/umunero/klang-valley-3d/blob/bukit-bintang-looks/docs/handover/bukitbintang.md
[walk]: https://github.com/umunero/klang-valley-3d/blob/claude/intelligent-rosalind-d60f31/docs/NEXT.md#7a-change-trains-on-foot
[mj]: https://github.com/umunero/klang-valley-3d/blob/claude/job-7a-again-5348db/docs/handover/masjidjamek.md
[klcc]: https://github.com/umunero/klang-valley-3d/blob/claude/place-klcc-e5a298/docs/handover/klcc.md
[kls]: https://github.com/umunero/klang-valley-3d/blob/claude/place-kl-sentral-80661d/docs/handover/klsentral.md
[ps]: https://github.com/umunero/klang-valley-3d/blob/claude/place-pasar-seni-312d2f/docs/handover/pasarseni.md
