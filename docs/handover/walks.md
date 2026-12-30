# Ways on foot between two stations (step 5 of part C, job 7a)

In `main` since 25 December 2026. Two readers who had not written them then looked for faults, one after the other, and on the branch
`walk-repairs` they were mended, see [below](#mended-after-two-readings).

## What is there

| From and to | Way | In the planner | Look |
| --- | --- | --- | --- |
| MRT Pasar Seni (KG16) and LRT Pasar Seni (KJ14) | up the long escalator in the house of Entrance C, over the bridge across Jalan Sultan Mohamed. Behind the gates | 143 m, 2:20 min | `src/stations/pasarseni/link.js` |
| MRT Merdeka (KG17) and LRT Plaza Rakyat (AG8, SP8) | up an escalator, along the passage with its bends, up a long escalator into the hall of the LRT. Behind the gates | 325 m, 4:40 min | `src/stations/merdeka/link.js` |
| MRT Muzium Negara (KG15) and LRT KL Sentral (KJ15) | out through the gates, along the passage under the towers, up two escalators, over the walkway, through the main hall, up the stairs, in through the gates | 465 m, 6:30 min | `src/stations/klsentral/link.js` |

At all three, in both directions:

- One walks from train to train. The screen does not go dark, and nothing jumps.
- The guide says one step at a time and points to it. The signs alone are enough too: they show the number of the line, its colour and an arrow on
  the platform and at every corner.
- Both lines have their names, and the platforms their real numbers.
- The planner counts the real length and time of this way, also for who only wants to come to the other station. The lesson tells it in the same steps. At KL Sentral it tells what lies between the two
  rows of gates, because there one pays again. When the trip was started from the lesson, its step on the screen changes on the way: out through the
  gate, walk, a new token, find the platform. The button to try the gate or the machine comes where these stand.
- From the street one comes into the hall of the MRT and walks to both lines, and back out by the exit the guide names.
- "Skip the walk" stays, as at Masjid Jamek, and is offered in both halls.
- At KL Sentral who changes to KLIA Transit or the monorail walks up to the main hall. From there on it is still a jump.

## How it works

| File | What it does |
| --- | --- |
| `src/transit/walks/<place>.js` | What is special at one place: the way, the signs in the hall, the words. About 40 lines |
| `src/transit/walks/corridor.js` | Lays the pieces of a way one behind the other: `walk` (level) and `climb` (stairs or escalators) |
| `src/transit/walks/plan.js` | Makes rooms, points, links, signs and sentences from that. No three.js, so the planner and the lesson use it too |
| `src/transit/walks/rooms.js`, `draw.js` | Draw it: the plain look, and what the file of a station changes in it (`walk`) |
| `src/transit/passage.js` | The list `PLACES`. Finds the way, the arrows and what to say. Masjid Jamek uses it too, but has rooms of its own (`jamekrooms.js`) |
| `src/stations/<place>/plan.js` | The ticket hall as numbers, read by the hall and by the way |
| `shared/through.js` | Cuts buildings of the map open where a way leads through them (`through` in `shared/stations.js`) |

### Where somebody is, and what follows from it

Every room and every piece of the way is a part. `guide.where()` says in which one somebody is. These marks are on the parts, made by `plan.js`:

| Mark | What it means | Who reads it |
| --- | --- | --- |
| `unpaid`, `row` | outside the ticket gates; on a piece with gates, how many metres along they stand. `outside()` finds it out: all that one cannot reach from the platform without passing a row of gates. The raised hall has no such mark: its gates stand close behind the doors, wherever these are | `Passage.gates()` says behind, before or far from the gates. Where there is no mark, `OnFoot.gates` keeps the side somebody comes from. The lesson picks its step from that, the sentences say "Go in through the gates" |
| `top`, `hole`, `sees` | stairs that come up out of the ground; a piece from where one looks down them; places near their ends. `openings()` finds them | `Passage.look()`: which of the two worlds is drawn, below or above the ground, or both |
| `line` | stairs with landings: how high they are wherever their slope changes | `floorOf()` in `rooms.js` |
| `home` | the station a part belongs to | the board with the trains, the exits |
| `own` | a piece of the way that is a room of its station: with the one named in `begins` the raised station begins, at KL Sentral the main hall | "You have arrived", the time and metres left, the step "Change" |

At Bukit Bintang the stairs to the street have a `top` too, since 29 December 2026. So nobody is moved from the hall into the street there: one just walks on
([how](../places/bukitbintang-mrt.md#from-the-street-straight-into-the-hall)). `peeks` in the plan of such a way are the doors in the street from where one sees down into the rooms below:
from close by (`peek()` in `passage.js`), and from farther away when the camera looks down from high over the street (`above()`).

Masjid Jamek has no marks for gates: all of it is behind them. At all other raised stations `guide.where()` says it from the platform somebody was on
last (`travel.from`).

## Make a new place

1. **Look at the real way first** (videos, OpenStreetMap): where does it begin, where does it turn, is it behind the gates? Write that down in
   `docs/places/`.
2. **The ticket hall** of the station below ground needs a `plan.js` with a link where the way begins: [src/stations/README.md](../../src/stations/README.md),
   section `hall`.
3. **The place:** copy `src/transit/walks/pasarseni.js` (short, behind the gates) or `klsentral.js` (long, outside the gates) and put it into `PLACES` in
   `src/transit/passage.js`. What each key means is written at the top of `plan.js`. Now one can walk there, with a plain look.
4. **The test:** copy `tests/pasarseni-walk.test.js`, give it the codes, trips and platform numbers, and run it. It walks there with the guide and by the
   signs alone, and finds walls with gaps, wrong arrows, corners without a sign, buildings of the map in the way and what the camera should not
   see. It also jumps on all stairs, reads the lesson, and compares the time and metres left with the real walk. Go on until all of it passes.
5. **Houses of the map in the way:** `hide` takes a block away, `through` cuts it open.
6. **The look:** `walk` in the file of one of the two stations: [src/stations/README.md](../../src/stations/README.md), section `walk`.
7. **Look at it** by day, by night and on "lowest".

What it can do so far: from a station below ground to one or more raised ones, straight pieces, and each way without branches. Between two raised stations or
two below ground (Tun Razak Exchange, Putra Heights and others) `plan.js` needs more. Those are the next places, not started.

**A hall on the way, or panes of glass on both sides** (since 27 December 2026, Maluri): `box` on a level piece in `src/transit/walks/<place>.js` lets people walk farther than the piece is wide, and `room` in the
station's file draws all of its inside, see `src/stations/maluri/glasshall.js` and `bridge.js`. Rooms of a way on foot above the ground lie in the sharp shadow of the sun, so its light falls in through the panes.
For that their roofs have a hidden surface that looks down (`SHADE` in `rooms.js`): before, the sun shone through them, as jagged patches on the walls at KL Sentral, for example. `tests/roofs.test.js` looks at all of them.

### A second way from the same station

Since 27 December 2026 ([issue 52](https://github.com/umunero/klang-valley-3d/issues/52)). Titiwangsa needs it: from the MRT below ground to the LRT, and to the monorail. No
place in the game has it yet. `tests/twoways.js` is a made-up example that works: the stations are those of the map, but nobody has looked at the real hall or the
real ways. Copy how it is written, not what it says.

All ways from one hall are **one** place with one file, so the hall below is built only once. Two files with the same station are an error, and the game says so at once.

1. **Make the first way** as above, until its test passes.
2. **One more entry for the new station** in `codes`, `numbers`, `names`, `lines` and `ends`. The station below ground stays the first one.
3. **One more link** in `links` of the ticket hall (`plan.js` of the station), in the same order as the stations: the first link is for the first way.
4. **`more: [{ way, half, begins, bridges }]`**: one entry for each further way, with what the first way says about itself. No piece may have the name of
   another one, also not of the other way: "up to the LRT", "up to the monorail".
5. **The signs in the hall** (`signs`): what belongs to the second raised station ends with `@2`. `high` is the way to the first one, `high@2` to the second one, `high0@2` its
   first platform, `upper@2` its hall. Before the parting a sign shows both, `['high', 'high@2']`, behind it only its own. The signs of the platform below and of
   the passages come by themselves.
6. **The test:** `walkTests()` once for each way, see `tests/twoways-walk.test.js`. `tests/twoways.test.js` shows what else to look at.

What the game does with it:

- The planner, the lesson and the guide ask for the way **between two stations**: `passageBetween()`, or `passage.joins(a, b)`. "The way of a station"
  (`passages.get(id)`) is the whole place with all its ways.
- Who has taken the way to the wrong station is led back to the hall and up on the right one.
- From one raised station to the other nobody is led down through the hall below: that stays a jump, as before. At Titiwangsa that is LRT to monorail. There it
  needs a way between two raised stations, which `plan.js` cannot make yet.
- `say` has a third text for the way to the second raised station.

### Good to know

- Between two stairs there has to be a level piece, and stairs may turn only 12 degrees against the pieces beside them. The code says so if not.
- Stairs and escalators rise 1 m over 1.6 m. Real escalators are a little flatter (30 degrees), so the real way up is a little longer.
- The lower station must have the usual platform in the middle, with one escalator at each end.
- `near` (6.4 m, KL Sentral 5): where on the platform the signs to the two escalators hang. In the middle both are as good, and the signs on the two
  sides of one board would show different ways.
- What the camera sees around a corner has to be drawn too. The tests say from where something is missing.
- What stands less than 4 m behind the head of a stair comes between the camera and who walks: leave out columns there (the roof of the LRT station Maluri does).
- A station belongs to one place only, with all its ways: `tests/passages.test.js`.
- At the end of a line the signs name only the train that leaves, and on a platform with one track people are led along the side of that track. Both are
  so at the monorail in Titiwangsa and KL Sentral.
- When the page starts, the ways are worked out one by one with a break after each (`waysOneByOne()`), about 10 ms each on this PC.

### Through a single station

A station whose rooms are all built by its own file can be one place on foot: no dark moment between the hall and the platforms, and none between the hall and the
street where its plan has the ways up to that (`climbs`), or else only there. Its `room` has `whole`, and what leads up from the platforms, also the hall, hangs on `above`. It has no `hall` of its own beside that. The first one is
the MRT station Bukit Bintang, `src/transit/walks/bukitbintang.js`. Copy it for the next one, and add it to `PLACES` in `src/transit/passage.js`: that switches the way on.

- `codes` has one station, `numbers` one pair: the names of its platforms, the lower one first.
- `build([st])` makes parts, points, links, goals and words from the `plan.js` of the station. It draws nothing and hangs no signs: the file of the station does that.
- With `climbs` it also says where the hall is: `hall: [u0, u1, v0, v1]`, metres along and across the station. Without that a brown wall can stand in the hall when the street is drawn too
  ([why](../places/bukitbintang-mrt.md#joined-and-tested-on-30-december-2026)).
- `goals.o0`, `o1` … are the exits in the order of `st.exits`, `starts.o0` … the places where one comes in there. `goals.low0` and `low1` are the platforms.
- Escalators are one part each, with `runs`: 1 up, -1 down. Nobody is led against the steps, and one hears them (`Passage.rolling()`).
- `s.lifts` of such a station is empty: it has none of the usual escalators.
- The part `out` is a way up to the street. Its floor ends 4 m over the hall: from 1.8 m on the game goes on in the street.
- The test is `tests/bukitbintang-walk.test.js`.

### Signs that people understand

Two helpers who knew nothing but the pictures walked Masjid Jamek; what follows is from that and from the tests.

- A sign hangs **at** the turn, 2 to 3 m from the corner, not before it. People turn as soon as a way opens on the side the arrow shows.
- Beside the opening of an escalator hangs one for those who come from behind it. Its way begins on the other side.
- Over the head of an escalator whose way leads around its own opening, the back of the sign starts from there: `[undefined, 'e1']`.
- Over the escalators of the usual platform a sign hangs at 8 m from the middle. At 9 m one reads it too late.
- One hangs in the raised hall, where the way turns to the stairs of the platforms.
- Over a door with a coloured frame a board is **on the frame**, one on each side (`strip`: how high the ceiling is before it), not hanging behind it.
  At all four places the board for those who come hung there, and nobody could read it. `tests/readable.test.js` looks at every board of the ways
  from where people walk towards it, with what is really drawn.
- Every hanging sign has text on both sides. None hangs in front of another one within 6 m, and none where the camera goes through.
- The pieces of the way get their signs by themselves: at both ends, and every 38 m.

## Better in the whole game

- **Signs hang from something.** The rods of hanging boards ended in the air or went through the roof. Now each ends at what is above it, at all 175
  stations (3,540 boards looked at). Over the platforms of raised stations that is the roof that was really drawn (`s.roofAt`, from pull request 23), elsewhere
  the ceiling. The file of a station has nothing to say for it.
- **No slits in the stairs.** Beside every escalator to the street one looked down on the road through a gap of 5 cm (`tests/slits.test.js`).
- **The arrow leads on, never back.** Whoever stood beside a stall, a travelator or a column was sent back to the beginning of that piece, up to
  40 m, because the arrow could not see the next corner. Now it leads to the middle of the way and on.
- **Who runs and jumps on stairs stays between the steps and the ceiling**, at all stations, also at 20 pictures a second. Before, one came out below the steps
  on the way up, and on top of the ceiling on the way down: into the street, or falling for ever. `Travel.after()` calls `jumping()` in `src/world/solids.js`.
  The right place for it would be `Player.walk()`, but the avatar belongs to B.
- **Small arrows lie on the steps.** They were up to 0.8 m below them on stairs.
- **On a small phone nothing covers the button "Map"** while the lesson is on (320 x 568, 360 x 560, 568 x 320).
- **No place between two rooms.** The rooms of two pieces met in a line, and for one picture somebody could be in neither of them.
- **The names of all stations fit on narrow phones.** At 320 pixels 39 names were cut at the top left, held sideways 48.
- No bench stands where people come up the stairs to a platform.
- A building of the map can be cut open, on the ground, raised, and across the edge of a map tile.
- `travelator`, `gates` and `sides` in `src/stations/parts.js`. `gates` can have the colour of the line, for the looks of the lines.

## Simplified

- **Pasar Seni:** the arm of the hall is shorter than the real one, because the map has the two stations closer to each other.
- **KL Sentral:** in reality one comes from the street to the walkway without passing a gate. In the game exits A and B lead into the paid hall first. The real
  passage bends twice below the towers, ours is straight. Nobody has measured the main hall. The gates of the real LRT are above its platforms, in the
  game below them, as at all raised stations.
- KLIA Transit (KT1) and the monorail (MR1) at KL Sentral are still jumps. NU Sentral is not built inside.
- Travelators do not carry anybody.

## Mended after two readings

- The handrail in the middle of wide stairs stops people (issue 34). A wall there made the camera jump up to 2.4 m, so it is `thin` (`src/world/solids.js`): the camera looks past it.
  On both sides of it the guide has a way of its own (`other()` in `passage.js`). `tests/thin.test.js` walks all nine flights up and down.

| What one saw | Why | Now |
| --- | --- | --- |
| Who ran and jumped on stairs came out below the steps or on top of the ceiling | up the stairs the steps rise faster than the jump, down them the ceiling comes down on the head | see above |
| "You have arrived" up to 280 m too early | the way counted as the station it leads to | only in the rooms of the station itself |
| On the escalators beside the stairs the arrow led to the middle, against the side | points only in the middle | it leads straight on in the lane where one is |
| The step of the lesson did not change on the way, "Stay inside the gates" was said outside them, and "Leave Merdeka by exit A" for an exit of Plaza Rakyat | nobody knew on which side of the gates one was | marks, see above |
| The time left was up to 107 s too short, beside the way up to 30 s too long | the rest of the walk was not counted | at most 3 % off the real walk |
| Sky at the lower end of stairs when one looked down from the hall of Plaza Rakyat and the walkway at KL Sentral | the rooms below were only drawn on the piece right behind the stairs | drawn within 11 m of their head |
| 22 boards stayed in front of the camera | they hang more than 40 m from their station | the boards of a way count while one is on it |
| The page stood still for 39 ms at the start | all four ways were worked out in one go | one by one, with a break after each |
| Who took the MRT to go to KL Sentral had only arrived behind the gates of the LRT. A practice trip led in through them and out again | the way counted as "not there yet" up to the hall of the LRT | arrived in the main hall. A practice trip to any station ends in its hall if one comes to it from outside |
| Who only wanted to come to the other station, without a train, was sent over the street. The time left stood still, or counted up to the platform | the planner used the ways on foot only after a ride | over the way, and time and metres up to where one has arrived |
| "Buy a token" behind the gates, to somebody whose trip begins on a platform | only the place counted, not where somebody comes from | it counts where they come from, at every raised station |
| Who walked on to the other station did not hear "Go out through the gate" any more | the lesson knew the gates of one station only | those of both |
| Whom the steps lifted in a jump counted as up to 0.3 m in the air: the camera dipped, the shadow lay too low | the height was counted from the wrong floor | from the step they stand on |

A robot found one more: put from one place straight to the next one, the guide looked for the exit of the first place there, and there was an error at every
picture. A player cannot do that today. Mended all the same.

## Checked

- `npm test`: 985 of 985, `npm run build`. The tests walk all three ways in both directions, with the guide and by the signs alone, from the train
  and from the street, and also from places where nobody should stand. They look for holes in the walls, wrong or hidden signs, corners without a sign,
  arrows that lead back, places between two rooms, and things of the map in the way.
- 49 faults put into the repaired code on purpose, one at a time: a test notices each of them. Five were not noticed at first, and two more showed code that was not needed.
- Once with a script, at all 175 stations: 1,812 walks with the guide (all arrive since issue 33, see [guide.md](guide.md)), 3,540 hanging boards, 1,052 stairs.
- Played in the game with the repairs, by a robot that presses the game's own keys and follows the guide: all 18 changes on foot or by a jump at Masjid Jamek, Pasar Seni,
  Merdeka and KL Sentral, some with a finger on 320 x 568; six times "Skip the walk", with the guide and without; nine trips with the lesson on, four of them to the other
  station itself. All of them end in the right train or in the right hall, without an error in the console.
- The same robot in the middle of every piece at KL Sentral and Pasar Seni, asking the guide only there: 32 of 32 trips end in the right train. From each of these pieces one gets
  away with the map, and everything is as usual there.
- Looked at in the game: all three ways in both directions, by day and by night, on "high" and "lowest", from inside and from the street. The screen of a
  phone with the guide on, 320 x 568 and 390 x 844, and with the lesson on, also held sideways.
- Work per picture beside the ways on "lowest", before the repairs: 0.02 to 0.14 ms more on this PC (0.4 to 0.5 ms before), 6 more things to draw at KL Sentral. The longest
  piece of work while the rooms are made: 2.3 ms (1.2 ms before).

## Not checked

- A real phone, Safari, Firefox, a simple graphics chip. `npm run check:devices`: the long test comes after this.
- Nobody who knows the real places has walked there.

## Open

- Titiwangsa itself: its hall, its two ways and their look (job 7). Two raised stations, two below ground, platforms one above the other (job 7a). The monorail and KLIA Transit at KL Sentral through NU Sentral.
