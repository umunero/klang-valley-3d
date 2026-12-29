# Handoff: the insides of all trains, the buses at Pasar Seni, and 20 road vehicles

Written on 28 December 2026, because the owner wants to stop here. Branch `claude/confident-albattani-4kriop`,
[pull request 117](https://github.com/umunero/klang-valley-3d/pull/117). The session that built it is archived: whoever goes on starts from this page.
**On 29 December 2026 it was joined with the newest `main` ("Join 117") on the branch `main-q0kjph`: [pull request 135](https://github.com/umunero/klang-valley-3d/pull/135).** It is not online yet: the owner decides.
The other parts of this page, about the picture quality and about the walkway at Pasar Seni, are from other sessions.

## Done on this branch

- **The insides of all trains** (LRT, MRT, Monorail, KLIA Transit). The owner said: "i saw the interior had issue". There were holes at every way into the next car, at the ends of the benches and at the
  front window, two poles in one place, poles that ended in the air, and one walked through them. Now every line has an inside of its own, built after photos, and people and the camera go around the
  poles. The list for each line, what is not known and how it is made: [trains.md](docs/handover/trains.md#the-inside-28-december-2026).
- **Seven buses stand at the Pasar Seni hub** ("Place the buses"): lines 600, 640, 650, 750, 751, 772 and 780. They do not drive, and nobody gets in. Weak devices show two of them:
  [road-vehicles.md](docs/handover/road-vehicles.md#buses-at-a-hub).
- **20 buses, vans and taxis** as models, each with its photos and what is guessed: [road-vehicles.md](docs/handover/road-vehicles.md). In the city only the seven above are to be seen. All of them are in a
  showroom: `npm run build:showroom`. The owner has it as a private page, up to date with this branch.
- The number plates are made up: "car plate no need follow".

For everybody who puts something turned into the city: `meshOf()` in `src/world/built.js` is only for things that are never turned, and it chooses itself what is drawn. After a merge that made the windows of
the buses black. They make their meshes themselves now, like trains and cars, and `tests/standing.test.js` watches over it.

## Half done

Nothing.

## Checked

- Joined with `main` (47c7c2e) on 29 December 2026: all 2,861 tests pass, `npm run build` works, `npm run check:stations` finds nothing new at 175 stations. The insides of the trains are the same as on
  this branch, dot for dot. A real ride with each of the eight insides, the hub by day, at night and on "lowest", and the cars in the jams, whose windows are drawn in a new way since then, were looked at.
- With `main` (57ce87f) in it: all 2,719 tests in all 185 test files pass, and `npm run build` works. One ride (Kelana Jaya) and the hub by day were looked at again. After that came only notes.
- The rest was checked before that merge, which changed only the guide, the map and the start page. Pictures of all eight kinds of trains by day and at night, a real ride with the trains of every line on "medium", walking and sitting, three more on "low" and "lowest", and one in the finished build with
  320 × 568 points. No errors.
- The hub on all four levels, by day and at night. Walking into and along every bus, and jumps into one: nobody gets in or stays locked in. `npm run check:stations -- KJ14`: nothing new.
- The showroom with 320 × 568 points and on a wide screen, all 20 vehicles.

## Not checked

- A real phone, and a computer with a graphics chip. How smooth it runs was not measured: `npm run check:devices` cannot be measured in the cloud. A car from near has up to 14,000 triangles now, before it
  were 10,000.
- The owner has seen pictures, but has not walked through a train yet.

## Open

- Made up or guessed, because there is no photo: the desk at the front window of all trains, the colour of the seats of the Shah Alam Line (two reports say purple), the bus of line 780.
- Not built: the white islands with seats in the end cars of the Monorail.
- Platforms A, B5 (line 770) and F of the hub are empty.
- Other places for buses and taxis: only ideas, see "Where the next ones could stand" in [road-vehicles.md](docs/handover/road-vehicles.md#buses-at-a-hub).

## Questions for the owner

1. Shall pull request 117 be merged? Then the trains and the buses go online.
2. Is the inside of the trains what you meant? If something else is wrong: which line, and best a screenshot.
3. Photos, if you have any: an empty car of the Shah Alam Line, the front window of any train from inside, the end car of the Monorail, a bus of line 780.
4. Shall buses or taxis stand at other places too? For taxis somebody has to say where a rank is.

## Next step

It is joined with `main` in [pull request 135](https://github.com/umunero/klang-valley-3d/pull/135), and the owner decides whether it goes online. On a computer with a graphics chip: `npm run check:devices` before and after.

---

_From here on: the page of the session that built the choice of the picture quality, as it was. Its pull request 115 was merged on 28 December 2026 (87a46b3)._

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
