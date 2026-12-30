# Cars with moving parts: notes, 28 December 2026

A wish of the owner: "had motion like open door, open window, driving, open bonnet and etc", a full set. The first Kancil, the first Saga, the Wira and the Myvi have it.

## Try it

`npm run dev`, then `/dev/garage.html`: a button for everything that moves, six views, day and night. "Show everything" plays all of it once, W A S D drive. `?car=saga` or `#saga` opens a car,
`&still` shows only the car with a stopped clock, for pictures.
`npm run build:garage` puts the same page into one file, `check-results/garage.html`, that opens without a server.

## The page to check the cars

A wish of the owner, 28 December 2026: "can had a standalone page for the vehicle? i need check correct or not". The garage is that page now.

- **For every car:** which version and year was modelled, its size beside the real one, what is guessed or left out ("Look here first": a tap on a line shows the place), the colours by name,
  and links to photos on Wikimedia Commons. The photos were chosen by the names of their files and never opened from the cloud. None is in the repository.
- **Right or Wrong**, with the parts that are wrong and a note. The owner has the page as a private artifact on claude.ai, named "Vehicle check". Claude reads the marks there with `db_list`, collection
  `checks`: one document for each car with `verdict`, `parts`, `note`, `seen` (from where the owner looked) and `at`. Opened as a file or from the server, the marks stay in the browser, and "Copy my list" takes them along.
- **To bring a new version there:** `npm run build:garage`, then publish `check-results/garage.html` over the same artifact. The marks stay.
- **Compared with photos so far:** only the Kancil, the Saga, the Wira and the Myvi. The other eleven come from drawings, the Inspira from one picture.
- **The Saga there is the 1.5S of 1990**, with everything one finds in it, after photos of one restored car. In the city drives the one of 1985. See [its note](saga.md#the-car-of-1990-on-the-check-page).
- **Take it apart**, a wish of the owner of 29 December 2026: "if able to show a disassembly mode is better". Every car goes apart into its doors, lids, windows, wheels and seats, the Saga also its engine, into 25 parts. A slider says how far, a tap names a part and paints it
  yellow. `src/life/apart.js` says where each part goes, `takeOff` and `together` in `dev/yard.js` do it.
- **Repaired on 29 December 2026**, a wish of the owner: on the Arena the step in the edge of the bonnet above the lamp, the ragged end of the grille, the dark cracks under the bumper and an
  edge in the shine of the bumper; on the Inspira the grey piece between lamp and grille and the crack beside the fog lamp; on the Savvy the hard edge in the shine of the front bumper. The same kinds of small faults were
  on other cars, too, and are gone there. What keeps it so stands [below](#clean-edges).
- The ten generic vehicles of the traffic (saloon, bus, lorry …) copy no real one, so they are not on the page.

| File | What |
|---|---|
| `dev/garage.html`, `dev/garage.js` | the page |
| `dev/carfacts.js` | what is known about each car: sizes, sources, guesses, colours, photos. A new car needs an entry there |
| `dev/places.js` | from where to look at each place, and how to fit a car into the picture |
| `dev/yard.js` | the yard in 3D: light, ground, camera, hands |
| `dev/trees.js` | the trees around it, drawn once into one long picture. Paint and glass mirror them |
| `dev/garageworker.js` | builds the shapes in the background, so that the page answers meanwhile |
| `dev/carmarks.js` | the marks |
| `tests/carfacts.test.js`, `tests/carmarks.test.js` | their tests |

## What moves

- **Four doors**, each with its lining, arm rest, handle and crank. They swing out, go a little too far and come back. Let go they fall shut, and the car trembles.
- **Four windows** go down into the doors. A rear window stops where the wheel arch leaves no room, and the small pane behind its upright is fixed, as in the real cars.
- **Bonnet** with its rod, below it the engine, battery, radiator, air filter and bottles. **Boot lid or tailgate**, below it the boot with the red case for the warning triangle. The [Saga](saga.md#the-car-of-1990-on-the-check-page) has an engine, a boot and an inside of its own.
- **Mirrors** fold, the **petrol flap** opens, the **wipers** always finish their way back. Those of the Saga follow the bow of its windscreen (`joints.wiping`), and the cranks of its rear doors turn while the window moves (`uCrank`).
- **Gears, pedals, hand brake and levers at the wheel**, since 30 December 2026. `CarHands` in `src/life/carhands.js` works out for every car which gear is in, how fast the engine turns and what the needles show. Only the Saga has pieces that follow: gear stick, hand brake, three pedals and the driver's feet, the levers for indicators, head lights and wipers, the key, four needles and the ten drums of both counters. On the page: "Engine and gears".
- **Driving:** wheels roll and steer, the steering wheel turns, the body leans in bends and dips when it brakes. Brake lamps and indicators follow. Before it drives, everything is shut. Stops hold the body up when all this comes together (`room` in `CarMotion`), or a front tyre comes through the wing: a test drives all 15 cars like that.

## Weak devices

- It is a **fourth shape** of a car, only for a car that really moves. The three shapes for the traffic are the same as before, to the last triangle, so the city costs nothing more.
- At most 10,000 triangles with the glass, only the Saga may have 400,000 (`OWN` in `tests/movingcar.test.js`): the page shows one car at a time. All parts move in the graphics chip, by one list of 25 places, one of 23 levers inside of the Saga, and one of 63 for a car that is taken apart: a car is one piece to draw, and one more for its glass.
- **Room for more levers is short:** the program of the car takes up to 221 of the 256 rooms for numbers that every graphics chip with WebGL 2 promises.
- `plain: true` gives the simple shine for weak devices, as in the traffic.
- **It is not in the city yet.** The cars in the jams ([roads.md](../roads.md#the-cars-in-the-3d-city)) have only the three simple shapes, and nothing of this is loaded there.

## Where it is

| File | What |
|---|---|
| `src/life/carparts.js` | makes the shape: gives every piece of the near car to the part it lies on, and adds edges, linings, engine and boot |
| `src/life/carmoves.js` | where the parts are in a pose. No three.js, no new lists |
| `src/life/carmotion.js` | how they get there: doors, springs, driving |
| `src/life/carhands.js` | what the driver does with hands and feet: gears, clutch, hand brake, and what the instruments show |
| `src/life/sagalevers.js` | the levers of the Saga: around what each one turns, and how far. A corner carries the number of its lever behind the point of the number of its part (`held`) |
| `src/life/movingcar.js` | draws it |
| `src/life/apart.js` | which part goes where when a car is taken apart, and what it is called |
| `src/life/sagaparts.js` | the parts that only the Saga has, see [its files](saga.md#its-files) |
| `tests/movingcar.test.js` | checks every car that has `opens`, also that nothing from inside is seen while all is shut |
| `tests/sagaparts.test.js` | checks the parts of the Saga, and that the city does not load them |
| `tests/carhands.test.js` | checks gears, needles, counters and levers, and that nothing new is made at every picture |
| `tests/apart.test.js` | checks that every car goes apart and together again, that nothing goes into the ground, and that no part of the engine ends in another one |
| `tests/carskin.test.js` | checks that lamps and plates are seen whole, near and far, and that the shine of a front bumper has no upright edge |

## Clean edges

The body of a car is made of flat pieces that meet at folds. Most small faults come from there.

- **What lies on the body and goes over a fold has to be cut at the fold.** Else the body comes through it, as flecks in a lamp or a badge, or hides it. `bent()` in `drawing()` cuts: a fold is a place across the car (`z`) or
  a slanted line, `[[z, y], [z, y]]`. Far away a lamp has only two triangles: the line between them should lie on the fold, see the comment at `lay`.
- **What is inside stays behind the skin.** `skinOf()` in `carparts.js` says how far out the body is at a place. The frames of the doors, the roof lining and the walls of the engine bay ask it.
- **The edges of doors and lids** begin in the dark line of the gap (`lined()` and `EDGE`), and where one looks along them they are dark altogether. Else they shine through the gap as light dots, at least where the processor draws, as in the cloud.
- **The two points on a round corner** lie at one and two thirds of its way. `shares` in the table of a car moves them in one row, as on the [Arena](arena.md).
- **The light at a corner** comes from all pieces around it that look nearly the same way. Along a fold in a bumper that is sharp only in one part, every corner decides once for the pieces on both sides (`turns` in
  `bumpersOf()`, only in the near shape). Else one sees an upright line in the shine. `crease` in the table of a bumper keeps the edge of a step sharp all the way, as on the [Savvy](savvy.md).

- **The pillar between the doors** ran straight from the sill to the roof, through the cabin, on all cars with four doors until 29 December 2026. Now it follows the window. With it the panel above the windows moved by up to 9 mm at its upper edge. This is all
  that changed on the other 14 cars when the Saga got its new shape. **Still there on them:** seen from inside, two thin lines of light beside that pillar, for example on the Myvi.

- **What nobody can see is left out**, to have triangles for what one sees: the ends of hoses, caps and pipes in the engine bay where they stick in something else, and those of the driver's neck and legs. Before something else goes, send out rays from it in all
  directions: if one of them leaves the car, the piece is seen. The ends of the arms at the shoulders had to stay for that reason.

## Openings in a front

Since 29 December 2026 what is open in a front goes in, instead of being a black patch on the paint: grilles, openings in the bumpers, hollows for fog lamps and indicators. The [Myvi](myvi.md#the-front-that-is-not-flat) came first, then the
other 14 real cars. Only the near shape and the one with moving parts have it. All in `src/life/carshapes.js`, each front in a function of its own, from `kancilFront` to `arenaFront`:

| Name | What it does |
|---|---|
| `mouth(pen, panels, skin, ring, …)` | an opening: the paint turns into it all around, black walls go back, bars lie in it, and at its end stands the radiator |
| `nook(pen, panels, skin, ring, …)` | a hollow with a black floor. `fogLamp` and `pane` draw what lies in it |
| `socket(pen, panels, mat, ring, …)` | a lamp that lies a little back in the paint, in a black frame |
| `emblem(…)`, `strip(…)` | a raised badge, and a raised strip such as a frame of chrome |
| `gape`, `edgesOf`, `along`, `under` | outlines that follow the lines of the body, and the slope below the edge of the bonnet |

They are made of these simpler ones:

| Name | What it does |
|---|---|
| `Panels.open(end, ring, made, parts)` | cuts a hole with any outline into the paint and gives its edges to `made`. `parts` says how to cut the outline into pieces without inner corners |
| `sewn(piece, places)` | where an outline ends in the middle of an edge of the paint, the piece on the other side gets a corner there too. Else single dots of that edge stay open |
| `rim(pen, edges, steps)` | strips along these edges: first the paint that turns inwards, then the wall |
| `slat(pen, mat, line, form)` | a bar along a line, with a cross section of its own |
| `between(pen, mat, a, b, out, shade)` | what lies between two lines |
| `relief(pen, mat, points, rings)` | what stands out of the paint, such as a badge |

- **What lies in an opening brings its own shade** (`DEEP`, `BAR`, `SHADED`, `FINS`), see [car-paint.md](car-paint.md#openings). Only strong devices draw a soft shade in corners.
- **The outline of an opening and what fills it share the same points.** Else one sees past the edge, from above first of all.
- **An outline follows a line of the body exactly, or stays clearly beside it**, more than 1 mm. Between a fold and an outline that nearly lies on it a splinter of paint is left, and its light is wrong.
- **A narrow strip of paint that looks down** below a sharp edge is a row of light dots from some metres away. Make it black, like the lower side of the lip of the Myvi (`lip` in `bumpersOf()`).
- **No strip of paint of a few millimetres** beside or below a number plate or between two openings: from a few metres away it is a row of light dots. The edge there is `dark`.
- **Paint that turns inwards is `SHADED`, not `PAINT`**: it has the metal and the dust of the paint around it, but no clear coat. In the coat of so small a round edge the sun is a row of white dots.
- **A slat in a hollow bends where the floor of the hollow does** (`folds`): give its line a corner there, or the floor comes through it.
- **Where an opening gets narrow at its outer end**, the radiator is cut aslant, or its corner stands in the paint. `mouth` does that itself.
- **One looks into some grilles from above, over the bonnet.** Bars there are closed behind (`CLOSED`), and a badge in front of an opening has a back (`free` in `emblem`).
- **Under the bonnet** all pieces stay below the edge of the bumper, which slopes down behind the gap. An opening right below that edge needs a `high` made with `under`, so that its upper wall slopes too, or the wall lies as a black wedge on the
  painted edge when the bonnet is open. The felt below the bonnet keeps away from its free edge. The walls of the engine room right behind a radiator that one sees are black, and what
  is painted there keeps 1 cm away from what one sees of it (`src/life/carparts.js`). What lies on the body has no name of its own and moves with the part that is nearest, but never with the bonnet if it lies below its free edge. Look at it with
  the bonnet open.
- **Both sides of a piece are drawn.** One that is wound the wrong way looks nearly right in a picture, only too dark: it lies in its own shadow. The tests see it.
- `tests/carfronts.test.js` checks all 15 fronts. A new car needs a line in its table `FRONTS`.
- **Room:** the fronts took 222 to 522 triangles each near by. With everything that moves the Myvi has 9,992 now, the Gen-2 and the Inspira 9,956, and 10,000 is the limit. The Arena has most room: 1,634.

## The upper edge of a bumper

A bumper with `joined` ends at the lowest line of the body, whose corners lie elsewhere than those of the line below it. Joined by their numbers, the pieces between both run aslant on some cars, and the light on them is creased. With `zip: true` in
its table each corner meets the nearest one on the other line instead: the shortest way along the whole edge on which no piece turns over. Ten bumpers have it: the rear ones of the Savvy and the Inspira, both of the Waja, the Satria Neo, the
Rusa and the Arena. On the Myvi, the Bezza, the Axia and the Viva it was worse than before, so they do not. Compare both in a picture, near by and from the side, before you choose.

## A new car

One more line in its table in `carshapes.js`, here that of the Myvi:

```js
opens: { bonnet: [[1.164, 3], [1.81]], lid: [[-1.41, 3], [-1.8]], hatch: true },
```

Each entry is a row of the ribbon by its x, from the hinge to the free edge. The second number is the last column that belongs to the part from there on: 3 is the flat part, 6 is down to the side
of the car. `hatch`: the lid opens into the cabin. `side`: it turns around its right edge, as on the Kenari. `coupe: true` beside `opens` is for a car without rear doors, as the Satria Neo. `small`, and `slide` beside `opens`, are for a van, see [rusa.md](rusa.md). `bed` is for a pick-up, see [arena.md](arena.md). A row of the bonnet with `true` behind its column has a slanted edge from there to the next row. All the rest comes from what the table has already, and `mirrors`, `wipers` and `petrol` say themselves which pieces are theirs. The near shape
should stay under about 6,800 triangles, because doors, engine and boot add up to 3,164.

## A car with parts of its own

Since 29 December 2026 the Saga has an outside, an engine, a boot and an inside that no other car has. `OWN` in `carparts.js` names the file with them. Each entry stands in for what all other cars share:

| Name | What it is |
|---|---|
| `shape`, `dress` | what the body does differently, and what is put on it: strips, grille, wheels, lamps. `movingShape({ id, dressed: false })` leaves it out, then the car is that of the city: the tests compare it with that |
| `bay`, `dim` | how little light gets to a place under the bonnet, and everywhere else, see [car-paint.md](car-paint.md#metal-vinyl-and-cloth) |
| `metal`, `sheet` | the surface of the bay and below the bonnet, and that of the boot lid |
| `lining`, `roof`, `border`, `post`, `tube`, `arch` | the colour of the linings, how high the roof lining is, what lies around the doors, the pillar between them, the humps over the wheels |
| `card`, `ends` | what is on the inner side of a door, and what one sees at the end of the dashboard with a door open |
| `inside`, `cabin`, `anew` | the floor, the seats and all that stands in the cabin, and which pieces of the city's car it takes the place of |
| `walls`, `engine`, `lids`, `boot`, `hinge`, `seal` | the walls of the engine room, the engine, the frames in the lids, the boot, around which place its lid turns, the rubber around the openings |

- The tools stand in `shaping.js`: `turned` for all that is round, `hose` and `bar` for hoses, cables and rods, `block` for boxes with round edges, `pebble` for what is padded, `loft` for a skin over any row of outlines, `Twin` for what is on both sides.
- What stands behind the seats belongs to the boot of such a car: `carparts.js` leaves out the pieces with the names `raised` and `back`.
- **The engine has to stay under the shut bonnet**, which is lowest in front. A test measures it: at least 1 cm.

## Guessed

- **The engine, the boot and the linings of the doors** are the same simple ones for all cars but the Saga, by eye. No photos of the real ones were used. Those of the Saga follow photos, and what is still a guess there stands in [its note](saga.md#guessed).
- **How far things open:** doors 65 to 69 degrees, bonnet 50, tailgate 77, boot lid 72. Only the 64 degrees of the Saga's boot lid were measured.
- **Pulling away, braking and springs** are set by eye, not by the data of the makers.

## Joined with the newest `main`

29 December 2026, "Join 124", [136](https://github.com/umunero/klang-valley-3d/pull/136), in `main` and online since 15:48. In between the insides of the trains, the buses at Pasar Seni and the pavements had come into `main`.

- **Blank plates also for the 20 buses, vans and taxis** that came with 117: the wish holds for every vehicle.
- **Two rows of light dots on the new front of the Myvi are gone:** along the lower edge of the lip, and where the paint turns into the openings. Now the first is black and the second has no shine, see
  [Openings in a front](#openings-in-a-front) and [car-paint.md](car-paint.md#openings).
- **Checked:** all 2,912 tests pass, `npm run build` and `npm run build:garage` work, `npm run check:stations` finds nothing new at 175 stations. All 15 cars from in front and behind, before and after. The jam at Ampang
  Park by day and at night, and the buses at Pasar Seni. The page to check the cars with 1240 × 800 and 320 × 568 points. The street before Lot 10 is as heavy as before.
- **Not checked:** a real phone, and a computer with a graphics chip.

## Not built

Seats that move, a glove box, a spare wheel, sound for doors, and a way to get in and drive in the city.
