# Roads with jams and accidents

The map has a tab "Traffic" (28 December 2026). **Jams** shows a working day on 22 roads, **simulated, not live**: they get slower and redder in the morning and in
the evening. **Accidents** shows 38 roads and places that the police and others name. All of it stays on the map: there are no cars in the 3D city.

| File | What is in it |
|---|---|
| [src/roads/lists.js](../src/roads/lists.js) | the roads, who names them, the links |
| [src/roads/day.js](../src/roads/day.js) | the simulated day, all its numbers |
| [public/roads.txt](../public/roads.txt) | where the roads run, taken from our map (OpenStreetMap) |
| [src/roads/layer.js](../src/roads/layer.js), [src/ui/traffic.js](../src/ui/traffic.js) | the drawing and the tab |

## What is real and what is a guess

| | | Where it is from |
|---|---|---|
| How much longer a drive takes in the rush hours | **real, for the whole city** | [TomTom](https://www.tomtom.com/traffic-index/city/kuala-lumpur/), Kuala Lumpur in 2025: 68.4 % longer in the morning, 102.1 % in the evening |
| How the traffic rises and falls over the day | **worked out** | The timetable of the Rapid KL buses for working days ([data.gov.my](https://developer.data.gov.my/realtime-api/gtfs-static), CC BY 4.0): how much more time they plan for the same way. The average of 128 of 253 ways, those where the planned time changes by a tenth or more |
| Minutes of jam a day on four roads | **measured** | University UPM in 2024, with data called Arids, in [The Sun](https://thesun.my/malaysia-news/call-to-charge-motorists-in-low-occupancy-vehicles-EM12694440): Jalan Sungai Besi 352, Jalan Kuching 288, Jalan Sultan Azlan Shah 234, Jalan Klang Lama 224 |
| Minutes of jam on the other 18 roads | **a guess** | 160 where only the old list of 2019 names the road, 180 with one list, 200 with two, 215 with three or more. Always less than what was measured |
| Where a jam begins on 9 roads | **named** | by a list. The road page says "Where" |
| Where it begins on the other 13 | **a guess** | where two of these roads meet, or all along the road. The road page says "Where (a guess)" |
| How a jam grows from there | **a guess** | it gets weaker with the distance, down to a third |
| Which way is jammed | **a guess** | both alike. In the timetable of the buses the ways into the centre and out of it hardly differ, in the morning and in the evening |
| Which roads are named for accidents | **named** | by a list. Darker means more lists, **not more accidents** |

## How the day is worked out

- 1 is an empty road, 2 means that a drive takes twice as long. **Slow** begins at 1.3, **Jam** at 1.8, **Bad jam** at 2.3. These three numbers are our choice.
- The shape comes from the buses, the height from TomTom: it is bent until the average from 7 to 9 and from 17 to 19 is the one of TomTom. An ordinary road then has 137 minutes
  of jam a day, less than every road of the lists.
- Each road gets a weight, so that it is jammed for as many minutes a day as the table says. At 18:00 a drive on Jalan Sungai Besi takes 2.6 times as long, on Jalan Kuching 2.4 times, on the others
  2.1 to 2.2 times. In the evening rush all 22 roads are jammed, at 7:45 most of them, at 13:00 none.
- On average over 24 hours a drive on an ordinary road takes 36 % longer in the simulation. TomTom says 43 %. At night the simulated roads are free.
- It is a working day. Weekends, holidays, rain and accidents are not in it.

## How it stays quick

The first version made a phone work too hard ("got issue, need check performance", 28 December 2026). Three things were slow. What holds since then:

- **Another time of day paints only the roads.** The map keeps two sheets: all that lies under the roads, and all that lies above them (`tint()` in [mapview.js](../src/ui/mapview.js)). Before, the whole
  map was drawn anew each time, four times a second while the day plays and at every step of a finger on the slider.
- **The dots** get 30 pictures a second in place of 60. Their canvas covers only the open part of the map and is less sharp on slow devices. There are only as many as the open part has room for:
  300 at most, on slow devices 150. No dots while the panel hides the map.
- **A slow device goes to the roads at once** when the tab is opened. On the way it had drawn the whole map six times.

Measured in hidden Chrome in the cloud, with the processor slowed down to that of a phone. "Work" is how much of each second the page is busy. The cloud has no graphics chip, so a real phone can be different.

| | Cheap phone, before | now | Weak phone, before | now |
|---|---|---|---|---|
| The day plays | 56 pictures a second, 593 ms work | 60, 325 ms | 56, 934 ms | 57, 546 ms |
| 18:00, nothing is touched | 60, 568 ms | 60, 265 ms | 59, 963 ms | 60, 492 ms |
| A finger drags the time | 30, 912 ms | 60, 609 ms | 15, 994 ms | 43, 875 ms |
| Opening the tab: the page is held up | 748 ms | 342 ms | 1,327 ms | 633 ms |

[tests/roads-dots.test.js](../tests/roads-dots.test.js) watches over it: small dots, only on the open map, 30 pictures a second, and only the roads painted for another time of day.

## Not checked

- **The news and government pages were read as search results only**, on 28 December 2026: the cloud cannot open most of them. Open a page before you use its numbers elsewhere.
- News often names only a part of a police list. So a road that is missing here is not a safe or an empty one.
- "Highway news after Aidilfitri" is about the days after a holiday, not about a working day. It names the LDP and the NKVE.
- The lists of the Selangor state assembly are old: 2014 for accidents, 2019 for jams. Where only they name a road, the tab says so.
- Nobody has compared the simulation with a real drive.
- How smooth the tab is on a real phone, and in Safari and Firefox.

**There may be better numbers for accidents:** an official file with the [black spots in council areas](https://archive.data.gov.my/data/dataset/data-lokasi-kerap-kemalangan-blackspot-di-kawasan-pbt/resource/30dccd66-10ac-4195-aad5-d73c002033cb)
(2023). The site refuses the cloud. Somebody can load it in a browser and add it here. For jams of each road there is no open data that we know of (looked for on 28 December 2026).

Not every road that a list names is here: our map has no Jalan Tarawih (jams) and no Jalan Serdang Jaya (accidents).

## Change it

1. A new list: a line in `LISTS`, with its link. A new road: a line in `ROADS`. Both in [lists.js](../src/roads/lists.js).
2. For a new road write its name in the map into `MAP` in [build-roads.mjs](../scripts/build-roads.mjs), then `npm run data:roads`. It takes two seconds. Do the same after `npm run data:build`.
3. `npm test -- tests/roads.test.js` says what is missing or lies beside the road.
