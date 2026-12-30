# Roads with jams and accidents

The map has a tab "Traffic" (28 December 2026). **Jams** shows a working day on 22 roads, **simulated, not live**: they get slower and redder in the morning and in
the evening. **Accidents** shows 38 roads and places that the police and others name. In the city [cars stand and crawl](#the-cars-in-the-3d-city) on the same 22 roads.

| File | What is in it |
|---|---|
| [src/roads/lists.js](../src/roads/lists.js) | the roads, who names them, the links |
| [src/roads/day.js](../src/roads/day.js) | the simulated day, all its numbers |
| [public/roads.txt](../public/roads.txt) | where the roads run, taken from our map (OpenStreetMap) |
| [src/roads/layer.js](../src/roads/layer.js), [src/ui/traffic.js](../src/ui/traffic.js) | the drawing and the tab |
| [public/jams.txt](../public/jams.txt) | which streets of the map belong to the 22 roads, for the cars in the city |
| [src/roads/pieces.js](../src/roads/pieces.js), [src/life/lanes.js](../src/life/lanes.js) | their lanes, worked out when the player comes near |
| [src/life/jamflow.js](../src/life/jamflow.js) | how the cars drive |
| [src/life/jam.js](../src/life/jam.js) | how many there are around the player, and the drawing |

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

## The cars in the 3D city

The owner on 28 December 2026: "next the traffic can put on the 3d map?" They chose **"Cars in the jam"**: in the rush hours cars stand close together and crawl, and the trains pass above them. So
the city has cars again, **only on these 22 roads**. All other roads stay empty, and nobody can drive a car.

- **When and where:** the same simulated day as on the map. At 8:00 and at 18:00 the roads are full, at 13:00 the cars drive, at 3:00 hardly one is there. 46 of the 175 stations have such a road
  within 40 m. The fullest at 18:00: Ampang Park (KJ9), Subang Jaya (KJ28), IOI Puchong Jaya (SP24), Titiwangsa (MR11), Universiti (KJ19). The trains from Taman Pertama to Taman Connaught run above a jam all the way.
- **How they drive:** everybody keeps a distance to the next car, more when it is fast. Queues form and move backwards along the road, as on real motorways. Motorbikes ride between the rows. Traffic keeps to the left.
  - Where a lane ends everybody lets one in, from the right and from the left. Where two roads become one, who is nearer to that place drives first.
  - In a sharp bend a bus needs the lanes beside it as well, and the others wait.
  - Where two of the 22 roads cross they go in turns, and nobody drives onto the crossing who would have to stop there.
- **What drives there:** the [real cars](handover/moving-cars.md) of the owner, mostly Perodua and Proton, with lorries, buses, taxis and motorbikes. At night they have their lamps on.
- **Somebody on the road:** the cars stop, honk after a moment, and go on when the road is free. Nobody is hurt. One hears the road, the motorbikes that ride past, and the horn.
- **Behind the end of a road** of the list they drive on until they are out of sight, in a weaker jam.

| Level | Vehicles around the player | Models | Up to |
|---|---|---|---|
| lowest | none | | |
| low (most phones) | about 240 | 6 and a motorbike | 300 m |
| medium (most laptops) | about 440 | 10 and two motorbikes | 440 m |
| high | about 700 | 23 and two motorbikes | 560 m |

For a moment there may be a third more. Where the jam is dense the cars end earlier: they come out of the road and go down into it at that distance. When a device cannot keep up, it first shows fewer of them (`lighten()` in
[looks.js](../src/core/looks.js)). The numbers are `jam`, `jamKinds` and `jamFar` in [settings.js](../src/core/settings.js). With `jam: 0` nothing of it is loaded.
Everywhere else the code of the cars and their programs for the graphics chip come with the last details of the start: when the chip meets a new program the picture stands still, and theirs
take longest. Their shapes are made when one of these roads is near.

**All of this is a guess:** how fast one drives on an empty road (90 km/h on a motorway, 45 on a small street), how many cars stand and how much room they leave at each step of the jam, how common each model is, and
how many motorbikes there are. The number of lanes and their width come from the map, and there most widths are a guess, too.

What it costs for one picture at the busiest place, Ampang Park at 18:12, tried in Chrome in the cloud. The cloud has no graphics chip, so the times are only for the processor and may be a third more or less:

| Level | Vehicles there | More work for the processor | with a processor of 1/6 the speed | Triangles, with and without | Draw calls, with and without |
|---|---|---|---|---|---|
| low | 300 | 0.3 ms | 3 ms | 68,000, 45,000 | 72, 63 |
| medium | 520 | 1.2 ms | 6.4 ms | 296,000, 151,000 | 172, 127 |
| high | 760 | 1.2 ms | 12.2 ms | 428,000, 200,000 | 231, 154 |

The lanes of a map tile take 0.3 to 0.6 ms when it arrives, at worst 3.6 ms. The rest is done in the background.

**In the map two streets were missing:** below the stations Kentonmen and Jalan Ipoh the street runs on the ground, but OpenStreetMap calls it a tunnel there, so the map had left it out. It is closed now, and the
columns of Kentonmen stand between the two sides of the road (`GAPS`, `AMID` and `SPANS` in [links.js](../shared/links.js)).

Known, and not mended:

- **Real underpasses are not in the map.** There the cars go down into the asphalt at one end and come out of it at the other. Near a station one sees that only at Ampang Park (160 m away) and Taman Pertama.
  Real ramps would be a job of its own, see [NEXT.md](NEXT.md#13-traffic-on-the-map).
- **Now and then two touch for a second**, mostly a motorbike and a bus in a narrow lane or in a sharp bend. A program watched the cars as they are drawn, seven minutes at each of the 83 stations that have
  such a road within 300 m, at 8:00 and at 18:12 and on three levels, 48 hours together: cars touched each other for 32 seconds, motorbikes and others for 11 minutes. No queue froze.
- **Two slow queues:** between Titiwangsa and Hospital Kuala Lumpur, 350 m and more from the stations, three lanes of the DUKE become one in two places. There some cars stand for up to three minutes.
- **Kentonmen:** which exit has which letter, and where the stairs of the footbridge stand, comes from a rule and not from the real station. A photo is needed.

[tests/jamflow.test.js](../tests/jamflow.test.js) and [tests/jam.test.js](../tests/jam.test.js) watch over it: the lanes lie on the drawn roads and go on from one piece to the next, nobody is stuck or drives through
others, and cars come and go only where nobody sees it.

## How it stays quick

This is about the map. For the city see [above](#the-cars-in-the-3d-city).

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
- How smooth the tab and the cars in the city are on a real phone, on a computer with a graphics chip, and in Safari and Firefox.

**There may be better numbers for accidents:** an official file with the [black spots in council areas](https://archive.data.gov.my/data/dataset/data-lokasi-kerap-kemalangan-blackspot-di-kawasan-pbt/resource/30dccd66-10ac-4195-aad5-d73c002033cb)
(2023). The site refuses the cloud. Somebody can load it in a browser and add it here. For jams of each road there is no open data that we know of (looked for on 28 December 2026).

Not every road that a list names is here: our map has no Jalan Tarawih (jams) and no Jalan Serdang Jaya (accidents).

## Change it

1. A new list: a line in `LISTS`, with its link. A new road: a line in `ROADS`. Both in [lists.js](../src/roads/lists.js).
2. For a new road write its name in the map into `MAP` in [build-roads.mjs](../scripts/build-roads.mjs), then `npm run data:roads`. It takes a few seconds and writes both files, `roads.txt` for the map and `jams.txt` for the city.
   Do the same after `npm run data:build`, or a tile whose streets have changed has no cars.
3. `npm test -- tests/roads.test.js` says what is missing or lies beside the road, `npm test -- tests/jamflow.test.js` whether the streets still fit the map.
