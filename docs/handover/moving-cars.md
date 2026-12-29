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
| `dev/garageworker.js` | builds the shapes in the background, so that the page answers meanwhile |
| `dev/carmarks.js` | the marks |
| `tests/carfacts.test.js`, `tests/carmarks.test.js` | their tests |

## What moves

- **Four doors**, each with its lining, arm rest, handle and crank. They swing out, go a little too far and come back. Let go they fall shut, and the car trembles.
- **Four windows** go down into the doors. A rear window stops where the wheel arch leaves no room, and the small pane behind its upright is fixed, as in the real cars.
- **Bonnet** with its rod, below it the engine, battery, radiator, air filter and bottles. **Boot lid or tailgate**, below it the boot with the red case for the warning triangle.
- **Mirrors** fold, the **petrol flap** opens, the **wipers** always finish their way back.
- **Driving:** wheels roll and steer, the steering wheel turns, the body leans in bends and dips when it brakes. Brake lamps and indicators follow. Before it drives, everything is shut.

## Weak devices

- It is a **fourth shape** of a car, only for a car that really moves. The three shapes for the traffic are the same as before, to the last triangle, so the city costs nothing more.
- At most 10,000 triangles with the glass. All parts move in the graphics chip, by one list of 23 places: a car is one piece to draw, and one more for its glass.
- `plain: true` gives the simple shine for weak devices, as in the traffic.
- **It is not in the city yet.** The cars in the jams ([roads.md](../roads.md#the-cars-in-the-3d-city)) have only the three simple shapes, and nothing of this is loaded there.

## Where it is

| File | What |
|---|---|
| `src/life/carparts.js` | makes the shape: gives every piece of the near car to the part it lies on, and adds edges, linings, engine and boot |
| `src/life/carmoves.js` | where the parts are in a pose. No three.js, no new lists |
| `src/life/carmotion.js` | how they get there: doors, springs, driving |
| `src/life/movingcar.js` | draws it |
| `tests/movingcar.test.js` | checks every car that has `opens`, also that nothing from inside is seen while all is shut |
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

- **What nobody can see is left out**, to have triangles for what one sees: the ends of hoses, caps and pipes in the engine bay where they stick in something else, and those of the driver's neck and legs. Before something else goes, send out rays from it in all
  directions: if one of them leaves the car, the piece is seen. The ends of the arms at the shoulders had to stay for that reason.

## Openings in a front

Since 29 December 2026 an opening in a bumper can go in, instead of being a black patch on the paint. The [Myvi](myvi.md#the-front-that-is-not-flat) is the sample, the other 14 still have patches. Only the near shape and the one with
moving parts have it. All in `src/life/carshapes.js`:

| Name | What it does |
|---|---|
| `Panels.open(end, ring, made, parts)` | cuts a hole with any outline into the paint and gives its edges to `made`. `parts` says how to cut the outline into pieces without inner corners |
| `rim(pen, edges, steps)` | strips along these edges: first the paint that turns inwards, then the wall |
| `slat(pen, mat, line, form)` | a bar along a line, with a cross section of its own |
| `between(pen, mat, a, b, out, shade)` | what lies between two lines |
| `relief(pen, mat, points, rings)` | what stands out of the paint, such as a badge |

- **What lies in an opening brings its own shade** (`DEEP`, `BAR`, `SHADED`, `FINS`), see [car-paint.md](car-paint.md#openings). Only strong devices draw a soft shade in corners.
- **The outline of an opening and what fills it share the same points.** Else one sees past the edge, from above first of all.
- **A narrow strip of paint that looks down** below a sharp edge is a row of light dots from some metres away. Make it black, like the lower side of the lip of the Myvi (`lip` in `bumpersOf()`).
- **Under the bonnet** all pieces stay below the edge of the bumper, which slopes down behind the gap. Look at it with the bonnet open.
- `tests/myvi.test.js` checks all this for the Myvi. A second car should take these tests over, not copy them: put them into `tests/carlook.js` then.
- **Room:** the Myvi needed 524 triangles. Free up to the limit of 10,000 are 376 on the Inspira, 462 on the Bezza, 496 on the Saga, 530 on the Gen-2 and 666 to 2,028 on the others.

## A new car

One more line in its table in `carshapes.js`, here that of the Myvi:

```js
opens: { bonnet: [[1.164, 3], [1.81]], lid: [[-1.41, 3], [-1.8]], hatch: true },
```

Each entry is a row of the ribbon by its x, from the hinge to the free edge. The second number is the last column that belongs to the part from there on: 3 is the flat part, 6 is down to the side
of the car. `hatch`: the lid opens into the cabin. `side`: it turns around its right edge, as on the Kenari. `coupe: true` beside `opens` is for a car without rear doors, as the Satria Neo. `small`, and `slide` beside `opens`, are for a van, see [rusa.md](rusa.md). `bed` is for a pick-up, see [arena.md](arena.md). A row of the bonnet with `true` behind its column has a slanted edge from there to the next row. All the rest comes from what the table has already, and `mirrors`, `wipers` and `petrol` say themselves which pieces are theirs. The near shape
should stay under about 6,800 triangles, because doors, engine and boot add up to 3,164.

## Guessed

- **The engine, the boot and the linings of the doors** are the same simple ones for all four cars, by eye. No photos of the real ones were used.
- **How far things open:** doors 65 to 69 degrees, bonnet 50, tailgate 77, boot lid 72.
- **Pulling away, braking and springs** are set by eye, not by the data of the makers.

## Joined with the newest `main`

29 December 2026, "Join 124", on the branch `main-q0kjph`, pull request [136](https://github.com/umunero/klang-valley-3d/pull/136). In between the insides of the trains, the buses at Pasar Seni and the pavements had come into `main`.

- **Blank plates also for the 20 buses, vans and taxis** that came with 117: the wish holds for every vehicle.
- **Two rows of light dots on the new front of the Myvi are gone:** along the lower edge of the lip, and where the paint turns into the openings. Now the first is black and the second has no shine, see
  [Openings in a front](#openings-in-a-front) and [car-paint.md](car-paint.md#openings). The private page "Vehicle check" still shows them.
- **Checked:** all 2,912 tests pass, `npm run build` and `npm run build:garage` work, `npm run check:stations` finds nothing new at 175 stations. All 15 cars from in front and behind, before and after. The jam at Ampang
  Park by day and at night, and the buses at Pasar Seni. The page to check the cars with 1240 × 800 and 320 × 568 points. The street before Lot 10 is as heavy as before.
- **Not checked:** a real phone, and a computer with a graphics chip.

## Not built

Seats that move, a glove box, a spare wheel, sound for doors, and a way to get in and drive in the city.
