# The avatar (job 9a): notes of B5, 25 December 2026

Branch `avatar`. The owner said "One is enough": one avatar for everybody, no choice in the game, no menu. He chose **the traveller**:
an older man in a batik shirt, with glasses, a moustache, grey hair, a camera on a strap and a watch. The other two drafts (A a student
with a hood and a backpack, B an office worker with a tudung) are deleted from the code. `?avatar=` is gone from `Player`.

**Where the other two are.** The last commit that has all three looks is `835a39b` ("Avatar round 2"); `c1fba2c` is the one before it.

```bash
git show 835a39b:src/life/avatar-dress.js   # LOOKS.student, LOOKS.office, LOOKS.traveller and their pieces
git show 835a39b:src/life/avatar.js         # the painted details: youngDress(), womanDress(), uStyle
git checkout 835a39b -- dev/avatar.js tests/avatar.test.js   # the viewer and the tests that know the three
```

## What is built

A new body for the player, in one piece. The crowd (`people.js`) keeps its old dolls, they are not touched and are still off
(`people` and `cars` are 0). The viewer shows one of them as "before".

- **One skinned mesh.** The skin bends at neck, shoulders, elbows, wrists, fingers, hips, knees and ankles. Every corner knows two bones
  and how much it follows the second one. One drawing, 27 bones.
- **The traveller** (`LOOKS.traveller` in `src/life/avatar-dress.js`): hands with four fingers and a thumb, a face with nose, lips, eyes, brows,
  ears and a moustache, hair with a shape, glasses, a batik shirt, khaki trousers, brown shoes with a pale sole, a watch on the left wrist, a camera
  on a strap.
- **Movement** (`src/life/rig.js`, all worked out on the processor):
  - a shoe that stands stays where it is and rolls from the heel to the toes, see [his walk](#his-walk-29-december-2026); hips and shoulders turn against each other, arms swing against the legs;
  - standing: the feet are a little apart with the toes a little out, the weight is on one leg (the hips go over it and tilt, the shoulders tilt
    the other way, the other knee is bent and forward) and changes legs every 5 to 15 seconds; the arms hang close with the elbows a little bent
    and the palms inwards; the head looks around; after 5 seconds of standing still the phone comes out (12 s out of every 22 s), never while
    walking, in the air or in a moving train;
  - running (the hands are loose fists), jumping (arms up, one knee up), landing (sinks and comes up);
  - stairs: each foot goes to a step on which it fits, the knees do what that needs, and the body leans forward on the way up;
  - sitting: the hands lie on the thighs, the feet stand flat on the floor;
  - in a train that moves, the avatar works out from its own motion that the floor goes faster than the feet: legs wide apart, a hand holds on
    (a strap, a pole or the rail above, the fingers close round it; [which of them](#how-tall-he-looks) depends on his size), the body leans into
    braking and starting. It lets go when the train stops. Whoever reaches the rail holds on while walking too, and the hand slides on it.

## The shirt

The shirt is seen from behind all the time, so most of the work is there. All in `src/life/avatar-dress.js` (`shirt()`, `sleeves()`, `collar()`)
and `src/life/avatar.js` (`outfit()`, the batik).

- **Shape.** It hangs loose from the chest, no belt. The hem is lowest in front and behind and 6 cm higher at the sides, and on strong devices
  there is a short slit in each side seam (`curve` and `slit` in `shirt()`, made with `floor` in `Mesh.tube()`). A few soft folds, 5 mm
  (`folds`, `dent` with negative numbers). 32 sides on strong devices, 18 on the weak level.
- **Collar.** A band round the neck and a part that folds over it, a little wider at the bottom, open in a V in front (`collar()`).
- **Sleeves.** Short, 13 mm wider at the end than the arm, with a turned hem (a short band, a little thicker). The cuff stitches are painted.
- **The print.** Flowers of several sizes with five, six or eight petals, on winding stems with leaves, buds of three and fine cream dots, on
  dark brown. Drawn into a picture by `src/life/batik.js`, see [From near](#from-near-issue-42-27-december-2026).
  The slots are all used, so the part that a vertex belongs to is added to the slot number: `SLEEVE` (+12) and `COLLAR` (+24) in
  `avatar-shape.js`. The shader takes the colour with `mod 12` and the part with `floor(slot / 12)`.
- **Painted:** the open neck, the placket with two lines of stitches and the buttons (on strong devices they are shapes, too), a pocket, the seam of the yoke
  across the back, the side seams, the stitches of the sleeve hem and of the collar.

## The person

- **Face** (`head()` in `avatar-shape.js`, `faceOf()` in `avatar.js`): a gentle smile (the corners of the mouth are 3 mm higher, in the lips and
  in the painted mouth line: `face.smile`, `sm`), an upper lip with a bow (nine places along each lip), a light in the eyes, thin brows, lines on the
  forehead and from the nose to the mouth, bags under the eyes, a little stubble.
- **Moustache:** grey, two halves, 3 to 6 mm out from the face, low at the corners (`moustache()`, about 170 triangles). The hairs and the
  ragged edge are painted. On the weak level all of it is painted.
- **Glasses:** rounded rectangles with a frame of 2 mm (`glasses()`). Not on the weak level (the eyes and brows are painted there).
- **Hair:** grey, more on top, brushed forward and to one side (`sweep` in `dome()`); thin on the crown (a little scalp shows); at its lower edge it
  ends in single ends on the skin (in the shader, so there is no hard line like a cap).
- **Watch:** a dark strap and a round silver case on the back of the left wrist (`watch()`; not on the weak level).
- **Shoes:** brown, with a pale thick sole and laces (the laces are not on the weak level).

## How tall he looks

The owner in the night to 27 December 2026, after a walk through the MRT station Bukit Bintang: "mrt station is good, but the size, is the avatar very tall?" The choice was a smaller man (A) or
the camera further back (B). The answer: **"A, but the station should be more bigger right?"** Then the owner heard that the station has its real size, and answered:
**"no i think the ratio on the station should be bigger than a human"**.

So two numbers say how big he is, both in `src/life/avatar-dress.js`:

| Number | Now | What it says |
| --- | --- | --- |
| `tall` in `LOOKS.traveller` | 1.69 m, before 1.77 m | How tall he is as a man. The average young man in Malaysia is about 1.69 m ([NCD-RisC, numbers of 2019](https://geofactbook.com/countries/malaysia/average-height); the survey of the ministry was not found). For such a man are the walls and ceilings that stop him (`TALL`) |
| `RATIO` | 1.2 | So many times as big as in real life everything is beside him: stations, trains, streets and houses |

**Do not set `RATIO` back to 1 because the station has its real size.** The owner knows that, and wants it bigger beside the avatar all the same.

**How it is done.** Stations, trains and streets keep the metres of the map: a platform 1.2 times as long would not fit its train, its tunnel and its street any more. So he is drawn 1.2 times
smaller, 1.41 m in the metres of the world, and the camera behind him is 1.2 times closer and lower. In the picture he is as big as before, and all the rest is 1.2 times as big. He walks as fast as
before, so every way takes as long as before.

How many times as high as he is something is:

| | With 1.77 m | With 1.69 m | Now | In a real photo |
| --- | --- | --- | --- | --- |
| Ceiling of the hall, 3.5 m | 2.0 | 2.1 | **2.5** | 1.8 (a man at the foot of Pintu D) |
| Ceiling over the platforms, 3.4 m | 1.9 | 2.0 | **2.4** | not measured |
| Doorway of a train, 1.9 m | 1.1 | 1.1 | **1.3** | not measured |

The owner saw pictures of the old size, of 1.2 and of 1.4 beside each other, and **chose 1.2** (27 December 2026). With 1.4, which was only tried, he looks like a child beside the gates, the
seats and the doors, and he reaches no strap.

**What goes with it**, for whoever changes the number:

- All shapes, bones and steps are still made for a man of 1.77 m (`BUILT` in `rig.js`). Only what stands in the world is measured in his size, and at the very end the skeleton makes all of him
  smaller (`SIZE`). The viewer `dev/avatar.html` shows him with 1.69 m.
- **The camera** (`Follow` in `player.js`): the heights and distances it is told, such as `max` of a room or `far`, are meant for real life. It divides them by `RATIO` itself.
- **It looks over ticket machines.** So low, their walls (1.8 m) stopped it: behind the gates of all stations above the ground it jumped 0.8 m closer. Now it rises over them before it gets there,
  `hurdle()` in `src/world/solids.js`, for the walls that a station names in `tools.low`.
- **In a train** the rail over the aisle (1.84 m) is too high for him. He takes the nearest strap or the nearest pole with the hand on that side, `holdsOf()` in `src/transit/cars.js` says where they
  are. While he walks he lets go, and where he reaches nothing he stands with his legs further apart. The trains of the Ampang and Sri Petaling Lines and KLIA Transit have no straps, only
  poles. A man of 1.77 or 1.69 m takes the rail as before; if his arm is a little too short, the shoulder goes up, 7 cm at most (`SHRUG`).
- **On a seat** (0.43 m high, as before) his thighs slope down, so that his feet stand flat on the floor.
- With shorter legs he makes shorter steps, and more of them (`rate()` in `gait.js`).
- Through his eyes (key V) one looks from 1.30 m, before from 1.56 m. So everything is bigger there, too.
- The people of the crowd have the same ratio when they come back (`pose()` in `people.js`), and the dark spots under their feet.
- Found on the way and mended: the rooms of the stations on the ground said that the roof over their stairs begins with the first step. It begins 0.7 m later (`stairRoofFrom()` in
  `src/transit/rooms.js`). There the camera jumped by 0.3 m, at Hang Tuah (AG9) and Chan Sow Lin (AG11).

## His walk (29 December 2026)

The owner said "Fix the feet first". Before, his legs swung like a pendulum: the shoe that stood slid over the ground, 1.2 m a second when he walked, and on a stair both shoes hovered over the steps for most of the time.
**Now each shoe has a place of its own in the city.** It comes down there and stays, the body goes over it, and then it goes through the air to its next place.

- `src/life/gait.js` is the rhythm: how many steps a second at which speed, for how much of the time a foot stands, how heel and toes go, how high a foot is in the air, how the hips go up and down. The numbers are about those
  of people of his size. It knows nothing of the ground.
- `src/life/soles.js` knows the two places. When a shoe leaves the ground, it works out where the body will be when it lands, also when he starts, stops or turns (`toX`, `toZ`, `grip`: the speed that the player wants, and how
  soon he gets it). It looks there at the ground that one sees: on a stair for a step on which the shoe fits, at a kerb for the higher or the lower side, and for edges on the way that the shoe has to get over.
  It also knows the floor one step ahead (`Way`): so the steps are short from before a stair until behind it. And it says how high the body goes: softly from print to print (`weight()`), not along the slope of the floor.
- `legs()` in `src/life/rig.js` puts each leg between its hip and its shoe. The hips come down as far as the longer way needs, a little before the shoe lands, and softly up again.
- `gait()` in `src/life/player.js` lets the steps go on. On a stair it takes the rhythm in which every step of his gets over a whole number of steps: two at a time when he walks, three when he runs. He is as quick as before.
- `src/life/darkspots.js` lays a small dark spot under each shoe, at the height of the step that it stands on. The wide one is only there where the ground has no steps: it is one flat piece, and the next step cut it.
- One hears a step when a shoe touches the ground (`touches()` in `gait.js`).

What is a step stands nowhere: `src/world/underfoot.js` finds it in what a station, a street or a landmark has drawn near a sloped floor. The file only has to tell that floor (`t.floor`).
In a train and in the viewer nothing is asked of the ground: there he walks in the same way on a level floor. Standing and sitting in a train are as before.

| Measured on made-up ground, a stair of 17 cm steps | Before | Now |
| --- | --- | --- |
| How far a shoe slides while it stands, with each step straight on | about 45 cm walking and running | 0.3 cm at most, on a stair 0.5 cm, at its ends 0.9 cm |
| His steps walking (1.7 m a second), running (3.7), as fast as he can (7.6) | 87, 120, 143 cm | 72, 125, 173 cm |
| Steps a second | 2.0, 3.1, 5.3 | 2.4, 3.0, 4.4 |
| Pictures in which no shoe touches the ground, running and as fast as he can | 0 and 85 of 100 | 39 and 57 of 100 |
| The same on a stair, walking up and down | 61 and 65 of 100 | 0 and 5 of 100 |
| The same on a stair, running up and down | 89 and 82 of 100 | 28 and 39 of 100 |
| How high the lower shoe is over its step, on average, walking and running | 2 to 3 cm and 4 cm | 0 to 1 cm and 1 to 2 cm |
| How far a shoe is in a step, on average, walking and running | 0.0 to 0.2 cm | 0.0 to 0.2 cm |
| How far a shoe goes into the edge of a kerb of 20 cm, at most, walking and running | 6.6 and 11.0 cm | 5.0 and 2.8 cm |
| How far his shoes are in a wall that he goes on pushing against, walking and running | 10 and 14 cm | 0 |

**The ends of a stair, mended in the same evening.** "0.3 cm at most" was only right on level ground and in the middle of a stair: the ends of the stairs had been left out of the tests of [143](https://github.com/umunero/klang-valley-3d/pull/143), and
a fault went online there. Before the first step down his hips sank deep, as if he squatted, and at the foot of a stair the shoe that stood slid. The reason: the legs felt a stair only when the body was already on it. Now they look one step ahead.
The numbers are from 24 starts for each line, on the same stair:

| Where a stair begins and ends | With 143 | Now |
| --- | --- | --- |
| How high the hips are when they are lowest, walking, before the first step down: on average, at worst (on level ground 66 cm) | 54 and 32 cm | 64 and 58 cm |
| The same, running | 52 and 44 cm | 60 and 53 cm |
| How far a shoe slides while it stands, at most: walking, running, as fast as he can | 5.6, 8.9 and 11.5 cm | 0.9, 0.9 and 0.5 cm |
| How far a shoe goes into a step, at most: walking, running, as fast as he can | 17.8, 25.0 and 33.6 cm | 6.3, 5.6 and 9.3 cm |
| How far the hips jump in one picture, at most: stair up and down, walking | 6.2 and 5.1 cm | 1.1 and 0.6 cm |

In `main` and online since 29 December 2026, 23:37 ([145](https://github.com/umunero/klang-valley-3d/pull/145)). Measured in the real page, walking, at the ends of the stairs at Ampang Park and Maharajalela: with 143 the hips sank to 45 cm at worst and a shoe slid by up to 16.3 cm, now it is 56 cm and 1.6 cm.

**Down the raised stairs of the map, mended on 30 December 2026** ([148](https://github.com/umunero/klang-valley-3d/pull/148)). Since [143](https://github.com/umunero/klang-valley-3d/pull/143) there was one more fault: at 118 of the 361 raised stairs within 4 km of the Petronas Towers he stayed up in the
air when he walked or ran down, up to 11 m high and for up to 23 seconds, while the place where he is went down the stair. The reason: at the head of these stairs the flat joint of the footbridge reaches about a metre over the stair, so the first
step is 45 to 70 cm high. The body goes over such a step, but the feet took it for the end of the floor. They looked for the ground from their own last print, and on a slope every next place is even lower: so they never found it again.
No test saw it, because the made-up stairs of the tests and those of the stations have no such step.

- Every search for the ground begins at the floor that carries the body now, and goes on and back from there (`look()` in `soles.js`). Downwards it takes steps as high as the body does.
- A foot that would stand more than 30 cm higher or lower than the body goes there takes the floor of the body, if there is one at its place (`beside()`).
- A floor that is too high for a step is a wall (`onto()`). Before, one foot climbed up when he walked against the side of a low ramp, whose inside is solid. And a deep step behind a railing does not count.

| In the real streets, tiles within 4 km. His hips are "wrong" under 30 cm and over 110 cm above his floor | Before | Now |
| --- | --- | --- |
| Walks down 361 raised stairs, walking and running, three starts each: wrong for more than half a second | 432 of 2,232 | 4 of 2,232 |
| The longest of these times | 23 s | 0.8 s |
| Straight at 1,156 low sides of ramps and stairs: wrong for more than half a second | 748 | 0 |

Up the same stairs it is 11 of 2,232, before 17. On level ground, ramps, kerbs and made-up stairs all numbers of the tests stay the same, and it asks for the ground as often as before. Two new tests in `tests/feet.test.js` hold it; both fail with the code before.

**Inside the stations** he has the same walk as before. That was tried with real legs and shoes in the 34 tests that walk through stations (12 million pictures): it differs in 1 of 230 of them, by a few centimetres on stairs, about as often better as worse. In the mall at -4092, 4380
he stood 60 cm too high for half a minute before, now for a fifth of a second. A first try of the mend was worse there: the feet climbed on to things that are 50 cm high, and found a way behind railings. A third new test holds that.

It costs 7 to 10 microseconds a picture in the cloud, before 4 to 8, and makes no new lists or objects. It asks for the ground less often than before, 0.6 to 2.7 times a picture and not 4 times. Tried with 12, 20, 30, 60 and 120
pictures a second and with an uneven rhythm. `tests/feet.test.js` looks at all this without pictures.

What stays:

- When he turns on a stair, the shoe that stands can move by up to 5 cm in one picture, and a shoe can be deep in a step for a fifth of a second: up to 17 cm walking, and up to 38 cm when he runs down and turns right round. With 143 it was 8 cm, and 52 and 47 cm.
- For a moment the edge of a shoe can still be in a step: at most 4 cm walking and running on stairs and escalators (more than 3 cm in about 1 of 100 pictures), 6 cm at their ends, and up to 9 cm as fast as he can.
- At the foot of a real stair he still dips by about 10 cm now and then, in 2 of 42 starts. On the made-up stair of the tests he does not. Why is not known yet.
- The leader looked at it once more, in the running city (30 December 2026): down all 164 raised stairs from -3000 to 3000 in both directions, walking and running, his hips are never wrong for more than half a second in 278 ways. With the walk
  of 143 and 145 it was 27 of 74 ways down 40 of these stairs. The leader's own checks of that walk had only looked whether he sinks, not whether he stays up. On the online page he walks on the steps, too, on "medium" and on "lowest".
- The high step at the head of many raised stairs of the map is in the streets, not in the walk: at 161 of those 361 stairs it is more than 45 cm. He goes down it with one deep bend of the knees. With the [corners of footbridges](corners.md) there are fewer than half
  as many: [what is left](ends.md#what-is-left).
- When he comes to a wall or a rail, a shoe is in it for about half a second, up to 30 cm deep. When he goes on pushing, it is not.
- At a walk he goes up and down by 8.6 cm (as a man of 1.77 m). Real people do so by about 7 to 8 cm with such long steps. That is worked out from the length of their legs, not looked up.
- He goes up a stair as quickly as on level ground, so he takes two steps at a time also when he walks. Slower would look more like a real person, but it would change how one plays: a question for the owner.
- Nobody has seen it on a real phone yet, and how smooth it is cannot be measured in the cloud.

## Files

| File | What |
| --- | --- |
| `src/life/rig.js` | The skeleton: 27 bones, angles, grip, phone, lap, the legs between the hips and the shoes (`legs()`, `leg()`), the arm IK (`reach()`), the matrices for the graphics chip |
| `src/life/gait.js` | The rhythm of the legs: steps a second, how long a foot stands, how it rolls and how high it goes |
| `src/life/soles.js` | `Soles`: where the two feet stand in the city and where they go next, on level ground, stairs, kerbs and slopes |
| `src/life/darkspots.js` | The soft dark spots on the ground: a wide one under everybody, and a small one under each shoe of the player |
| `src/life/avatar-shape.js` | `Mesh.tube()`: the tool that makes every part (rings, sides, which bones a corner follows). Head, face, hands, feet |
| `src/life/avatar-dress.js` | Clothes, shoes, hair, glasses, watch, the phone, and the traveller (`LOOKS.traveller`) |
| `src/life/avatar.js` | `Avatar`: the mesh, the materials (`avatarMaterials`), the painted details (`faceOf()`, `outfit()`), the shadow, `draw()` |
| `src/life/batik.js` | The picture of the print |
| `src/life/people.js` | The materials of the crowd are made only when a crowd asks (lazy), so nobody pays for them with `people: 0` |
| `src/life/player.js` | Class `Player` uses `Avatar` with `LOOKS.traveller` |
| `dev/avatar.html`, `dev/avatar.js` | A viewer: `http://localhost:5173/dev/avatar.html` (`?plain` for the weak level). Poses, views, a sheet or a grid of pictures |
| `tests/avatar.test.js` | 34 tests: skeleton, triangles and size per level, no corner without a direction, the hem higher at the sides, feet on the ground, standing for a minute (both soles, weight on one leg), arms close, lips 4 mm at most, no belt and a moustache, a loose fist when running, shorter steps on a stair down, sitting, train grip, phone, rail, strap, pole or nothing, the hand takes the short way round and does not jump, a slope is not a stair, no tremble in a fast train when the step of the game is given, a step into a car is not a train, no NaN in 4000 random frames |
| `tests/feet.test.js` | 19 tests: shoes on the paving, the kerbs, the bridges and the stairs that are drawn, and before a wall; a shoe that stands does not slide, the body does not jerk, the ends of a stair, turning on a stair in any direction, steps as long and as quick as those of people, whole steps on a stair, the sound and the dark spots of the shoes, the walk in a train |

No model file: the body is made in code when the game starts (0.5 to 1.5 ms on the Mac). The buffers are 108 KB (the limit is 150 KB),
46 KB on `low` and `lowest`.

## Limits

| | Limit | Now |
| --- | --- | --- |
| Triangles, strong devices | 6,000 | 5,944 |
| Triangles, `low` and `lowest` (`plain`) | 3,000 | 2,359 |
| Drawings | 1 | 1 (and one for the shadow, as before) |
| Height, radius | 1.78 m, 0.32 m | 1.77 m highest point, 0.25 m widest (a test checks it). In the game he is smaller, see [above](#how-tall-he-looks) |
| Uniforms for the bones | | 81 of the 128 vectors that WebGL 1 must give (a test checks `<= 96`) |
| New lists or objects at every picture | none | none: the update uses numbers only (a test runs 4000 frames and checks for NaN) |

The strong level has about 50 triangles left. A watch, laces, glasses and the moustache are only on the strong level.

## What was checked

- `npm test` and `npm run build` pass (numbers at the end of the pull request).
- **The viewer** (strong level and `plain`, by day and by night, front, back, side, three quarters, 2 m, face, hands, feet, hips, the side seam at the
  hem): standing, walking, running, jumping, stairs up and down at four places in the step, sitting, standing in a moving train with a strap, braking,
  starting, with the phone, sitting with the phone. The pictures are in `check-results/avatar/` (not in git); the last sheet is `final-sheet.jpg`
  (before and after: from behind, front and side, walking, on stairs, in a train, and eight pictures from the game).
- **In the game** (`?3d`, Bukit Bintang): the street by day and by night; the ticket hall of the MRT station; the platform; climbing the stairs
  and going down the stairs of an exit (the shirt, the watch); standing in a car at a platform; **holding on in a car that moves** (with the last commit
  of the pull request in place: the right hand goes up to the rail over the aisle); **sitting on a seat of a real car**, seen from the aisle (the
  hands on the lap, the shirt, the watch and the camera on its strap are right); on `lowest` by day and by night; **first person**: no body is
  seen, also when one looks down, so glasses and hair cannot be in the way.
- Faces from 2 m and from 25 cm: calm and friendly, the moustache grey, the lips with a bow. The hem and the slit in walking, running, going up
  and down stairs, sitting: the trousers do not come through the shirt (looked at close from the side seam).

**With `RATIO` 1.2, on 27 December 2026** (in the cloud, the processor draws): all 1,606 tests and `npm run build` pass. In the game at `medium`, before and after beside each other: the MRT
station Bukit Bintang (hall, gates, both platforms, train doors, Pintu A and D from inside, the stair up and down, through his eyes), Hang Tuah and Pasar Seni with the street, a turn behind the
gates of Pasar Seni. In a moving train of the Kajang Line: at a strap, at a pole, with nothing to hold on to, on a seat. The people switched on for a try: as tall as he is. A whole trip with the
lesson from Bukit Bintang to Cochrane at `lowest`, without an error. From 105,660 places and directions at four stations (KG18A, AG9, KJ10, KJ14) something stands between the camera and him
in 313, before in 457.

## What was NOT checked

- **`npm run check:devices`: not measured.** The Mac was busy with five other sessions. The lead measures it.
- No real old phone or old graphics chip. The 81 vectors fit on paper. Not Safari on the iPhone, not Firefox. The print uses `sin`, `pow`,
  `atan` and a hash in the pixel shader; it is a small part of the screen, but on a weak chip it was not timed.
- The game in the in-app browser runs at 1.5 pictures a second (software graphics), so nothing about speed was learned from it. Walking and running
  were looked at in the viewer only, the game only showed standing, climbing and the hold in the train.
- The shadow was looked at only by eye. The depth material of the shadow follows the skin (a test checks that it is there and uses the same bones).
- Sitting was looked at from the aisle only: in a car the camera turns with the view, so I did not get a picture of the front of the sitting man.
  The car, the seat and the hold on the rail were looked at with console helpers (I put the avatar beside a seat and called `sit()`), not by
  walking to a seat with the keys.
- Going down real stairs in the game: the new gait is checked in the viewer (the legs, with the ground going down under the body). On a real
  flight the game camera stands behind the avatar and the edge of the steps hides the legs, so the gait is not seen there. The pitch of the
  camera can not go above the avatar (it stops at -0.08), so I could not look down on the legs from over the stairs.
- In the console, after jumping around with helpers, I saw `Cannot read properties of undefined (reading 'drawRange')` in `World.update`
  (`src/world/world.js` line 235; `grids[...]` has no entry for a far block). Not the avatar. I did not look at it further.
- Photos: I looked at some pictures of batik shirts in the browser to see where the collar, the yoke, the slits and the buttons are. Nothing was
  copied, no logos, no real person, the print is my own.

## From near (issue 42, 27 December 2026)

- **The print** is a picture drawn in code, `src/life/batik.js` (512 × 384, on weak levels 256 × 192; about 60 and 30 ms in the cloud, once). One
  picture goes once round the body, so nothing comes twice there. Sleeves and collar take a part of it; the join is inside the arm and in
  the opening of the collar. It holds how much of each colour, not colours. The painted cells of before are gone, so from behind the flowers
  are in other places; size and colours are about as before.
- **The neck** is open: a V of skin with folded edges, painted (`avatar.js`). Six buttons are real on strong devices.
- **The hair** ends in single ends of different length, painted. **The moustache** has two halves, painted hairs and a ragged edge.
- **The lips** have painted shade and light, and the lower one stands out 4 mm.
- **On real stairs** (KJ14, `node scripts/stair-look.mjs`) the thigh did not come through the shirt; trousers show below the hem and in the side
  slit, as they should (one dot of a few pixels at one moment). The lower edge of the trousers' hips showed as a rim under the hem; it goes in now.
- Triangles: 5,944 on strong devices (56 left), 2,359 on weak ones.
- Pictures from near: `npm run dev:still`, then `node scripts/avatar-near.mjs <name>` (sheets in `check-results/avatar/`).

## What is not good yet

- The open neck is flat paint: no edge of cloth stands off the chest. The band of the collar is dark under the chin.
- The hair has no strands that stand off the head; seen close, the ragged ends look a little like saw teeth.
- Standing in a train, the hand holds a place in the air in the middle of the car if the train code does not tell where the rail is (below).
- In the trains of the Kajang Line one can walk through the pole in the middle of the aisle at the doors. It was so before.

## An independent read (25 December, 14:50)

A second reader (a fresh agent that had not seen these notes) read the whole branch, read-only, and ran small node scripts. No browser, no GPU.

- **Found and fixed** (each with a test that fails without the fix):
  - When a hand took hold of the rail, the twist of the forearm could grow to 5 rad (it went the long way round), so the hand and the watch spun
    on every grab. The twist is now wrapped to the short way (`reach()` in `rig.js`).
  - A train that climbs a slope was read as a stair (3 to 5 degrees of forward lean for a man who stands). While the hand holds on, there is no stair pose.
  - A test line that could not fail (`% 12 < 12`) now takes the slot and the part of the print apart the way the shader does.
- **Two more faults, found by the lead's reader at 14:55, and fixed:**
  - The body trembled in a fast train. The avatar worked out the speed of the floor with its own clock, while the game moved the player by the
    game's step; at 20 m/s one millisecond of difference looks like a push (a random lean of 0.02 to 0.04 rad, peaks of 0.1). Now the game sets
    `player.dt = dt` at the top of `Game.update` (`src/city.js`, one line, in a commit of its own) and `Player.draw(dt = this.dt)` gives it to `avatar.draw(p, dt)`. The clock is used only when no step
    is given (the only callers are `city.js` and the viewer). A step of 0 is clamped by the rig to 1 ms, and a long picture is at most 50 ms (the game clamps it).
  - The arm jerked up when one boarded a standing train: the step from the platform into the car (0.6 m in one picture) counted as a fast floor, so
    the hand went for the rail (grip up to 0.66) and dropped again. Now the floor must go fast for 0.3 s before the hand holds on (`carryT` in
    `rig.js`), and one picture counts for at most 50 m/s.
- **Found by the first reader and NOT fixed:**
  - When the body stands at exactly 90 degrees to the way the train goes, the palm side of the hand can flip by half a turn in one picture
    (the rule that the palm looks to the middle of the body). Seen in a script, not in the game. Rare.
- **Looked at, no defect found:** numbers (about 450,000 pictures with odd input: steps from 0 to a billion seconds, negative speed, teleports: all matrices
  stayed finite); nothing new is made at every picture (`Rig.update`, `Avatar.draw`, `Player.draw`, `Ride.update`); the pixel shader indexes `uColor` only
  with constants and has no loops; the slot and the part of the print are taken apart the same way in the vertex and the pixel shader; both
  materials go through `tune()`; all closed tubes wind outward; 3,673 corners fit a 16-bit index; the hand reaches the rail within 3 cm in 605
  of 606 reachable poses; `src/city.js` is the only place that makes a `Player`.
- **Not covered by the reader:** a real shader compile on a weak GPU, and where the feet are half-way through sitting down.

## Needed from the shared code

Three things, all small. Nothing in the game breaks without them (without the third, the body may lean a little at random in a fast train, as
before). Items 1 and 2 are one commit of their own, and item 3 is the **last commit of the pull request, on its own**, so that the session that owns
`src/city.js` and `src/transit/travel.js` can take them or leave them.

1. **`src/city.js` line 103.** The avatar makes itself plain on weak levels because `shadows` is false there. It is better to say it:

   ```js
   this.player = new Player(scene, this.peopleMaterials, { shadows: quality.shadows, plain: quality.plain, spots: this.spots });
   ```

2. **`src/transit/travel.js`, in `Ride.update`, after `player.speed = v;` (about line 467).** So that the hand finds the real rail and not a place in
   the air. The rail above the aisle is at car side `z = ±0.52`; the body frame has x ahead and z to the right, `this.face` is the body against the car:

   ```js
   // where the rail above is, seen from the body: the avatar holds on with the hand on that side
   const rail = (this.z < 0 ? -0.52 : 0.52) - this.z;
   player.railX = rail * Math.sin(this.face);
   player.railZ = rail * Math.cos(this.face);
   ```

   `Player.place()` clears both when somebody leaves the train. Since 26 December 2026 `reach()` in `travel.js` does this, and says where the nearest strap and the nearest pole are, too.

3. **`src/city.js`, at the top of `Game.update(dt)`.** The step of the game goes to the player, the same one that moves it:

   ```js
   player.dt = dt; // the step of this picture: the avatar works out from it how fast the floor goes
   ```

   `Player.draw()` passes it on to `avatar.draw(p, dt)` (`draw(dt = this.dt)`, so `player.draw(dt)` works too). It is not written as `player.draw(dt)` on
   purpose: the line `player.draw()` has `this.stations?.aside(...)` above it in `weak-phones`, `walks` and `shared-code`, and a change there conflicts.
   Without item 3 the avatar takes the step from the clock and trembles a little in a fast train.

## How to look

```bash
npm run dev:still   # port 5180, does not reload; or npm run dev on 5173
```

Open `/dev/avatar.html` (add `?plain` for the weak level). In the console:

- `await avatarView.sheet({ who: ['old', 'traveller'], rows: [{ view: 'front', pose: 'stand' }, { view: 'face', pose: 'stand' }], hours: 11 })` gives
  a picture as a data URL: one column for each person (`old` is the yellow doll of `main`), one row for each view.
- `await avatarView.grid({ cells: [{ view: 'back', pose: 'walk@1.9' }, { view: 'face', pose: 'stand', h: 21 }], cols: 4 })`: any views of one
  person in a grid; `h` is the hour of the day, `pose@2.2` puts the legs at another place in the step.

Views are in `VIEWS`, poses in `state()` and `PLAY` (`stand`, `walk`, `run`, `sit`, `jump`, `train`, `brake`, `start`, `phone`, `phonesit`, `up`, `down`).
`avatarView.save(name, dataUrl)` writes the picture into a file only if the dev server has a small `POST /__save?name=x.jpg` step, which is not in the
repository: otherwise take the data URL and write it yourself.
