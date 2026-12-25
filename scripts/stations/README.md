# Checks for all stations

```
node scripts/stations/all.mjs
```

looks over all 175 stations, with the looks of their lines, for faults that a few pictures do not show. It takes about 70 seconds and uses three processes, so do not
run it while somebody measures the speed. `node scripts/stations/all.mjs flicker stairs` runs only these two, `LINES=40` prints longer lists. Nothing is written
to the disk. A place stands as `[u, y, v]`: metres along the station, above the rails, and across.

| Check | What it finds | Harmless, looked at on 25 December 2026 |
| --- | --- | --- |
| `flicker` | two faces in one plane with different colours or patterns: they flicker when somebody walks | spots below 0.3 m² are left out |
| `simple` | the same in the simple city of weak devices | |
| `loose` | parts that touch nothing | |
| `trains` | parts of a station that a passing train goes through | Persiaran KLCC and Tun Razak Exchange: the track of the other level |
| `signs` | signs, boards and adverts with something right in front of them | signs of 1.6 × 0.64 m and of 2.9 × 0.5 m |
| `walking` | things that people walk through | thin posts at the corners, posts of the usual roof (known, see `docs/handover/joining.md`) |
| `houses` | parts of stations inside a building of the map | |
| `stairs` | something across the head of the stairs to the street | |

Each check also works alone and prints a line of JSON for each station, for example `node scripts/stations/flicker.mjs . 0 1 KJ14`: the folder of the game, which part of
how many, then the stations. All begin with `start.mjs`, which builds the stations as the game does, in a world without a map.

`look.mjs` takes pictures in a hidden Chrome and puts them on one sheet for each set in `views.json` (made for a Mac: the path of Chrome stands at the top):

```
npm run build
mkdir -p /tmp/pictures
node scripts/stations/look.mjs "$PWD" /tmp/pictures 4191 high final-day final-night
```

These files were written in one day beside the work on the stations. They work, but nobody has tidied them: that comes before they go into `main`.
