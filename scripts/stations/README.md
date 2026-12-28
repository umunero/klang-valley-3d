# Checks for all stations

```
npm run check:stations                     all checks at all 175 stations
npm run check:stations -- KG18A            only this station (or several)
npm run check:stations -- stairs walking   only these checks, also together with stations
```

They look for faults that a few pictures do not show. Every station is built as the game builds it, with the look of its line, in a world without a map (only the
ground and, for `houses`, the buildings). Several stations are looked at at the same time, one process for each processor, at most eight. Nothing is written.

Only what is **new** is printed. The command ends with 1 if there is something new, with 2 if a check could not run.

A place stands as `[u, y, v]`: metres along the station, up from the rails (of the lower ones, where there are two levels), and across.

| Check | What it finds |
| --- | --- |
| `flicker` | two faces in one plane with different colours: they flicker when somebody walks. The same code as `tests/flicker.test.js` (`faces.js`), here from 0.3 m² on, in the test from 1 m² |
| `simple` | the same in the simple city of weak devices, which the test does not build |
| `loose` | parts that touch nothing |
| `trains` | parts of a station that a passing train goes through |
| `signs` | signs, boards and adverts that are at least half hidden by something right in front of them |
| `walking` | things that are drawn but that people walk through |
| `houses` | parts of stations inside a building of the map |
| `stairs` | something across the head of the stairs to the street |

Options: `--list` puts every new finding on its own line, to compare two states of the game. `--all` prints also what is known. `--jobs=2` takes fewer
processes. `--game=<folder>` looks at another copy of the game, with the checks of this one.

Do not run it while somebody measures the speed.

## What is known

`known.json` lists what does not count. Each entry says why. How an entry picks its findings stands at the top of `known.js`.

- Put something in only if you have looked at it and it is harmless. A real fault stays out until it is put right, even if the command then ends with 1.
- Give the place (`at`), the station or the size (`most`), so that the entry does not hide more than what was looked at.
- A run over all stations names entries that match nothing any more: take them out.

## Pictures

To look at a finding, `npm run look` takes pictures inside a station, see the top of [look.mjs](../look.mjs).

A program of your own that takes pictures has to call `game.tracks.update(x, z)` before it draws, as well as the updates of the world, the stations and the
landmarks. Without it the rails are missing in the pictures.
