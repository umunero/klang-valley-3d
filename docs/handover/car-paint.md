# How the cars shine: notes, 28 December 2026

A wish of the owner: the cars should look realistic, "like the metallic". Before, all paint, chrome and glass looked like the same dull plastic, and silver looked white. The shapes of
the cars did not change, and there is not one triangle more.

## What is new

- **Metallic paint:** bright where one looks straight at it, darker towards the edges, with fine flakes that one sees from about 3 metres on.
- **Clear coat:** on all paint. It mirrors the sky, a row of houses along the horizon and the road, most of all at flat angles. The sun is a small bright spot in it.
- **Chrome, rims and lamps:** they mirror too. The reflectors of the lamps have fine upright folds, which melt together further away.
- **Windows:** they mirror the same surroundings as the paint.

It is for all vehicles, also the old ones, the bus and the motorbikes. The cars are still switched off (`cars` is 0 in `src/core/settings.js`).

## Where it is

- `src/life/carshine.js`: `CAR_SKY` is what a car mirrors, `carLight` how paint, chrome and lamps throw it back. The surroundings are worked out from the direction alone. They are not the
  real houses of the street.
- `carPaint` in `src/life/carshapes.js` only says what a surface is: `coat`, `flake`, `mirror` and `ribs`.
- `SOLID` in the same file lists the plain colours. **Every other colour is metallic.** A new car needs nothing else: use `PAINT`, `CHROME`, `RIM`, `HEAD` and `TAIL` as the others do, and put its
  plain colours into `SOLID`.
- `fleet.js` adds 2 to the red of a metallic colour, so that no more numbers per car are needed.

## Not known

- **Which real colours were metallic is a guess.** White, one red of the Kancil and the colours of taxis and lorries are plain, the rest is metallic. No list of the makers was found.
- **How much slower it is** was not measured: that needs a real graphics chip. Do that before the cars are switched on.
- `/dev/studio.html` shows all paint as metallic. `/dev/fleet.html` shows it right.
