# Tunnels and open tracks (29 and 30 December 2026)

**29 December.** From the front window of a train the floor of another tunnel hung in the air ([issue 64](https://github.com/umunero/klang-valley-3d/issues/64)). [Pull request 82](https://github.com/umunero/klang-valley-3d/pull/82) laid the
tracks apart. When it was joined with the newest `main` ("Join 82", [pull request 138](https://github.com/umunero/klang-valley-3d/pull/138)), the ends of the tunnels were looked at as well: there one saw the sky through the ground.

**30 December, "Fix the tunnels"** ([pull request 157](https://github.com/umunero/klang-valley-3d/pull/157), in `main` and online since 16:29). Six old faults were still open. They are mended, and so is what was found beside them: streets with the walls of a cutting across them, trains that drove through low walls at the ends of the lines, columns on the rails, slits between two tracks.

**30 December, "Fix the six places"** ([pull request 158](https://github.com/umunero/klang-valley-3d/pull/158), in `main` and online since 17:55). At six places a raised road, a stair or a path still lay in the way of a train. Now the way is free on all lines, see [below](#roads-and-stairs-in-the-way-of-a-train).

## What it brought

| | Before | Now |
| --- | ---: | ---: |
| Stretches where one tunnel stands in another one, all lines | 51 | **0** |
| Mouths of tunnels with a wall that one can see, of 26 | 0 | **26** |
| Room between a train and the wall to the next tunnel, at its narrowest | not counted | 15 cm |
| Ends of the halls below ground with black gaps beside the round tube, of 88 | 88 | **0** |
| Streets and paths that hung over a cutting like a sheet of paper, with its walls across them: Hang Tuah, Sri Rampai (two), Stadium Shah Alam, KL Sentral, Putrajaya Sentral | 6 | **0** |
| Places where a train drove through a wall or another piece of the tracks | 38 | **0** |
| Columns of other bridges that stood on the rails | 91 | **0** |
| Beams of other bridges so low that a train went through them | 12 | **0** |
| Raised roads, stairs and paths in the way of a train | 16 | **0** |
| Street lamps in the way of a train | 67 | **0** |
| Trees that grew on the tracks | 172 | **0** |
| Slits between two tracks, wider than 3 cm: one saw the sky or the street through them | 48 km | **0** |
| Small holes where the wall of a cutting becomes the low wall of an open track: one saw a white spot below the ground | 266 | **0** |

The stations and their platforms are where they were. **How deep the tunnels really lie is not known**, see [Tun Razak Exchange](../places/trx.md#the-tunnels-around-the-station).

### The six faults of 30 December

| Where | What was wrong | Now |
| --- | --- | --- |
| **KL Sentral, KLIA Transit** | The train to KLIA T2 begins at the platform of the other track. Behind the station it goes over to its own, and there was no tunnel for that: it drove through the wall and through 40 m of black nothing. | A third track on which it goes over, in a wide, closed hall |
| **Pasar Seni, Kelana Jaya Line** | The paving and the stairs of a footpath lay across the open cutting, as high as the front window. | The tunnel goes on below them. The path leads up on its roof, and the footbridge and three stairs begin there |
| **All cuttings** | A blue strip on the walls, seen from above. The ground was not cut open there, its picture was only see-through. | The ground and the streets are really cut open over the rails |
| **Where tracks begin to go down** | About 8 m of grass lay on the tracks. | The opening begins where the rails come close to the ground |
| **Ampang Park, Kelana Jaya Line** | The sky was black for the last 40 m of the open cutting. The light went by the tunnel of the map, and that is longer than the one that is drawn. | The light and the sounds go by the tunnel that is drawn |
| **All 22 stations below ground** | The round tube stood a little way in the square hall, with black gaps beside it. | The hall ends with a wall that has a round opening |

### Roads and stairs in the way of a train

| Where | What was wrong | Now |
| --- | --- | --- |
| **Titiwangsa, KL Monorail** | One half of the flyover of Jalan Tun Razak lay as high as the beams, and the trains drove through it. | It comes down before the beams, as the other half beside it does. One column of the monorail has two legs there, another one stands between the two halves |
| **Near Taman Mutiara, Kajang Line** | The whole roundabout "Bulatan Billion" hung in the air, up to 12 m high, and one of its ramps went right through the train. | The roundabout lies on the ground, below Jalan Cheras and the Middle Ring Road 2. The ramp goes below the train and in a loop up to the ring road |
| **Near Taman Equine, Putrajaya Line** | The junction of Jalan Putra Permai and Persiaran Lestari Perdana stood on ramps, and its paths and stairs came down on the rails. | The junction lies on the ground, and the trains go below it in a tunnel of 127 m |
| **Beside it, a footbridge** | Its stairs turned back over the rails. | The bridge goes 1.8 m further, and the stairs lead straight down between the tracks and Jalan PP 31 |
| **South of the station Taman Equine** | A service road lay 5 cm too low over the rails. | It is up to 1.1 m higher |
| **Near Universiti, Kelana Jaya Line** | The road "To SPE Highway" stood out over the track beside it. | It lies up to 1.3 m further away |
| **Near Pudu, Ampang and Sri Petaling lines** | The foot of a stair beside Jalan Sarawak touched the trains. | It stands 1.2 m further away |
| **Near Raja Chulan, KL Monorail** | The long arm of a column went through the other track, which lies 1.2 m lower. | The column stands on the other side of the street, as its neighbours do |
| **Near Putrajaya Sentral, KLIA Transit** | Persiaran Tasik was too low for the wire over the rails. The rails followed every bump of the ground, 5 % steep. | The rails come down evenly with 3.4 %, and lie up to 2 m lower there |

The last two beams that hung too low over the KLIA Transit, at `-1593, 20031` and `-608, 38966`, are out of the way, too: the two roads on them are 70 to 80 cm higher there.

## How it works

- **What lies over the rails** is said in one place, [src/transit/cover.js](../../src/transit/cover.js): a tunnel, a street that crosses an open cutting, or a half-sunken station. What is drawn, the light and the sounds go by it. Rails that lie
  5.4 m deep are in a tunnel, and it goes on until they are 5.1 m deep. The track gets a point of its own exactly where something begins or ends.
- **Where the tracks lie:** the list `BENDS` in [scripts/lib/settle.mjs](../../scripts/lib/settle.mjs), and `npm run data:stations`. All about it stands on the page of
  [Tun Razak Exchange](../places/trx.md#the-tunnels-around-the-station). A bend that was laid before is not laid again: to change one, take `public/data/transit.bin` of the version before it, then run the command.
- **All that is seen of a track** is made in [src/transit/track.js](../../src/transit/track.js). It has three groups: `deep` is seen only by somebody below ground, `open` by everybody on the ground, and `dark` only by
  those who are not below ground. The first 50 m of a tunnel are in `open`, too, because one can look into them.
- **The mouth:** `portal()` builds a wall where the tube begins. It has an opening as wide as the tube, a top, a back and two ends, and it stands a little higher than the ground, so nobody walks over its edge onto the tracks.
- **The dark end:** `plug()` closes the 50 m for people outside. Without it there was daylight at the end of every tunnel. Who rides in the train does not see it.
- **The opening in the ground:** `openGround()` gives the edges to `world.rails`, and [src/world/make.js](../../src/world/make.js) cuts the ground and the streets there. The map files still bring openings of their own from an older time
  (`trenches()` in [scripts/lib/site.mjs](../../scripts/lib/site.mjs)): they are not used any more.
- **A street over a cutting** needs a roof there, or it ends at the walls. The list is `COVERS` in [shared/overtracks.js](../../shared/overtracks.js): Hang Tuah, Sri Rampai and Pasar Seni.
- **Where trains change the track,** and where two tracks run into each other: [src/transit/crossing.js](../../src/transit/crossing.js). A train leaves the last station from the platform where it came in, and goes over a bit further on. The map has
  no rails for that. They are worked out from the way of the train: at KL Sentral, KLIA T2, Kajang, Kwasa Damansara (two lines), Putrajaya Sentral, Johan Setia and Sentul Timur. The low walls beside the other tracks stop there.
- **Two tracks side by side:** the bed of each goes on a bit beyond the middle, or up to below the wall of the other one. If one is higher, a band closes the step.
- **Columns:** the map files have them where a bridge needs one, and look only at the roads below. `ASIDE` in [shared/links.js](../../shared/links.js) moves 104 of them off the rails, `BARE` takes two away. When the map is built anew, the lists do
  not fit any more, and the test says so.
- **Heights of roads:** the map says of a road only whether it is a bridge, and which of several bridges lies on top. [scripts/lib/roads.mjs](../../scripts/lib/roads.mjs) makes heights of that for the map files. Where it went wrong, the lists in
  [src/world/levels.js](../../src/world/levels.js) say it better, as soon as a tile is unpacked: `FLAT` puts a junction on the ground, `POINTS` gives a point of a way another height and moves it a bit, `WALKS` does the same only for ways on foot.
  The columns below go along. No way is added or taken away: the streets of the jams are known by their number.
- **Lamps and trees:** the tracks tell `keepClear()` in [src/world/world.js](../../src/world/world.js) where they lie and how high. `besideTracks()` in [src/world/plants.js](../../src/world/plants.js) leaves out the street lamps that would stand in a
  bridge of the tracks or in the way of a train, 177 of 123,000. The trees kept away before, but now and then one grew in the fine line between two pieces of a track. All other trees stand where they stood.
- **The round tube:** its shape stands in [src/transit/tube.js](../../src/transit/tube.js), for the tracks and for the halls. `wallRound()` there makes the wall round an opening.

## When you change something

- `tests/tunnels.test.js`: no tunnel stands in another one, trains can climb the new stretches, the platforms lie where they were, and no train touches the wall between two tunnels, also not in a bend.
- `tests/track.test.js`: at every mouth it looks from a train that comes, and from a bridge, at 600 spots of the wall, the floor and the tunnel. No look may end in the sky. In every cutting the floor has no gap, and the walls are closed.
- `tests/crossing.test.js`: every train stays on the rails, nothing of the tracks, no column, no beam, no lamp and no tree is in its way, two tracks have a floor without a slit, where the ground is open something of the tracks lies there, and at the end of a cutting nobody looks below the ground.
- `tests/levels.test.js`: no road, stair or path lies in the way of a train, on all lines, also not with the rails at its sides, and no street crosses the rails on the ground. Each entry of the lists still finds its way on the map, no column stands in one of these roads, and where one road
  lies over another there is room for a truck.
- `tests/overtracks.test.js`: a street crosses a cutting only on a roof, trains have room below it, and the light is right. It also walks over the roof at Pasar Seni, over the bridge and down all stairs.
- `tests/halls.test.js`: it looks at all 88 ends of the halls below ground, from the platform and from the train.
- A wall between two tunnels stands in the middle between the tracks, less 10 cm. The narrowest place is on the Kelana Jaya Line: 3.6 m from track to track, for cars that are 2.65 m wide.

## Not known, so it follows from the map

- **How the tracks really cross** behind the last stations, and how the hall behind KL Sentral looks. Behind Kwasa Damansara the two tracks of the Putrajaya Line cross each other. In the map data one climbed over the other, too low for a train. Now
  both are on one level, as at all other ends.
- **How high the bridges are.** Where one bridge goes over another line there was too little room for a train at three places: at Glenmarie, at Lembah Subang and south of KL Sentral. The upper one is up to 1 m higher now. On both sides of Alam Megah
  two tracks on one bridge had different heights, and south of Chan Sow Lin one of two tracks had a hump of 3 m. All of that is even now.
- **Where the columns stand.** They were a guess before, and they still are.
- **The tunnel mouth at Pasar Seni.** The map has a path right over the tracks, up to a place where the footbridge to Dayabumi and three stairs meet. It says nothing of heights. Here all of it is as low as the trains allow, 2.6 m over the ground.
  A photo of the place would help.
- **How high the roads at the six places are.** What is known:
  - "Bulatan Billion" has [three levels](https://www.penang-traveltips.com/malaysia/kuala-lumpur/middle-ring-road-2.htm). On the map only Jalan Cheras and the ring road are bridges there, so the roundabout is the lowest.
  - The junction near Taman Equine has no bridge on the map, and neither have the tracks. One of the two has to go below the other. The station planned right beside it, [Taman Universiti](https://en.wikipedia.org/wiki/Taman_Universiti_MRT_station),
    is described as half-sunken, so here it is the train that goes below. How deep, and how long the tunnel is, is a guess.
  - All other heights only follow from the ways beside them, and from the room that a train needs. A photo or a film from the front window of a train near Taman Equine would help most.

## How it was checked

- **Pictures** before and after: from the front window at the six places, at the crossings behind the last stations and at the bridges that got new heights; from above at eight mouths and at the streets over the cuttings; the ends of all halls
  below ground, some of them also before. From above anybody can take them again: `node scripts/look-town.mjs scripts/views/tunnels-town.json --out=check-results/tunnels.jpg --level=lowest`.
- **Programs** that look at the whole network: the way of every train, all columns, every slit between two tracks, every opening in the ground, streets over open cuttings. What they find is in the tests now.
- **Whole rides** with a moving train, a picture every four or five seconds: from KL Sentral to the first mouth of the tunnel (KLIA Transit, "medium"), from Pasar Seni into the tunnel (Kelana Jaya Line, "lowest"), and from Chan Sow Lin south
  (Sri Petaling Line, "lowest"). Nothing stands in the way, the light is right, and there is no error.
- **Joined with the newest `main`,** that is with [155](https://github.com/umunero/klang-valley-3d/pull/155) and [156](https://github.com/umunero/klang-valley-3d/pull/156): all 3,097 tests pass, `npm run check:stations`
  finds nothing new at 175 stations, `npm run data:stations` changes nothing, and the build is good.
- **What it costs:** the tracks of the whole network have 2.26 million triangles instead of 2.18, of which only the near ones are there. The ground of a full tile of the map takes 16 ms longer in the background helper, its streets 10 to 20 ms. At
  the start the tracks take 90 ms instead of 33, but in pieces of at most 22 ms, so that the page answers in between. The code is 13 kB bigger when packed. In the street before Lot 10 there are at most
  87,274 triangles on "lowest" (before 86,288, so 1 % more: the ground of the cuttings near by) and 325,518 on "medium" (before 325,524).
- **The six places,** in the cloud: pictures before and after, from the front window and from outside, and of both mouths of the new tunnel. Three rides with a moving train on "medium": out of Taman Equine through the new tunnel, with the
  monorail over Titiwangsa, and with the KLIA Transit from Putrajaya & Cyberjaya to the south. The avatar's own walk goes up the new stairs, over the bridge and back, and over the new crossing. Programs looked along all lines for roads, columns, beams,
  lamps, trees and houses in the way of a train; what they found is in the tests now. All 3,106 tests pass, `npm run check:stations` finds nothing new, and the street before Lot 10 has as many triangles as before.
- **The online page after the merge,** on "medium" and on "lowest": KL Sentral, Pasar Seni and Ampang Park from the front window, Pasar Seni and Hang Tuah from above. All as it should be, no error. After 158 the same with
  the new places: Titiwangsa, Taman Mutiara, Taman Equine, Putrajaya Sentral and Pudu from the front window, and on "medium" also Universiti, Taman Mutiara, Taman Equine, Titiwangsa and Raja Chulan from outside.

**Not checked:** a real phone, and how smooth it is on a graphics chip.

## Open

All of these are older than this work. They were found on the way, and none of them is a tunnel.

- **Masts through roads:** 28 masts of the KLIA Transit stand about 1 m out of the road above them, for example out of Lebuhraya Salak at `-184, 7037`, and the wire goes through the slabs of the bridges. The roads lie 5.7 m over the rails, the wire 5.35 m, and a
  mast is 6.9 m high.
- **Three roads close below the bridge of the tracks:** a truck would not fit. Jalan Ampang below the Kelana Jaya Line, `3085, -2849`, and two flyovers below the Putrajaya Line, `-355, 10099` and `-4439, -5473`.
- **Leaves:** the crowns of 23 big trees beside the tracks still touch a train, most of them by less than half a metre.
- **A footbridge at Bangsar,** `-3530, 3334`, goes through the bridge of the KLIA Transit. Perhaps the real track lies on the ground there.
- **Frames below two tracks of different heights** end up to 2.7 m below the higher one, or stand out of the lower one, at 18 places, for example near Subang Alam, `-15478, 17034`, and 16 Sierra, `-6320, 20700`.
- **Two tracks on one bridge that lie at different heights:** the step between them is closed, but it is still there, up to 1 m. Near Subang Alam, `-15456, 17120`, two walls stand back to back there.
- **Where the tunnel of the map is longer than the drawn one** the track comes up earlier, or it would be too steep, for example at the west end of the tunnel at Stadium Shah Alam.
- **The footpath beside Putrajaya Sentral,** `-4896, 26314`, ends at the walls of the cutting.
- **Footpaths across the rails:** at seven places a footpath or a farm track of the map crosses rails that lie on the ground, for example at `-156, 9076` and `3898, 2556`. Here it ends at the wall beside them and goes on behind it. What leads across there
  is not known.
