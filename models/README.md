# Models made with Blender

For shapes that are clumsy in code: curved, folded, rounded. What has to fit the map stays in code: platforms, halls, streets, bridges,
straight walls. This is the only way from Blender into the game, so please do not add a second one (no `GLTFLoader`, no `.glb` files).

**You need** Blender 4.1 or newer, free from [blender.org](https://www.blender.org/download/). Ask the owner before you install it.
Only who changes a model needs it: what comes out lies in `src/models/` and belongs into git, so everybody else can play, build and test.

## Step by step

1. Write `models/name.py`, a script that makes the shape. [`shelter.py`](shelter.py) is the example, [`kit.py`](kit.py) has helpers: `box`, `slab`,
   `pipe`, `rounded`, `thick`, `row`, `details` and more. Or make it by hand and save it as `models/name.blend` (at most 5 MB). Begin the name with
   the place, like `lot10-front`, so that nobody meets in one file.
2. `npm run models -- name look` makes `src/models/name.js` and two pictures in `check-results/models/`: the four sides, and the same on
   weak devices. `npm run models` alone makes everything that is new or has changed.
3. Put it into the file of a station:

   ```js
   import SHELTER from '../models/shelter.js';
   import { modelSteps } from '../world/model.js';

   *near(t) {
     yield* modelSteps(t, SHELTER, { x: -62, y: t.ground(-62, 1255) + 0.15, z: 1255, turn: Math.PI / 2 });
   }
   ```

   Inside `standing(...)` use `model(t, SHELTER)`. In a landmark it is `model({ b, g: glass }, SHELTER, { x, y, z, turn })`, and in its `far`
   version `model({ b, g: glass, plain: true }, ...)`.
4. People walk through it until you say where it is solid: `t.wall(...)` in a station, `solids` in a landmark.
5. `npm test`, and look at it in the game, by day and by night.

Both files go into git, the source and `src/models/name.js`. If two people changed the same one, do not mend `src/models/name.js` by hand:
mend the source and run `npm run models -- name`.

## Places and directions

Metres. In Blender x is ahead (or east), y to the left (or north) and z up. The middle of Blender's world comes to the place you give.
`turn` 0: the front, which is x, looks east. `Math.PI / 2`: south. `Math.PI`: west. `-Math.PI / 2`: north.

## Surfaces

There are no pictures and no textures. The first word in the name of a material says what it is made of, and it gets the same light, rain and
lamps as everything else: `plain`, `paint` (smooth), `steel` (brushed), `panel` (enamel), `concrete`, `stone` (large pale blocks), `tile` (granite), `ribs`
(folded metal), `louver` (slats), `glass` (dark mirror), `cloth`, `gold`, and the others in `KIND` in `src/world/build.js`. **`pane`** is glass one can look
through. A number from 20 up is a surface of its own of a landmark.

- In a script: `paint("steel", 0xB9BEC2, night=0.2)`. By hand: call the material `steel` or `steel dark`, its colour is the Base Color.
- `glow` 1 is a lamp (by hand: the strength of Emission), `night` is light of nearby lamps after dark, `lit` is light that is always on. By hand these are
  custom properties of the material. With `pane`, `glow` says how milky the glass is.
- On curved faces take `plain`, `paint`, `steel` or `gold`. The patterns of the others are laid on from one side and get pulled out of shape there.
- **Only the front of a face can be seen.** A thin sheet needs a back side: `thick(...)`, by hand the modifier Solidify. Blender shows it with
  Overlays, Face Orientation: blue is the front. `pane` can be seen from both sides.
- Names, shop signs and screens are boards, as before: `t.signs.add(...)`.

## Weak devices

The tool makes a second, lighter form by itself: without rounded edges (Bevel), with coarser curves and pipes. You help it with two collections:

- `details(...)`, by hand a collection called "details": small things that weak devices leave out.
- `weak(...)`, by hand a collection called "weak": something simple that only they get, in place of something heavy among the details.

`tests/models.test.js` allows 10,000 triangles for one model, 65 % of them on weak devices (or 400), and 1 MB for all models together, because
everybody has to load them. The triangles also count for the limits of the street.

## Seats and cushions

[`kit_cloth.py`](kit_cloth.py) is a second helper, for what is sewn and stuffed. `Pad` says the outline, the height and the seams of a cushion, `fill`
blows it up with Blender's cloth simulation, `panels` cuts it into its cloths and `piping` sews the cords into the seams.
[`saga-seat.py`](saga-seat.py) is the example; it takes about half a minute. Files whose name begins with `kit` are helpers, not models.

[`kit_flesh.py`](kit_flesh.py) is a third one, for what has grown: a body. A shape is a field there, a function that says how far places are from the
skin. `ball`, `limb` and `tube` are the parts, `join` lets them grow into each other, and `skin` or `hits` lays a net over the result.
[`saga-driver.py`](saga-driver.py) is the example; it takes a bit more than a minute.

A cloth with a pattern needs to know where each of its places lay before it was sewn: that is the uv layer called `cloth`, in metres. `b.face()` gets it
as its third argument. So far only the surfaces of the cars whose parts move use it, see `src/life/cabinpaint.js`.

**A skin**, a shape on which every face is round, keeps one fine direction for each point (`ways`), not a coarse one for each corner (`dirs`). On what shines one would see the steps. The tool sees by itself which of the two a shape needs.

## When something goes wrong

- **Blender was not found:** set `BLENDER` to the path of the program.
- **"... has to begin with the name of a surface":** the name of that material is not in the list above.
- **A test says "run npm run models":** the source is newer than what the game has.
- **Something is black or missing:** its faces look the wrong way, see above.
- After a change of `kit.py`, `kit_cloth.py` or `kit_flesh.py`: `npm run models -- all`. Only add to them, others use what is there.
