# Landmarks

Every file here is one famous building, modelled in code (except `index.js`, `models.js` and `worker.js`,
which load and build them). The file name is the `id` in `shared/landmarks.js`, and the game finds it by
itself. That list also says which buildings of the map the model replaces (`hide`), where the map lacks a
square (`paved`), where no trees may grow (`bare`), and where a visitor is brought to (`stand`).

The models are built in the background, where there is no three.js: import only from `src/world/build.js`
(which also has `triangles(ring)` to fill an outline) and `src/world/fronts.js` (long fronts at an angle,
sloping pieces, curved roofs).

```js
export default {
  id: 'example',
  // Which surfaces of KIND near and far have, besides `plain` and its own ones, see below.
  surfaces: ['concrete', 'glass'],
  // Detailed version, drawn when the player is closer than about 1.3 km. At most 45,000 triangles.
  near(b, { ground, glass }) {},
  // Simple version for kilometres away. At most 2,500 triangles.
  far(b, { ground }) {},
  // What people bump into and walk on.
  solids({ wall, floor, ground }) {},
  // Optional: GLSL for surfaces of its own, see below.
  paint: ``,
};
```

**Positions** are metres from the landmark's `x, z`: x to the east, y up, z to the **south**. y = 0 is the
ground at the origin. `ground(x, z)` gives the height of the land elsewhere, so walls should start about
2 m below it. In `solids` a stair is one sloped `floor`. The shoes find the drawn steps on it by themselves, and also paving that
lies on the land (at most 0.36 m above it, on average), see `src/world/underfoot.js`.

**`b`** is a `Build` (`src/world/build.js`). First choose colour and surface with
`b.use(0xrrggbb, KIND.x, { glow, night })`, then add pieces: `box`, `beam`, `tube`, `skin` (joins
outlines, for curved or stepped towers), `steps`, `face`. Shapes that are clumsy this way can come from
[Blender](../../models/README.md). A `face` lists its corners **counter-clockwise
seen from the front**; the back is invisible. `glow` 1 is a lamp, `night` is light from nearby lamps after dark.
**`glass`** is a second `Build` for see-through panes. `tint`, 0 to 1, says how clean a pane is: the higher, the less light shows in it.

**Surfaces** (`KIND`): tile (polished granite), ribs (folded metal), concrete (with stains), steel (brushed),
panel (enamel panels), louver (slats), glass (dark mirror), cloth, paint (smooth), stone (large pale blocks),
tower (bands of windows between steel, 1.5 m x 4 m, lit at night), gold, plain. For old houses: brick, plaster, mosaic (small glazed wall tiles),
clay (roof tiles), room (a pane with a room behind it), see [the kit for streets](../stations/kit/README.md).
The pattern follows metres along the surface, which `face` works out by itself, or give `uvs`.
Name every one that the building has in `surfaces`: the program for the graphics chip holds only these, so it is ready sooner. One that is missing there
looks plain. `npm test -- tests/surfaces.test.js` says which names are missing or too many.

**Own surfaces**: `paint` runs for every dot after the standard surface. `kind` numbers from 20 to 99 are free:
`b.use(0xffffff, 20)`. Available: `int(vInfo.x + 0.5)` (the kind), `vM` (metres on the surface),
`vPaint.rgb`, `at` (position in the world), `uNight` (0 day, 1 night), `hash(vec3)`, `lin(vec3)` (screen colour to
light), `band(x, a, b, w)` and `once(x, a, b, w)` (soft stripes, `w` = `fwidth(x)`), `uNoise` (a noise picture).
Change `diffuseColor.rgb` (light, 0 to 1), `gloss` (0 to 1, mirror of the sky) and `glow` (light it gives off).

**Solids**: `wall([[x, z], ...], bottom, top)` is a closed ring you cannot walk through, `floor([[x, y, z], ...])`
a flat or sloping piece to stand on. Stairs are one sloping floor.
