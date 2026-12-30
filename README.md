# Klang Valley 3D

An introduction to the Klang Valley for travellers, by public transport: learn a trip with Rapid KL, then walk and ride it in 3D.

### [Open Klang Valley 3D](https://umunero.github.io/klang-valley-3d/)

Free, in the browser, on phones, tablets and computers. Nothing to install, no account. After the first visit the lesson and the map
also work without internet; the 3D city needs it.

![A traveller at the lake in front of the Petronas Towers](docs/pictures/city.jpg)

This is not an app of Rapid KL, Prasarana, MRT Corp or Express Rail Link. Fares and times can change, so check
[myrapid.com.my](https://myrapid.com.my) before you travel.

## What you can do

**Learn a trip by train.** Choose **From** and **To**. The lesson shows every step with the real fare: buy a
token at the machine, go through the gate, find the platform, change trains, go out. You can try each step
yourself, and then practise the same trip in the 3D city with a guide that leads you along the streets.

![The lesson on a phone](docs/pictures/lesson.jpg)

**Ride the trains.** LRT (Kelana Jaya, Ampang, Sri Petaling, Shah Alam), MRT (Kajang, Putrajaya), KL Monorail
and KLIA Transit: 8 lines, 175 stations. The [travel times are compared with the official timetable](docs/travel-times.md):
most lines are close, the Ampang Line and the Kelana Jaya Line are still off. Each line has its own trains
and its own look of stations. KTM is not included.

![In the train](docs/pictures/ride.jpg)

**Walk around freely.** The whole Klang Valley is there in real size, with day and night: 798,000 buildings and 42,000 km of roads and
paths from OpenStreetMap. Go into a station and take the next train. There are no other people, and cars only on the roads that are
known for jams, so that it runs well on weak devices too.

**See where the roads are jammed.** The map has a tab "Traffic". It lets a working day pass on 22 roads that are known for jams: a simulation, not live. It also shows roads that the
police and others name for accidents. In the city cars stand and crawl on the same 22 roads at the same times, and the trains pass above them. What is real in it and what is a
guess: [docs/roads.md](docs/roads.md).

**See real places.** Some stations and the streets in front of them are built after photos, among them Bukit Bintang, KLCC, KL Sentral,
Pasar Seni, Masjid Jamek, Merdeka and Maluri. The others have the typical look of their line.

**Notices about real trains.** Maintenance and disruptions stand on the start page and at the trips they touch. Travellers can report a problem.
Who saves a trip, such as Putra Heights to KL Sentral, gets a pop-up at the next start when a notice touches it. Saved trips stay on the device.
Notifications can come while it is closed, too. For them our server gets the lines of the saved trips
and an address that wakes the device, but not the trips: [docs/notifications.md](docs/notifications.md).
Nothing is shown before the owner has approved it: [docs/notices.md](docs/notices.md).

## What is not finished

- At 5 of the 20 places where you change from one station to another, you walk the real way. At the other 15 the screen goes dark
  for a moment and you stand in the other station.
- At the MRT station Bukit Bintang you walk from the street straight down into the hall. At the other stations below the ground the
  screen goes dark for a moment on the stairs.
- It was smooth on one Android phone, one iPhone and one Mac, with older versions. A tablet and a weak phone were never tried.
- Shops are mostly typical ones, not the real shop of each address.
- The goal is that all buildings and the traveller look realistic. The heights are close to the real ones now, but most fronts still have a general look.

More about it: [what is done and what is not](docs/STATUS.md), [open jobs](docs/NEXT.md).

## Controls

| | Computer | Phone or tablet |
| --- | --- | --- |
| Walk, look | W A S D, mouse | left thumb, drag on the right |
| Run, jump | Shift, Space | Run, Jump |
| Get on or off a train, sit down | E | big button |
| Skip a wait or a ride | N | yellow button |
| Map and route planner | M | Map |
| Change the view | V | View |
| Back to the guide: trips, places, sound | G | Guide |
| Learn a trip, help | L, H | in the guide |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
git clone https://github.com/umunero/klang-valley-3d.git
cd klang-valley-3d
npm install
npm run dev
```

Then open the address it prints. `npm test` runs the tests, `npm run build` makes the finished site in `dist/`
(about 34 MB, any web space will do). `npm run look` takes pictures inside a station, for looking at a change: [look.mjs](scripts/look.mjs).

## Put it online

**GitHub Pages.** It is there since 27 December 2026: <https://umunero.github.io/klang-valley-3d/>. Every push to `main` publishes it anew
([pages.yml](.github/workflows/pages.yml)). For a copy of your own: change the address in the tags at the top of
[index.html](index.html), and in the settings of the repository open Pages and choose **GitHub Actions** as the source.
Before that nothing is published. Free accounts have no Pages for private repositories.

**Vercel.** Import the repository on [vercel.com](https://vercel.com/new). Everything is set in
[vercel.json](vercel.json). The free plan is for personal, non-commercial use.

**claude.ai.** `npm run build:claude` makes the folder `dist-claude/`, which Claude can publish as an artifact.

## Which devices

Klang Valley 3D measures how fast the device is and chooses one of four quality levels. On the way it adjusts the
sharpness, how far you see details and the number of pictures a second, so that it stays smooth. You can also
choose the quality in the settings.

| Device | What you get |
| --- | --- |
| Browser from 2020 or newer with WebGL 2 (iPhone and iPad: iOS 15 or newer) | everything |
| Older browser (iPhone: from iOS 12.2), or a device that is too slow for the city | the lesson and the map |

**Is it smooth on my device?** Press "Check this device" on the first screen. It goes through the city by itself
for about a minute, counts the pictures and shows the result, which you can copy. Nothing is sent anywhere.

At the end of the address, `?2d` opens the light version at once, `?3d` tries the city in any case, and `?check`
starts the check. `npm run check:devices` does it for eight imitated devices in a hidden Chrome. All results so far:
[docs/devices.md](docs/devices.md). A tablet and a weak phone are still missing there.

## How it is made

[three.js](https://threejs.org) draws the city. Models, trains, stations and sounds are made in
code. Some shapes may come from Blender, see [models](models/README.md), but nobody needs Blender to use or to build Klang Valley 3D.

| Folder | What is in it |
| --- | --- |
| [src/world](src/world) | streets, houses, trees, light, the picture |
| [src/transit](src/transit) | trains, stations, timetable, route planner, guide, lesson, fares |
| [src/life](src/life) | the player, the cars in the jams; other people and other cars, which are switched off in [settings.js](src/core/settings.js) |
| [src/landmarks](src/landmarks) | famous buildings, with a [guide](src/landmarks/README.md) to add more |
| [src/stations](src/stations) | stations with a look of their own and the streets around them, with a [guide](src/stations/README.md) to add more |
| [src/roads](src/roads) | the tab "Traffic" of the map: roads with jams and accidents, and the simulated day; the lanes for the cars in the jams |
| [src/ui](src/ui) | screens |
| [src/workshop](src/workshop) | helpers in the background that make shapes and pictures while the city is loading |
| [src/core](src/core) | keys and fingers, sound, quality levels, what keeps the pictures even |
| [public/data](public/data) | the finished map files |
| [scripts](scripts) | make the map files from open data, check the speed, take pictures |
| [dev](dev) | test pages for single parts, such as cars and sounds |

To renew the map: `npm run data:fetch` downloads about 660 MB, `npm run data:build` takes about 7 minutes and
needs 6 GB of memory. Then `npm run data:roads` takes the roads of the tab "Traffic" out of it. How the buildings get their
heights: [docs/handover/heights.md](docs/handover/heights.md).

More to read: [how travelling works, with sources](docs/how-to-travel.md),
[travel times compared with real ones](docs/travel-times.md),
[how smooth it is on which device](docs/devices.md),
[roads with jams and accidents](docs/roads.md),
[Google's 3D city as a reference](docs/google-3d.md).

## Licence

Free for everybody: use it, change it, fork it. The code is under the [MIT licence](LICENSE), the map files in `public/data` under the licence of
OpenStreetMap (ODbL). What belongs to whom, and what has to stay with a copy: [NOTICE.md](NOTICE.md).

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, through
  [Geofabrik](https://download.geofabrik.de). The files in `public/data` are made from it and are under the same licence.
- Height of the land: [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) (SRTM and others).
- Height of the buildings, where OpenStreetMap does not have it: [Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal)
  by Google Research, ODbL, made with Copernicus Sentinel data.
- Fares: tables published by [Rapid KL](https://myrapid.com.my/integrated-fare-table) and
  [Express Rail Link](https://www.kliaekspres.com/products-fares/klia-transit).
- Roads with jams and accidents: the timetable of the Rapid KL buses on [data.gov.my](https://developer.data.gov.my/realtime-api/gtfs-static) (CC BY 4.0), the
  [TomTom Traffic Index](https://www.tomtom.com/traffic-index/city/kuala-lumpur/), and [the lists that name them](docs/roads.md).
- three.js (MIT), earcut (ISC), Signika font (OFL), and the way small pictures are enlarged: AMD FidelityFX Super
  Resolution 1 (MIT). All texts: [licences.txt](public/licences.txt).
