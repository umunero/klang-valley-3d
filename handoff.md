# Handoff: the first Kancil, tuned

Written on 28 December 2026, because the owner wants to stop here. Branch `claude/relaxed-hypatia-vcyizv`. **No pull request is open for it**, and nothing of it is in `main` or online.
The other parts of this page, about the picture quality and about the walkway at Pasar Seni, are from other sessions.

The job: "Tune the Kancil", the owner said, and sent six links with pictures of real ones. No GitHub issue belongs to it.

## Done on this branch

- **Outside:** the Kancil of 1994 to 1997 was measured anew on seven photos: bumpers, square lamps, the shoulder below the windows, bonnet, slats, folds, the painted post between the
  doors, handles, locks and wheel nuts.
- **Inside:** a light dashboard with a tray and a hood over the dials, front seats in one piece up to the head, doors with cloth and a crank, bare metal around the windows.
- **Under the bonnet:** an engine with three cylinders.
- **For all cars:** new words for their tables, such as `own` (an inside of its own) and `cylinders`. No other car uses them yet, and the shapes of all others are the same as before.
- Tests for all this in `tests/kancil.test.js` and `tests/movingcar.test.js`.

Where everything is, all places in metres, and what is guessed: [docs/handover/kancil.md](docs/handover/kancil.md). Travellers see nothing of it: cars are switched off in the city (`cars` is
0 in `src/core/settings.js`).

## Half done

Nothing. An earlier wish of the same day, all models of Perodua and Proton, was stopped by the owner before anything was begun here. What is missing there stands in `handoff.md` on the branch
`claude/project-thread-wbuuio`.

## Checked

- With `main` (57ce87f) in it: all 2,526 tests in all 181 test files pass, and `npm run build` works. After that came only notes and two lines of a comment.
- All 90 shapes of the cars, number by number, against those in `main`: only the four of the Kancil are different.
- Pictures: beside the photos and from the same places, by day and by night, near, from the middle distance and from far away, also on "medium" and "lowest", with doors, bonnet and boot open.
- The garage as one file (`npm run build:garage`), on a wide screen and with 390 × 780 points: no errors.
- Merging with the two branches that change the same files, in a copy: see "Next step".

## Not checked

- **A real phone, or any device with a graphics chip.** All pictures were drawn by the processor. How smooth it runs was not measured.
- Cars driving in the streets of the city, Safari and Firefox.
- Nobody but the session that built it has reviewed it.

## Open

- **Guessed:** where battery, air filter, bottles and brake pump stand. Steering wheel, radio, heater, glove box and pedals are those of the Daihatsu from which the Kancil was made.
- **The length is not certain.** 3.345 m was taken, because it fits the photos best. Other pages say 3.365 m and 3.395 m, see [Sizes](docs/handover/kancil.md#sizes).
- The real Kenari and Axia have three cylinders too, but still show four plugs. `cylinders: 3` in `opens` of their tables in `src/life/carshapes.js` would change that.
- Little room is left: with moving parts the Kancil has 9,853 triangles, and 10,000 are allowed.

## Sources

All photos were only looked at. None of them is in the repository.

| Source | Works? |
| --- | --- |
| Wikimedia Commons, `Category:Perodua_Kancil_(1994)` | Yes, but slowly. All eight photos came, and one of the inside of a Daihatsu Mira. It often answers 429 with a time to wait, mostly 10 seconds, and waiting that long was enough. Its search gave the same answer. No contact details were sent |
| [Curbside Classic](https://www.curbsideclassic.com/curbside-classics-asian/curbside-classic-1992-daihatsu-mira-l200-gran-limited-not-exactly-gran-but-not-that-limited-either/), a Mira of 1992 | Yes, after the owner had allowed it in the network of the session. The best source for the inside |
| [Getoutlines](https://getoutlines.com/blueprints/4059), a drawing of the Nippa of 2001 | Yes, but that is a later car. Only looked at, nothing was measured on it |
| paultan.org, a gallery of the Kancil | No. It refuses automatic visitors (403), and that was respected |
| YouTube, two videos of a Kancil | No, the network of the cloud does not allow it |
| Sketchfab, a model of a Kancil | No, the same. Its licence is still unchecked, and nothing was taken from it |
| Carfolio, Parkers, Wikipedia, the list of Perodua of 2009 | Sizes and engine, through web searches. The pages themselves were not opened |

## Questions for the owner

1. May this branch go into `main` as a pull request? Travellers will see no difference.
2. Does the Kancil look right to you? If something is wrong: what, and best with a photo.
3. Photos, if you have any, of a Kancil with square lamps: the dashboard, a door from inside, the open bonnet. They would settle nearly all that is guessed.
4. Shall the Kenari and the Axia get three cylinders as well?

## Next step

The owner decides about a pull request. Before it is opened:

1. Merge `origin/main` into this branch. Two others change the same files, and both were tried in a copy on 28 December 2026:
   - [Pull request 117](https://github.com/umunero/klang-valley-3d/pull/117) (trains and buses, still open then): only this page collides, because both sessions put theirs on top. Keep both.
     All 646 tests about cars and buses pass, and the build works.
   - The branch `claude/project-thread-wbuuio` (today's Proton Saga): this page, `docs/STATUS.md` and two places in `src/life/carshapes.js` collide. In the notes and in the comment above
     `panelsOf()` keep what both say. In `panelsOf()` itself both changes belong together:

     ```js
         return lod < 2 || spec.plain === false ? spec.skin(parts, r, c) : PAINT;
       }, (r, c) => c === 2 && raised(r - 1) && raised(r) && 'ridge');
     ```

     With that the tests of the Kancil, the new Saga and the moving parts pass, and the build works.
2. Run `npm test` and `npm run build`.
3. Look at the Kancil once more: `npm run dev`, then `/dev/garage.html`, by day, at night and with everything open.

If photos come first: dashboard and seats are made by `kancilCabin()` and `tallSeat()`, the doors by `kancilDoor()`, all in `src/life/carshapes.js`, and the engine by `engineOf()` in
`src/life/carparts.js`.

---

_From here on: the pages of two other sessions, as they were. Their pull requests 115 and 114 were merged on 28 December 2026._

# Handoff: the page learns the picture quality, and what is left of the issues

Written on 28 December 2026, because the owner wants to stop here. [Pull request 115](https://github.com/umunero/klang-valley-3d/pull/115) brings it into `main` on the same day, at the word of the owner, and so it goes online.
The second part of this page, about the walkway at Pasar Seni, is from another session.

## Done in this pull request

[Job 4b](docs/NEXT.md#4b-the-page-chooses-the-picture-quality-by-what-it-sees): "Automatic" goes by how the city really ran on a device, not only by a short test at the first visit.

- `src/core/nextvisit.js`, new: which level the next visit takes, up or down, and with which picture it begins.
- `src/core/pace.js`: a screen that refreshes itself only 30 times a second, like that of a phone that saves power, is not taken for a slow device any more. "Save battery" begins
  with 30 pictures a second, not with 15.
- `src/core/settings.js`: an Apple chip counts as half a laptop at least, so a new iPhone begins with 60 pictures a second and not with 30.
- `src/core/device.js`: a level that made the page close gets one more try after 9 days. The second time counts for good.
- `src/ui/panels.js` and `src/ui/check.js`: the settings name the level of the next visit and have a button "Reload now". **Check this device** says more about the sharpness and the chip.
- `docs/devices.md`: the results of the owner's iPhone and Surface, and [what looks nicer](docs/devices.md#what-looks-nicer), "low" or "medium".

## Half done

Nothing. The comparison of the old and the new rules is finished as well, its numbers stand in job 4b. The script for it is not in the repository. Who wants to do it again can start with the
made-up devices in `tests/visits.js`.

## Checked

- On 52f8eea, with `main` (baaf821) in it: all 2,515 tests pass, `npm run build` and `npm run build:claude` work. After that came only this page and three lines in `docs/NEXT.md`.
- 13 made-up devices with up to 60 visits each (`tests/nextvisit.test.js`), and 1,377 others with the old and the new rules.
- The real page in a hidden Chrome that pretended to be an iPhone: two visits and the settings before the last change of the rules, and with everything joined a first visit with
  **Check this device**. No errors.

## Not checked

- **A real device.** No phone and no laptop has tried the new rules, and nobody has seen "medium" on the iPhone.
- `npm run check:devices`: the cloud has no graphics chip.

One risk: "medium" needs about 530 MB, "low" 310 MB. Safari does not tell how much memory there is, so on an old iPhone the page could close. Then the next visit is on "low" again.

## Open

- **iPhone**, on the page online: walk around for three minutes, open the settings, press "Reload now", then **Check this device**, and send the result. It shows whether "medium" is smooth there, and
  whether iPhones could have it at their first visit.
- **Surface:** `npm run check:devices` before and after.

What is left of the issues that this session led. All that was built for them is in `main` (pull requests 86 and 109), and no branch `claude/issue-…` holds anything more.

| Issue | What is missing |
| --- | --- |
| [28](https://github.com/umunero/klang-valley-3d/issues/28) The long test | Not started. It needs a PC that nobody uses for more than an hour. What the Surface measured stands in [devices.md](docs/devices.md#everything-joined) |
| [29](https://github.com/umunero/klang-valley-3d/issues/29) Weak phones | It is built. Only the measurement is missing: the long test, or a real weak phone |
| [47](https://github.com/umunero/klang-valley-3d/issues/47) Safari and Firefox | Firefox on a Mac or on Windows. Safari on the Mac is done, and an iPhone had no errors (Chrome, which has the engine of Safari there) |
| [50](https://github.com/umunero/klang-valley-3d/issues/50) Real phones | A tablet, an Android phone, an old or cheap phone, and five minutes of real use. The check on an iPhone is done |

[Issue 64](https://github.com/umunero/klang-valley-3d/issues/64) with pull request 82 belongs to another session. Nothing was touched there.

## Questions for the owner

1. The Surface stays on "medium", because that looks nicer in the pictures than "low", even though it is less sharp. Do you see it the same way?
2. Is the new print on the shirt of the avatar all right (issue 42)?
3. Every second train of the Kelana Jaya Line and of KLIA Transit is the newer kind (issue 41). Is half and half right?
4. Real malls still have made-up shops at the street (issue 49). Leave them?
5. Photos, if you have any: each door of Masjid Jamek with its letter. What else a photo would answer stands under "Open" in the table [Fifteen issues](docs/NEXT.md#fifteen-issues-27-december-2026).

## Next step

The check on the iPhone, as described under "Open". If "medium" is not smooth there, or the page closes, the rules to look at are `worth()` and `nicer()` in `src/core/nextvisit.js`.

---

_From here on: the page of the session that built the walkway at Pasar Seni, as it was. Its pull request 114 was merged on 28 December 2026 (baaf821)._

# Handoff: Pasar Seni walkway and footbridges

Written on 28 December 2026. Branch `claude/laughing-brahmagupta-9vnoqs`,
[pull request 114](https://github.com/umunero/klang-valley-3d/pull/114): open, not merged. Nothing of it is online yet.

## Done in this pull request

- The guide, the trip planner, the lesson and the map lead over the walkway across the river from exit E of Pasar Seni (LRT, KJ14), in and out: five ways, up to 230 m shorter
  than the street. The list is `shared/footways.js`, made by `npm run data:footways`.
- The walkway ended at the wall of a building across the river. That building is cut open around the footways that OpenStreetMap has inside of it: `through` of `pasarseni` in
  `shared/stations.js`. The steps inside end a little earlier, so that the rails open: `ENDS` in `shared/links.js`.
- `shared/through.js`: a sliver of a building that one cut leaves no longer stands across the next cut.
- `src/transit/planner.js`, `reachOf`: for a place nearer to the foot of a footbridge than to the stairs, the real way in the street counts and not the straight line over the river.
- New test in `tests/footways.test.js`: no house and no rail stands across a footbridge that the guide uses.

Merged and online before: heights (87), Masjid Jamek (97), footbridges (100, 102, 104), doors into the halls (111), the guide over nine other footbridge ways (112).

## Checked

- After merging `main` into the branch (commit `e53495d`): all 179 test files, 2,499 tests pass, and the build works.
- Before that merge: in the browser the guide led somebody in and out over all 14 footbridge ways at five stations, 28 of 28 trips arrived.
- Before that merge: `npm run check:stations`, 175 stations, nothing new. Pictures of the walkway and the building by day and by night.

## Not checked

- No real phone, and the page online was not opened.
- How smooth it runs: `npm run check:devices` cannot be measured in the cloud.
- The guided trips and the station check were not run again after the merge of `main`.

## Open

- Who comes to Pasar Seni by the MRT (KG16) is still led to exits A and B, also to a place across the river.
- The camera arrow shows only exits with stairs, not footbridges.
- The change between LRT and monorail at Titiwangsa over the bridge takes about as long as by the stairs. It was left alone.
- Who walks straight on where a footbridge bends can fall through the corner (seen at Sultan Ismail).

## Questions for the owner

1. Shall pull request 114 be merged? That puts it online.
2. Photos, if you have any. Nothing was invented where one is missing:
   - the inside of the building across the river at Pasar Seni (now plain walls with windows);
   - where the footbridges meet Subang Jaya, Sentul, Maharajalela and Titiwangsa;
   - the footbridge at Bukit Nanas, and the one with a glass roof over Jalan Melaka at Masjid Jamek.
3. The block beside Bukit Bintang MRT is now 8 m high instead of 39 m. Is that right?

## Next step

The owner decides about pull request 114. If `main` has moved on by then: merge `origin/main` into the branch, run `npm test` and `npm run build`, then merge.
After that, the first open job is the way from the MRT at Pasar Seni to exit E: `streetExits` and `nearestExit` in `src/transit/planner.js`, `exitFor` in `src/transit/passage.js`.
