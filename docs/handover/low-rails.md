# Low rails: stairs and ramps beside a street have rails down to the ground (31 December 2026)

"Add low rails", the owner said, pull request [168](https://github.com/umunero/klang-valley-3d/pull/168), in `main` since that day. Beside a street, stairs, ramps and footbridges had no rail where they were lower than 1.6 m. That was an old rule, and it held on the whole map. One could walk off them at the side and drop on to the asphalt,
up to 1.6 m deep. Now the rail begins at the foot of the stairs and rises with them, on both sides, as it did away from streets already. It builds on [corners.md](corners.md), [road-rails.md](road-rails.md) and [stairs-at-roads.md](stairs-at-roads.md).

## What it brought

| Whole map | Before | Now |
| --- | ---: | ---: |
| Places where one walks off stairs, a ramp or a footbridge at the side and drops more than a step (55 cm) on to the ground | 587 | **16** |
| of them beside a street | 561 | 2 |
| of them more than 1 m deep | 491 | 4 |
| of them less than 3 km from the Petronas Towers | 57 | 6 |
| the deepest | 1.64 m | 1.13 m |
| Walks along all raised footpaths and stairs, both ways, that arrive: of 7,302 | 6,848 | 6,848 |

Beside streets 928 m of edge were open. Many of these places are the two sides of the same stairs. With those less than 8 m apart counted as one there are 352. 23 of these are less than 100 m from a station, 55 less than 200 m, 117 less than 500 m. The nearest ones:

| Station | Metres from it |
| --- | ---: |
| Taipan, Klang Jaya | 25 |
| Taman Midah | 36 and 68 |
| Kinrara BK5, Puchong Perdana, Serdang Raya Utara | 41 to 43 |
| Bandaraya, Kerjaya, Serdang Raya Selatan | 46 to 51 |
| Kelana Jaya, Bangsar, Kajang | 55 to 57 |
| UiTM Shah Alam, Chan Sow Lin, Sri Damansara Sentral, Pusat Bandar Damansara | 61 to 63 |
| Dang Wangi, Sri Damansara Timur, Abdullah Hukum, Cheras | 91 to 97 |

## How it works

All of it is in `src/world/roads.js`.

- **A street on the ground opens no rail any more,** see `gate()`. Before, `blocked()` was asked there, too.
- **The rail stays open where another way on foot leads over the edge,** up to 1.2 m high (`DOWN`): `walked()` with `own`. That way has to lie on the ground there, and must not run along the edge. So short stairs from the ground to the lowest place of a
  footbridge are not closed.
- **Another footpath that lies on the ground beside the stairs and climbs somewhere else** is no floor to step down to any more, if it is more than 50 cm lower: `floorAt()`.
- The foot is open as before. The rail begins with nothing there, and up to 15 cm one steps over it, see [ramps.md](ramps.md#how-it-works).

The price is nothing: in 144 tiles within 6 km there are 0.05 % fewer triangles, because the ends of the old rails are gone. To build a tile takes 0.4 % longer, in the background.

## When you change something

- **Count the drop from where the feet stood to where they land.** With the floor under one single point there seemed to be a hole of 1.24 m at -1846.6, 1192.1. It is a slit of 3 cm, and nobody falls there.
- `go()` in `tests/press.js` ends a walk at a fall of more than 1.35 m. Take `fall.deep` for those, or just the deepest ones are missing.
- **Looks from the street and from the stairs:** `node scripts/look-town.mjs scripts/views/low-rails-town.json`.

## What is left

- **16 places,** none deeper than 1.13 m. At all of them another way leads on over the edge or crosses there, so a rail would stand in its way: -1465.4, 637.8 (two); -1921.2, 335.2; -2024.1, 331.3; -1855, 1596.9; -1386.3, -1582.5; -3240.3, 2898.2 (two);
  290.1, 4983.7; 3910.1, 3755.8; -5486.4, 4793.6; -5488.5, 6713.2; -10273.4, -15949.1; -22470.7, -7331.7; -3287.6, 26428.5; -24535.4, 11641.1.
- **From stairs down on to other stairs or another footbridge** one still steps up to 1.08 m, at 34 places, before at 29. There one stays on a way.
- **Many of these stairs stand in the street.** The map draws them to the middle of it. 227 of the 360 feet that were looked at stand in the asphalt, 204 of them more than 1.5 m from its edge, 41 of them less than 300 m from a station. At 32 stairs they stand
  in a lane where the cars of the jam drive, and these drive through them. It was so before. It would be better if such stairs ended at the pavement. How the real ones stand there is not known.
- **Where a street runs back beside the stairs at a sharp angle** one does not get on to them from there any more, at 32 of 3,747 feet. The other ways on to them are open.
- **At Abdullah Hukum** a column of the footbridge stands in the foot of the stairs at -4219.8, 4378.3. One gets past it. It was so before.
- **How the real rails look is not known.** They are the same as on all raised footpaths of the map: concrete, 1.05 m high.

## Checked

- `tests/low-rails.test.js`: made-up stairs and ramps beside a street, in it and away from it at a slant, on weak devices, too; two ways side by side; short stairs to the lowest place of a footbridge; and all stairs and ramps in twelve tiles with
  stations, 4,680 places at their sides and 69 feet, up and down. With the code of before all four tests fail, and the last one names 243 places.
- `tests/corners.test.js` and `tests/road-rails.test.js` are stricter now. They had left out falls of up to 1.6 m because of the old rule. Now they count from 1.35 m on (`DEEP` in `tests/press.js`), and none is left there.
- `npm test`: 3,159 tests, all pass, begun at `main` with [167](https://github.com/umunero/klang-valley-3d/pull/167). `npm run build` works. `npm run check:stations`: 175 stations, nothing new.
- The whole map, before and after: both sides of all raised footpaths; walks along all of them; all 3,747 feet, up and down in several lanes; and 8,024 walks on the ground around the places that changed. 201 of these meet stairs now that stand in the street, before one walked
  over their low end. At 184 there is another way close by, 16 begin or end inside of the stairs, and one goes along a big road at -8009, 6077. Nobody gets shut in, and nobody falls.
- In the running city, with its columns, lamps, trees and stations: at all 363 feet of the ways that changed one gets up and down.
- All walls that one bumps into, on the whole map: only the edges of raised footpaths changed. No road for cars changed.
- 23 pictures before and after, from the street and from the stairs, at ten stations and six other places, by day. Eight of them also at 23:00 and with `--level=lowest`.
- **Not checked:** a real phone, and how smooth it is. There is no graphics chip in the cloud.
