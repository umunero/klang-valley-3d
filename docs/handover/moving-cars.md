# Cars with moving parts: notes, 28 December 2026

A wish of the owner: "had motion like open door, open window, driving, open bonnet and etc", a full set. The first Kancil, the first Saga, the Wira and the Myvi have it.

## Try it

`npm run dev`, then `/dev/garage.html`: a button for everything that moves, five views, the driver's seat, day and night. "Show everything" plays all of it once, arrow keys or W A S D drive.
`npm run build:garage` puts the same page into one file, `check-results/garage.html`, that opens without a server.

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
- **It is not in the city yet.** The cars there are still switched off (`cars` is 0), and nothing of this is loaded there.

## Where it is

| File | What |
|---|---|
| `src/life/carparts.js` | makes the shape: gives every piece of the near car to the part it lies on, and adds edges, linings, engine and boot |
| `src/life/carmoves.js` | where the parts are in a pose. No three.js, no new lists |
| `src/life/carmotion.js` | how they get there: doors, springs, driving |
| `src/life/movingcar.js` | draws it |
| `tests/movingcar.test.js` | checks every car that has `opens` |

## A new car

One more line in its table in `carshapes.js`, here that of the Myvi:

```js
opens: { bonnet: [[1.164, 3], [1.81]], lid: [[-1.41, 3], [-1.8]], hatch: true },
```

Each entry is a row of the ribbon by its x, from the hinge to the free edge. The second number is the last column that belongs to the part from there on: 3 is the flat part, 6 is down to the side
of the car. `hatch`: the lid opens into the cabin. `side`: it turns around its right edge, as on the Kenari. `coupe: true` beside `opens` is for a car without rear doors, as the Satria Neo. `small`, and `slide` beside `opens`, are for a van, see [rusa.md](rusa.md). `cylinders: 3` gives a shorter engine with three plugs. `bed` is for a pick-up, see [arena.md](arena.md). A row of the bonnet with `true` behind its column has a slanted edge from there to the next row. All the rest comes from what the table has already, and `mirrors`, `wipers` and `petrol` say themselves which pieces are theirs. The near shape
should stay under about 6,600 triangles, because doors, engine and boot add about 3,300.

## Guessed

- **The engine, the boot and the linings of the doors** are the same simple ones for all cars, by eye. No photos of the real ones were used. Only the Kancil has its own dashboard, seats and doors, after photos, and three
  cylinders. In its table: `cabin.own`, `cabin.trims`, `cabin.vinyl` and `bare`, see [kancil.md](kancil.md). The real [Kenari](https://en.wikipedia.org/wiki/Perodua_Kenari) and [Axia](https://en.wikipedia.org/wiki/Toyota_KR_engine)
  have three as well, but still show four plugs here: one word in their tables would change that.
- **How far things open:** doors 65 to 69 degrees, bonnet 50, tailgate 77, boot lid 72.
- **Pulling away, braking and springs** are set by eye, not by the data of the makers.

## Not built

Seats that move, a glove box, a spare wheel, sound for doors, and a way to get in and drive in the city.
