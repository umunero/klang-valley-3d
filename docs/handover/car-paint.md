# How the cars shine: notes, 28 December 2026

A wish of the owner: the cars should look realistic, "like the metallic". Before, all paint, chrome and glass looked like the same dull plastic, and silver looked white. The shapes of
the bodies did not change. Later on the same day the lamp covers, the glass and the tyres followed.

## What is new

- **Metallic paint:** bright where one looks straight at it, darker towards the edges, with fine flakes that one sees from about 3 metres on.
- **Clear coat:** on all paint. It mirrors the sky, a row of houses along the horizon and the road, most of all at flat angles. The sun is a small bright spot in it.
- **Chrome and rims:** they mirror too.
- **Head lamps:** behind the cover is a deep chrome bowl with a bulb. The cover of the Kancil, Saga and Wira has upright ribs that bend the picture, the one of the Myvi is clear, with a round bowl in a
  chrome ring. A lit lamp is brightest at the bulb. All this is worked out for each dot (`lampInside`), there is no shape behind the cover.
- **Red and amber lamps:** rows of small cushions that melt together further away. The Myvi has two round bowls in the clear part of its tail lamps.
- **Windows:** a little green and darker, and they mirror the same surroundings and the sun.
- **Tyres:** tread with grooves and cuts, a wall with rings and the words TUBELESS RADIAL. No brand.
- **Rounder:** the wheels of the four real cars have 32 corners instead of 16, their mirrors 16 instead of 8. That is 1,300 to 1,650 triangles more near by, about 6,500 for a car, none further away. A real car
  may have up to 10,000 near by now (`MOST_NEAR` in `tests/carlook.js`).

## Weak devices

- One material for all solid parts of all vehicles and one for all windows, as before. No pictures (textures) were added.
- The levels `lowest` and `low` use `plainLight`: metallic paint, clear coat and chrome from one look at the sky, without houses and flakes. Their lamps are only painted bright in the
  middle, dark around it.

It is for all vehicles, also the old ones, the bus and the motorbikes. One sees it in the jams: [roads.md](../roads.md#the-cars-in-the-3d-city). All other cars are still switched off (`cars` is 0 in `src/core/settings.js`).

## Where it is

- `src/life/carshine.js`: `CAR_SKY` is what a car mirrors, `carLight` how paint, chrome and lamps throw it back. The surroundings are worked out from the direction alone. They are not the
  real houses of the street.
- `carPaint` in `src/life/carshapes.js` only says what a surface is: `coat`, `flake`, `mirror`, `lens` (what kind of lamp) and `burn` (how much it is lit).
- `SOLID` in the same file lists the plain colours. **Every other colour is metallic.** A new car needs nothing else: use `PAINT`, `CHROME`, `RIM`, `HEAD` and `TAIL` as the others do, and put its
  plain colours into `SOLID`.
- **A new car needs its bowls too:** `bowls` in its table, one line for each lamp: `[x, y, z, half width, half height, how far the cover reaches as a share of that (1.1 if left out), clear cover or not]`.
  A `HEAD` or `CLEAR` face takes the first bowl within whose reach it lies, without one it gets small cushions.
  `CLEAR` is the cover of a lamp that is never lit, such as the reversing lamp. The middle of the bowl travels in `aMore` and its size in `uv`, so whoever changes those faces must keep both.
  A round cover with places of its own (`uv`) always belongs to its bowl as a whole, however small the reach is. So it may be cut at the folds of the body.
- `fleet.js` adds 2 to the red of a metallic colour, so that no more numbers per car are needed.

## Openings

New on 29 December 2026 for the fronts of the 15 real cars, see [how they are made](moving-cars.md#openings-in-a-front):

- **`K.deep`:** black plastic in an opening, or paint there (`tint: 1`), which has the metal and the dust of the paint around it, but not its clear coat. The first number of `uv` says how deep in the shade a corner lies, from 0 to 1. The soft shade in corners is only drawn on the
  level `high`, and not while the pictures are slow. Without a shade of its own an opening looked like a grey strip on all other devices. So look at a new one with and without `corners`.
- **`K.fins`:** a radiator, worked out for each dot: a flat tube every 9 mm and fine fins between them. The numbers of `uv` are metres, across and up. With 9 as the first number there are only tubes, for a narrow gap.
- **Paint that turns into an opening** looks away by 53 degrees at its inner edge (`look: [0, 0.57]` in `rim`). At 39 degrees the light line on the edge is lost. It is `SHADED`: with the clear coat of the paint the sun was a row of white dots
  on so small an edge, at 9 and at 11 o'clock, and without the metal and the dust of the paint the edge was brighter than what is around it, like an outline, and so was the painted bar of the Viva. Its inner side is dark (`ROLL`, a shade from 0 to 0.8): it looks up to the sky, but
  the car itself is in the way there. With 0.2 a silver car had a bright blue line around its openings, and a white one a white line.
- **Number plates** of all vehicles have a little gloss now (`coat = 0.4`): a blank plate without it looked like a hole.

## Metal, vinyl and cloth

New on 29 December 2026 for the rims, the inside, the engine and the boot of the [Saga](saga.md):

- **`K.steel`:** the bright silver paint of a pressed steel wheel, between chrome and plain paint. It is darker in the deep ring, which it knows by the distance from the middle of the wheel: 0.46 to 0.62 of its radius.
- **`K.cast`:** bare metal under the bonnet. A dark colour turns into black paint with a shine.
- **`K.vinyl`:** dashboard, edges of seats, rubber, plastic, with a fine grain. **`K.weave`:** cloth and carpet, with dark lines that run along the car, one every 21 mm.
- The last three carry their own shade like `K.deep`: the first number of `uv` says how little light gets there, from 0 to 1. Nobody has to write it for every piece: `dim` of a `Pen` is a function that tells it by the place and the direction, and
  `Pen.shaded()` puts it in. An engine or a cabin without such a shade looked like toys in the sun.

## Cloth, felt and lacquer

Also of 29 December 2026, for the [Saga of 1990](saga.md#the-car-of-1990-on-the-check-page). They stand in `src/life/cabinpaint.js`, with numbers from 44 on. Only `movingcar.js` draws them, the cars in the city have the simple surfaces above. A material says `shady: true` when it carries its own shade.

| Surface | What it looks like |
|---|---|
| `C.strap` | the webbing of a belt, with its two hems |
| `C.cloth`, `C.tweed` | the two cloths of the seats, one twill with a thread every 0.9 mm (`wool()`). Their threads follow the cloth around every edge: each corner has two more numbers, where it lay on the flat cloth |
| `C.felt` | felt, carpet and matt rubber: a fine grain and no shine at all. With `satin: 7` a carpet with a long pile |
| `C.hide`, `C.skin`, `C.hard` | padded vinyl, the creased vinyl behind the seats, hard plastic. They mirror the windows of the cabin, not the sun: vinyl as wide soft spots (`windows()`), only black plastic sharply (`cabinSeen()`) |
| the same with `rough` or `satin` | what a surface feels like: `rough` as on the steering wheel, `satin` 3 smooth and matt, 4 polished plastic or bare rubber, 5 the mat in the boot with its wrinkles, 6 rubbed dull, 8 the rolls below the windows, glossy with a clear edge |
| `C.lining` | the black lining under the roof |
| `C.view` | the mirror inside: it shows what is behind the car, and the cabin around it |
| `LACQUER`, `RAW` | paint with a shine that is dark where little light gets, and rough metal from a mould |

- **The light inside** is worked out once, for every corner of the shape, from the windows and from what stands in the way: `src/life/sagalight.js`. Where the sun really shines in, the shade from the shadow map lies on top.
- **Vinyl shines where it mirrors the sky,** from about 6 degrees above the ground on, as on the photos. The windows at the sides have no edges in it, or the flat parts look cloudy. An open door mirrors the bright air low over the yard, and little from straight above.
- **The cloths** are drawn by the graphics chip from sums, there is no picture. From far away they fade into their middle colour, or they would flicker.

## On the page to check the cars

New on 30 December 2026, for all 15 cars there, not in the city (`fine` in `carLight`, set in `src/life/movingcar.js`):

- **The flakes throw more sun back.** Measured on a photo of the [Saga of 1990](saga.md#checked-once-more): light above a fold and dark below it, not grey on both sides.
- **The flakes are finer,** 0.45 mm instead of 1.1 mm. One goes nearer to a car there, and from 30 cm they were squares.
- **No houses in the mirror,** but the trees around the yard, the sky and the ground. The trees are drawn once into one long picture (`dev/trees.js`), and paint, glass and chrome read it (`CAR_FIELD` in `src/life/carshine.js`).
- **The bonnet mirrors the windscreen** behind it, the boot lid the rear window, not the sky behind them (`hoodSky` in `src/life/cabinpaint.js`). `joints.windows` of a car says where they are.
- **The glass is as on photos of cars.** Those are taken through a filter that takes the glare off the windscreen and leaves the side windows their blue (`clear()` in `src/life/movingcar.js`). The far panes are drawn before the near ones, or there are stripes.
- **From high above one looks through the glass.** All photos were taken at eye level, and with their numbers alone the windscreen and the rear window were bright blue and violet from there (`lookAt()` in `src/life/movingcar.js`). Whoever changes this compares the views of the photos dot by dot: they have to stay the same.
- **The light around the sun has a colour of its own in the glass** (`halo`). With the one of the deep blue sky far away from it the side windows had pink patches.
- **From outside the cabin is darker** than for somebody who sits in it (`fromOutside()`), but not with an open door and not at night. Below the car it is dark (`underCar()`).
- **The sun stands on the side from which one looks,** 0.4 radians to the left behind the back. The yard turns with the car on it.

## Not known

- **Which real colours were metallic is a guess.** White, one red of the Kancil and the colours of taxis and lorries are plain, the rest is metallic. No list of the makers was found.
- **How the bowls really look** is partly a guess: no photos of the lamps could be opened. The outlines were measured before, the size and depth of the bowls, the ribs and the bulbs were not.
- **How much slower it is** was only measured without a graphics chip, with three cars right in front of the camera (640 × 360). Without the time for the empty street: on `lowest` 22.5 ms instead of 21.2 for a
  picture, on `medium` 54.6 instead of 48.7. With the empty street `lowest` had 26.6 instead of 22.3: the empty street itself took 3 ms more in the new version in these runs, the reason is not known. Measure it on a
  real weak phone before the cars are switched on.
- `/dev/studio.html` shows all paint as metallic. `/dev/fleet.html` shows it right.
