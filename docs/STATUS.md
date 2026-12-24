# What is done and what is not (24 December 2026)

## Done

- **Lesson**: From and To, up to three ways to go, real fares for tokens and cards, ten or so steps to try
  (machine, gates, signs, ride, change, way out). Then the same trip in the 3D city with a guide and tips.
- **Guide**: leads along streets, footpaths and footbridges, not through houses, to the entrance with the shortest way.
  Arrows on the ground and a line on the small map show it.
- **City**: 798,473 buildings and 42,000 km of roads and paths from OpenStreetMap, day and night, traffic, people, cars
  to drive, sound. Flyovers have ramps, footbridges have stairs.
- **Trains**: 8 lines with 175 stations: LRT, MRT, KL Monorail and KLIA Transit, no KTM. Underground, raised and
  ground-level stations follow the real ones. Timetable, travel times and route planner.
- **Landmarks**: Petronas Towers, Suria KLCC with the lake and its fountains, KL Convention Centre, KL Tower, Merdeka 118,
  Exchange 106, Batu Caves, Merdeka Square, National Mosque, Masjid Jamek, Thean Hou Temple, Bukit Jalil stadium, Sunway
  Pyramid, Blue Mosque, Putra Mosque. Those at KLCC were modelled after photos.
- **Devices**: four quality levels, chosen by measuring the device. Sharpness, details and pictures a second adjust
  themselves. When that is not enough for 30 seconds, the city gets simpler, also for the next visits. Old browsers and
  devices that are much too slow get the lesson and the map; they can still ask for the city.
- **Start**: the lesson works at once. Meanwhile the city is built in the background, so the page does not stand still:
  5 to 7 seconds on a laptop at the first visit, 3 at the next ones, 9 to 13 on an imitated phone with a mobile network.
- **Check this device**: goes through the city by itself for a minute and says how smooth it is, as a text to copy.
- **Online**: settings for GitHub Pages and Vercel.

## How it was checked

- `npm test`: 107 tests (planner, guide, ways on foot, ramps, fares, lesson, trains, traffic, people, picture speed,
  unpacking, landmarks).
- A robot walked every way in all stations (over 1,000 ways), again with the city around it, made all changes between
  lines, walked from 48 street corners to a station, and finished whole practice trips.
- Hidden Chrome on one Windows laptop, imitating screens from 320 x 568 to 3840 x 2160, slow processors, browsers
  without newer features, lost graphics and crashes. Also with Vulkan, as newer Android phones draw, and with OpenGL.
  And inside a protected frame of another page, as on claude.ai, with mouse and keys and with a finger.
  Also without helpers in the background, with broken ones, and with files that cannot be loaded.
  How smooth it was: [devices.md](devices.md).

## Not checked, or not perfect

The next steps are in [NEXT.md](NEXT.md).

- One real phone was used (Android, Chrome): 61 pictures a second, 100 % even. No iPhone, tablet, Mac, Safari or Firefox;
  they were only imitated in Chrome.
- **That phone has to be measured again.** These faults were found and mended afterwards: trees, people and street lamps close
  to the player were drawn at the Petronas Towers instead, every second far tree was missing, and on the level "medium" the
  sky was black and floors and walls had dark stripes. The city is right now, but there is more to draw. A laptop and all
  imitated phones are still smooth, see [devices.md](devices.md).
- On a laptop with a simple graphics chip, 8 to 14 of 100 pictures come late at the two busiest places.
- GitHub Pages and Vercel were prepared, but nobody has tried them.
- The sounds were measured, but nobody listened to them.
- The 3D city needs WebGL 2. Phones that are too slow for it get the lesson and the map.
- The map does not say how high bridges are. The heights follow rules: room for cars and trains below, ramps after them.
- Traffic lights work, but have no poles. Shops are typical ones, not the real shop of each address.
- "Arrive" in the route planner is real time. The day in the city runs 24 times faster.
- Changes for some weeks, such as closed platforms or fewer trains, are left out.
- Fares are those of June 2026.

## Renewing the map

`npm run data:fetch`, then `npm run data:build`. Run `npm test` afterwards, and look at the stations.
