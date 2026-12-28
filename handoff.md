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
