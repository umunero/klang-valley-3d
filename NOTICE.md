# Licence and notices

This project is free software under the [MIT licence](LICENSE). Everybody may use, copy, change, fork, share and sell it. The licence covers what the
authors of this project made themselves. Some parts come from others and keep the licence of their owners:

| Part | Licence | Owner |
| --- | --- | --- |
| Everything that is not named below: the code, the models, the sounds, the icons, the pictures of Klang Valley 3D, the documents | [MIT](LICENSE) | © 2026 KT Yap (umunero) and contributors |
| The map: all files in `public/data/`, `public/roads.txt` and `public/jams.txt` | [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/) | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), extract by [Geofabrik](https://download.geofabrik.de) |
| Places, names and outlines from OpenStreetMap in the source files, for example in `src/stations/data/` and `shared/` | ODbL 1.0 | © OpenStreetMap contributors |
| How high most buildings are, in `public/data/`. Measured from satellite pictures of the year 2023 | ODbL 1.0 (the owner offers CC BY 4.0, too) | Google Research, [Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal), made with pictures of Copernicus Sentinel-2. Which buildings have a recorded height: [Overture Maps Foundation](https://overturemaps.org), OpenStreetMap contributors. The published heights of some towers are single facts from public pages, each named in `scripts/heights/towers.json` |
| The height of the land, in `public/data/` | public domain, the owners ask to be named | [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/). GMTED2010 and SRTM: courtesy of the U.S. Geological Survey. ETOPO1: U.S. National Oceanic and Atmospheric Administration |
| The time between trains of three lines in `src/transit/network.js`, and the comparison in `docs/travel-times.md`: read from the timetable file on Malaysia's open data site | the terms of that site | Prasarana, [data.gov.my](https://developer.data.gov.my/realtime-api/gtfs-static) |
| How the road traffic changes over a working day, 19 numbers in `src/roads/day.js`: worked out from the timetable of the Rapid KL buses on the same site. Which bus stands where at Pasar Seni and what is on its display, in `src/stations/pasarseni/hub.js`: read from it | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Prasarana, [data.gov.my](https://developer.data.gov.my/realtime-api/gtfs-static) |
| Facts about jams and accidents in `src/roads/`: which roads are named, the minutes of jam on four roads, how much longer a drive takes in the rush hours. No texts, no pictures, no files | facts, each with its source | the police, city halls and others, the links stand in `src/roads/lists.js`; University UPM; [TomTom Traffic Index](https://www.tomtom.com/traffic-index/city/kuala-lumpur/) |
| The outlines of the Perodua Bezza, Axia, Viva, Kenari and Rusa and the Proton Savvy, Gen-2, Waja, Inspira, Satria Neo and Arena in `src/life/carshapes.js`: measured on drawings, which are not in this repository | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Getoutlines: [Bezza](https://getoutlines.com/blueprints/27865), [Axia](https://getoutlines.com/blueprints/27864), [Viva](https://getoutlines.com/blueprints/12024), [Kenari](https://getoutlines.com/blueprints/4058), [Rusa](https://getoutlines.com/blueprints/4060), [Savvy](https://getoutlines.com/blueprints/12029), Gen-2 ([1](https://getoutlines.com/blueprints/12026), [2](https://getoutlines.com/blueprints/28480)), [Waja](https://getoutlines.com/blueprints/12027), [Inspira](https://getoutlines.com/blueprints/17549), [Satria Neo](https://getoutlines.com/blueprints/12028), [Arena](https://getoutlines.com/blueprints/1933). Changed: made into 3D shapes, simplified, without logos |
| Where the kerbs, the stripes and the lights of the crossing in front of McDonald's at Bukit Bintang are, in `shared/crossing.js` and `src/stations/bukitbintang/`: measured in three photos, which are not in this repository | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), free for everybody | Wikimedia Commons: [one](https://commons.wikimedia.org/wiki/File:Bukit_Bintang_crossing_20260825.JPG) by Ahmad Ali Karim, [two](https://commons.wikimedia.org/wiki/File:View_from_Lot_10_-_Forest_in_the_City_to_Bukti_Bintang_junction_1.jpg) and [three](https://commons.wikimedia.org/wiki/File:Bukit_Bintang_junction_in_2024_2.jpg) by Renek78 |
| How a small picture is enlarged, in `src/world/picture.js`: written again after FidelityFX Super Resolution 1 | MIT | © 2021 Advanced Micro Devices, Inc. |
| three.js, earcut and the font Signika. They are not in this repository: `npm install` fetches them, and they are in the finished site | MIT, ISC, SIL Open Font License 1.1 | their authors |

The full texts for the finished site are in [public/licences.txt](public/licences.txt). Everybody can read them in Klang Valley 3D, too: Help, "All licences".

## What you have to keep

- **Code:** the file `LICENSE` stays with every copy and every fork, with the names in it.
- **Map:** wherever the map or the city is shown, "© OpenStreetMap contributors" has to stand where people can see it. Who changes the map files and passes
  them on does it under the ODbL again.
- **Finished site:** `licences.txt` belongs to it. `npm run build` puts it there.

## Names, signs, buildings and works of art

Rapid KL, Prasarana, MRT Corp, Express Rail Link and all other names, logos, signs, buildings and works of art that Klang Valley 3D shows belong to their owners. They
are in it only because the real city looks like this. The MIT licence gives no right to use them. Klang Valley 3D is not made by these companies and not
connected with them.

The documents name photos, films and maps that were looked at. None of these pictures is in this repository.

## Changes from others

Who sends a change to this project gives it under the same MIT licence. Send only what you made yourself, or what its licence allows, and write where it comes
from. No photos, films, models, sounds or textures of others.

## No warranty

The project is given as it is. Fares, times and ways can be wrong or change: check [myrapid.com.my](https://myrapid.com.my) before you travel.
