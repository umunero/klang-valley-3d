# Hospitals, schools and places of worship that looked like rows of shops (29 December 2026)

When our city was compared with another 3D map of the Klang Valley, a fault of ours came up: near many stations the hospital, the schools and the temples were shop houses with made-up signs, such as "Pasar Mini
Jimat" on SMK Vivekananda and a row of shops on a ward of Hospital Kuala Lumpur. The owner said: **"Fix the wrong shops"**.

## Why it was so

1. **The map does not say what most buildings are.** For these, OpenStreetMap only knows "a building". Then the map tool guesses from the size and from the houses around (`kindOfUnknown()` in
   [buildings.mjs](../../scripts/lib/buildings.mjs)), and in a town that mostly gives "shops". It never looked at the ground on which the building stands, nor at the names in it.
2. **Large public buildings in the centre looked like shopping centres** (`lookOf()` in [buildings.js](../../src/world/buildings.js)). That is right for some halls, but not for Hospital Kuala Lumpur,
   Hospital Tunku Azizah, Prince Court and Gleneagles.

## What is done now

[shared/grounds.js](../../shared/grounds.js) puts it right when a piece of the map is unpacked. The map files stay as they are, so nobody has to load anything anew. Two things tell what a building is:

- **The ground.** The map knows the grounds of schools, hospitals, places of worship, army camps and stadiums. What stood there as a row of shops is a public building now. On the ground of a mosque, temple or
  church one building becomes the place of worship: the one with the name in it, or else the largest.
- **The name in it.** Many places have no ground in the map. There the building has to stand alone, nothing may be sold in it, and it is low, or its name leaves no doubt ("Masjid", "Kuil", "Hospital"). The names
  of police and fire stations, public halls, libraries, courts, post offices and substations count, too.

What stands in `SITES` of `shared/stations.js` still has the last word.

| 3,940 of 798,047 buildings are no shops any more | public building | place of worship |
| --- | --- | --- |
| by the ground on which they stand | 3,543 | 77 |
| by the name in them | 242 | 78 |

618 of them stand within 600 m of a station. The work is done in the background and takes about 5 thousandths of a second for the fullest tiles (measured in the cloud), for most others next to nothing.

**Also mended:** some 20 m away from a wall the air-con units fade out, but their shadows stayed ([facade.js](../../src/world/facade.js)). On shop houses a grey square hid that, on public buildings the shadow stood
alone.

## What stays a shop on purpose

- **A house in a row**, up to 360 square metres, that touches another one. Many clinics, prayer rooms and private schools really are in shop houses. OpenStreetMap calls 86 of the 90 that were left out for this
  reason shops. One of them is **Hospital Tawakal** near Hospital Kuala Lumpur station: a first list of the wrong shops had it, but the map calls it a commercial building, and it stands in a row.
- **A building in which something is sold:** Brickfields Asia College has restaurants, Dewan Sri Iskandar a supermarket. A canteen does not count at the police.
- **Tuition centres** such as KUMON. The map calls them schools, but they are businesses.
- **What stands alone, but has three floors and more** and no name that leaves no doubt. Of these 41 of 64 are shops in OpenStreetMap, too.

## Not known

23 places still look like shops, stand alone, and OpenStreetMap does not say what kind of building they are. No photo of them was looked at. Among them: Malaysian Institute of Art (Dang Wangi), ITTAR (Taman
Jaya), YPC International College (Pandan Jaya), Harvest International School (Bandar Baru Klang), Ti-Ratana Bangsar, Full Gospel Assembly (Kuchai), Queen's College (Medan Tuanku) and Raffles College (Damai:
its name lies on the other side of the border between two tiles). Two ways to put one right: say it in OpenStreetMap, with `building=school` and so on, for the next map, or give it a `style` in `SITES`.

- **Only the wrong shops are mended.** On the same grounds stand 3,282 buildings that look like houses and 730 that look like flats. Of 2,994 and 321 of them OpenStreetMap says nothing, so these are guesses, too.
  Some are right, such as homes of teachers and dormitories.
- **The look is a general one:** plain walls with windows, arches at a place of worship. No name on the wall, no red "Emergency", no dome and no minaret. That belongs to
  [job 15](../NEXT.md#15-buildings-and-an-avatar-that-look-real).
- **When the map is built anew one day,** the rule could move into the tool. There no border cuts a ground in two, and the tags of OpenStreetMap are still at hand.

## How it was checked

- On the whole map, against what OpenStreetMap says about each building (read from Overture Maps, release 2026-12-16.0; only to compare, nothing of it is in the game). Of the 3,940 it calls 162 a shop or
  a commercial building. Most of these are canteens and dining halls, or halls of a polytechnic on its own ground.
- Every name of the buildings that changed without a ground was read. That is how "SK Home & Flooring" was found: a shop, and not a "Sekolah Kebangsaan". So short forms do not count.
- Pictures of 17 places before and after by day, of six of them also by night and as weak devices see them:
  `node scripts/look-town.mjs scripts/views/wrongshops-town.json --out=check-results/wrongshops.jpg`. And from trains and platforms at Sentul, Tun Sambanthan and Plaza Rakyat.
- `tests/grounds.test.js`: each part of the rule, 17 real places, and that around the stations no large building on a public ground is a row of shops.
- **Not checked:** a real phone, and how the real buildings look.
