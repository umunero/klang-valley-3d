# How the cars shine: notes, 28 December 2026

A wish of the owner: the cars should look realistic, "like the metallic". Before, all paint, chrome and glass looked like the same dull plastic, and silver looked white. The shapes of
the bodies did not change. Later on the same day the lamp covers, the glass and the tyres followed.

## What is new

- **Metallic paint:** bright where one looks straight at it, darker towards the edges, with fine flakes that one sees from about 3 metres on.
- **Clear coat:** on all paint. It mirrors the sky, a row of houses along the horizon and the road, most of all at flat angles. The sun is a small bright spot in it.
- **Chrome and rims:** they mirror too.
- **Head lamps:** a clear cover, and 5 cm behind it a bowl of chrome with fine folds and the bulb. It is only worked out for each dot (`lens` in `carLight`), there is no shape behind the cover.
- **Red and amber lamps:** rows of small prisms, which melt together further away.
- **Windows:** a little green and darker, and they mirror the same surroundings and the sun.
- **Tyres:** tread with grooves and cuts, a wall with rings and the words TUBELESS RADIAL. No brand.
- **Rounder:** the wheels of the four real cars have 32 corners instead of 16, their mirrors 16 instead of 8. That is 1,300 to 1,650 triangles more near by, about 6,500 for a car, none further away. A real car
  may have up to 10,000 near by now (`MOST_NEAR` in `tests/carlook.js`).

## Weak devices

- One material for all solid parts of all vehicles and one for all windows, as before. No pictures (textures) were added.
- The levels `lowest` and `low` use `PLAIN_LIGHT`: metallic paint, clear coat and chrome from one look at the sky, without houses, flakes and depth in the lamps.

It is for all vehicles, also the old ones, the bus and the motorbikes. The cars are still switched off (`cars` is 0 in `src/core/settings.js`).

## Where it is

- `src/life/carshine.js`: `CAR_SKY` is what a car mirrors, `carLight` how paint, chrome and lamps throw it back. The surroundings are worked out from the direction alone. They are not the
  real houses of the street.
- `carPaint` in `src/life/carshapes.js` only says what a surface is: `coat`, `flake`, `mirror` and `lens`.
- `SOLID` in the same file lists the plain colours. **Every other colour is metallic.** A new car needs nothing else: use `PAINT`, `CHROME`, `RIM`, `HEAD` and `TAIL` as the others do, and put its
  plain colours into `SOLID`.
- `fleet.js` adds 2 to the red of a metallic colour, so that no more numbers per car are needed.

## Not known

- **Which real colours were metallic is a guess.** White, one red of the Kancil and the colours of taxis and lorries are plain, the rest is metallic. No list of the makers was found.
- **How much slower it is** was only measured without a graphics chip, with three cars right in front of the camera (640 × 360): on `lowest` 23 ms instead of 21 for a picture, on
  `medium` 72 instead of 63. Measure it on a real weak phone before the cars are switched on.
- `/dev/studio.html` shows all paint as metallic. `/dev/fleet.html` shows it right.
