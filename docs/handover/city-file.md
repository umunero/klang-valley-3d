# The file of the city (issue 30, 27 December 2026)

Every place in `src/stations/` is now a file of its own, and three.js is one too.

| Built, plain / packed | `main` | now |
| --- | --- | --- |
| File of the city | 1,857 / 631 kB | 591 / 222 kB |
| three.js, loaded beside it | (inside it) | 555 / 134 kB |
| All scripts at the start at KLCC, without helpers | 2,210 / 773 kB | 2,033 / 714 kB |

So most of the drop of the city file is three.js, which moved. The start loads about 180 kB less (59 kB packed). Without the split of
three.js (commit of its own) the city file is 1,206 kB.

These numbers are from this issue alone. With all fifteen issues of that day joined, the file of the city has 613 kB.

**When a place is loaded** (`src/transit/late.js`): 400 m before its street is shown; after a jump, while it is dark (at most 6 s more); at the
start (at most 8 s); and when a trip is chosen. A file is only put in while nothing of its stations is built and its street is out of reach, so
nobody sees a change. With a network that is cut or slow the usual look stays until one has left.

**Checked in the cloud** (processor draws): cut, slow (25 s for every place) and normal network in hidden Chrome against the built game; a walk
through the city; pictures of `main` and this side by side. Start at KLCC, level medium, 7 times each in turns: 15.6 s `main`, 15.4 s now.

**Not checked:** a phone, a real slow network, Safari and Firefox. The Surface: see the end of this page.

# The start in another order (issue 30, 28 December 2026)

The file of the city was not what takes long. On a first visit it is the programs for the graphics chip: about 45 of them, two at a time. After that
come the streets, which the helpers build. So the start goes another way now:

| What | Where |
| --- | --- |
| The files of the city set out side by side with its code. The code goes first | `src/cityfiles.js` |
| What needs no file is made at once: the sky, the world without its ground, the player, all surfaces, the helpers. So their programs begin early | `prepare()` in `src/city.js`, `trackSurfaces()`, `stationSurfaces()`, `trainSurfaces()`, `landmarkTools()` |
| Nothing waits for the leaves, the far land and the far towers. They are put in when they are there | `greenery.paint()`, `world.paintLand()`, `world.addDistance()` |
| The streets begin as soon as the famous buildings are known, beside all the rest. Until the first picture nobody builds what is further away | `start()` in `src/city.js` |
| Programs that the first picture does not need come after it: tunnels, rooms and platform doors, trains, the arrows of the guide, the steps of the picture for another quality. Until then nothing is drawn with them | `programs.later()`, `programs.finish()` |
| After the start there are some pictures between one program and the next. The fronts of the houses come first. Who jumps to another place gets the missing ones faster, while it is dark | `programs.calm`, `programs.hurry()` |
| Since 30 December 2026: the famous buildings that one sees and the cars of the jam come right after these programs, not one by one while somebody walks | `landmarks.come()`, `jammed()` in `src/city.js` |
| The first use of a program holds the picture up. While somebody walks around, it waits for a moment in which nobody sees that, at most 3 s. One waits behind the other, and the next programs are made meanwhile | `quiet()` in `src/world/programs.js`, `programs.unseen` |
| The line on the start screen counts streets and programs together | `share` in `openCity()` |
| **Check this device** tells when each step of the start was done: "Steps of the start" | `game.steps` |

**For everybody who makes a new surface:** if nobody can see it from the park at KLCC, give it to `programs.later()` in `prepare()`. Every program less is a
third of a second less on a slow computer. Who comes back after the page had to start again may stand in a station: then nothing waits.
And give `richMaterial()` the list `surfaces`: its program then holds only what its things have, see [At a new place](../devices.md#at-a-new-place).

What it brings, measured in the cloud, "medium" at KLCC, old and new in turns:

| | Before | Now |
| --- | --- | --- |
| First visit, hidden Chrome. It makes no programs in the background, like Firefox | 17.7 and 19.1 s | 14.1 and 14.5 s |
| First visit, Chrome in a window, programs in the background, but its driver makes only one at a time | 14.3 to 16.8 s | 13.2 to 14.4 s |
| The streets stand, in the same window | after 12 s | after 5 to 6 s |
| Second visit, the programs are kept | 4.5 to 4.8 s | 3.9 to 4.5 s |
| Start, and at once a jump to Masjid Jamek, together | 29.6 to 34.2 s | 28.8 to 32.2 s |
| Five jumps to other stations, "lowest", a processor four times slower | 24.6 and 24.8 s | 19.6 and 19.7 s |

The last line comes from something found on the way: while the screen is dark for a jump, the city was still drawn at every picture. Now it is only two pictures a second
(`blind` in `src/city.js`), so there is more time for building.

177 pictures of ten stations, old and new, "medium" by day and at night and "lowest": 166 are the same dot by dot. Eight differ in faint dots of the haze at the horizon,
and in three the light of a few window panes differs, but there the old version also differs from itself.

**How to measure the start in the cloud.** Hidden Chrome is not like a real device there: it cannot make programs in the background, and it paints pictures in another
way. Closer is Chrome in a window on a virtual screen (`Xvfb`) with `--use-angle=gl`. Three things made earlier numbers wrong:

- The driver keeps finished programs in `~/.cache/mesa_shader_cache`, for all browsers. So a "first visit" was none. Give every run an empty folder with
  `MESA_SHADER_CACHE_DIR`.
- The moving picture on the start screen is drawn by the processor there. On a device the graphics chip does that. Let it move only ten times a second.
- The machine is sometimes a third slower for minutes. Measure both versions in turns, at least three times each.

**Tried, and left out, because it did not help:** keeping the painted pictures of the helpers for the next visit; trying each program with a real shape, so that the
driver need not make a second version of it (a third less work for the driver of the cloud, but nothing in hidden Chrome).

**On a real device:** the Surface was ready after 5.2 s on 28 December 2026 (the published page, one run). On 25 December it took 9.1 s, and the aim was 8.5 s.

**Not checked:** a phone, a slow network, Safari and Firefox.
