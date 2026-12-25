# The avatar (job 9a): notes of B5, 25 December 2026

Branch `avatar`. The owner said "One is enough": one avatar for everybody, no choice in the game, no menu. **The owner has not chosen yet**
which of three drafts it is. All three are in the branch, so that he can choose. After the answer the other two are taken out of the code
(see "What happens after the choice").

## What is built

A new body for the player, in one piece. The crowd (`people.js`) keeps its old dolls, they are not touched and are still off
(`people` and `cars` are 0).

- **One skinned mesh.** The skin bends at neck, shoulders, elbows, wrists, fingers, hips, knees and ankles. Every corner knows two bones
  and how much it follows the second one. One drawing, 27 bones.
- **Looks:** hands with four fingers and a thumb, a face with nose, lips, eyes, brows and ears, hair with a shape, clothes with collar, hem and
  cuffs, shoes with soles, and things people carry (backpack, bag, camera).
- **Three drafts** (`LOOKS` in `src/life/avatar-dress.js`):
  A **student**, a young man with headphones, a teal hooded jacket, a backpack.
  B **office**, a woman with a headscarf, a long white blouse, a card on a ribbon, a bag in the hand.
  C **traveller**, an older man in a batik shirt with a camera on a strap and glasses.
- **Movement** (`src/life/rig.js`, all worked out on the processor, about 2 microseconds for one update on the Mac):
  - the feet roll heel to toe, hips and shoulders turn against each other, arms swing against the legs;
  - standing: the feet are a little apart with the toes a little out, the weight is on one leg (the hips go over it and tilt, the shoulders tilt
    the other way, the other knee is bent and forward) and changes legs every 5 to 15 seconds; the arms hang close with the elbows a little bent
    and the palms inwards; the head looks around; after 5 seconds of standing still the phone comes out (12 s out of every 22 s), never while
    walking, in the air or in a moving train;
  - running, jumping (arms up, one knee up), landing (sinks and comes up), stairs (knee comes up higher, leans forward);
  - sitting: the hands lie on the thighs, the feet stand flat on the floor;
  - in a train that moves, the avatar works out from its own motion that the floor goes faster than the feet: legs wide apart, a hand holds on
    above (a bar along the way the train goes, the fingers close round it), the body leans into braking and starting. It lets go when the train
    stops. A walking person on a train holds on too, and the hand slides on the rail.

## Files

| File | What |
| --- | --- |
| `src/life/rig.js` | The skeleton: 27 bones, angles, grip, phone, lap, stairs, the arm IK (`reach()`), the matrices for the graphics chip |
| `src/life/avatar-shape.js` | `Mesh.tube()`: the tool that makes every part (rings, sides, which bones a corner follows). Head, face, hands, feet |
| `src/life/avatar-dress.js` | Clothes, shoes, hair, bags, the phone, and the three drafts (`LOOKS`) |
| `src/life/avatar.js` | `Avatar`: the mesh, the materials (`avatarMaterials`), the shadow, `draw()` |
| `src/life/people.js` | The materials of the crowd are made only when a crowd asks (lazy), so nobody pays for them with `people: 0` |
| `src/life/player.js` | Class `Player` uses `Avatar`. `?avatar=student\|office\|traveller` picks a draft. **Temporary**, gone after the choice |
| `dev/avatar.html`, `dev/avatar.js` | A viewer: `http://localhost:5173/dev/avatar.html` (`?plain` for the weak level). Poses, views, a sheet of pictures |
| `tests/avatar.test.js` | 25 tests: skeleton, triangles and size per look and level, feet on the ground, standing for a minute (both soles, weight on one leg), arms close, lips 4 mm at most, the tudung over the sleeves, no belt and a moustache on C, a loose fist when running, sitting, train grip, phone, rail, no NaN in 4000 random frames |

No model file: the body is made in code when the game starts (0.5 to 1.5 ms on the Mac for one look). The buffers are about 100 KB (the
limit is 150 KB), 45 KB on `low` and `lowest`.

## Round of 25 December (the owner's list: the body looked stiff)

Four things for all three looks, after the first drafts went to the owner:

1. **Shoulders.** The neck runs into a slope (about 30 degrees), the shoulder is round (`CAP` in `avatar-dress.js`) and the arm begins under it.
   The tops of shirts follow the arm halfway at the tip of the shoulder (`shoulders()` there), so a shoulder rises with the arm. Outside to
   outside with sleeves, measured on the mesh: A 0.445 m, C 0.455 m (men, about 0.45), B 0.400 m (woman). The width is one number per look,
   `fig.arm` (1 is a man); the skeleton takes it too: `new Rig(arm)`, and `ARM_Z` in `rig.js` holds the sideways place of shoulder, elbow, wrist
   and thumb of a man. The phone, the bag and the hands follow it.
2. **Standing** (`rig.js`, `update()` and `leg()`): see "Movement" above. The leg that carries no weight is bent so that its foot still reaches
   the floor under the lowered hip (a test checks that both soles stay on the floor for a long time of standing). Feet are flat when standing.
3. **Mouth.** Two lips that overlap (no gap, so no pale outline), a little darker and redder than the skin. They lie on the face and follow its
   curve (`faceX()`), stand out 3.1 to 4.0 mm (a test checks 4.5 mm at most, on both levels), get thinner towards the corners, and their shading
   leans towards the skin (`soft` in `Mesh.tube()`), so that the sun from above does not light a top edge. At 4 mm and more they looked like a
   shelf in the sun and the face looked angry.
   **Brows** (painted, `faceOf()` in `avatar.js`): thinner by a third, 1 cm higher, with an arch (highest over the eye, falling to the temple).
   The face opening of the headscarf (B) was lifted so that the brows show; the lines on the forehead of C start higher.
4. **Head.** The crown is round (`dome()` and `cap()` in `avatar-dress.js`): hair is an egg a little larger than the skull, the headscarf of B
   is round too. The student's hair is thicker.

## Round 2 (25 December, evening: the owner said "keep tuning"; small points seen from close by)

All three looks are still there, the owner has not chosen.

- **A, the hood.** The rim of the hood fits round the neck (it was 1 to 2 cm away, so one could look through the gap), and the edges of its
  opening run from low on the chest up to the neck (`gap()` in the build of A), so that nothing hangs in the air. The ribbed collar is closer to
  the neck. Seen from the front at some angles, the edge of the hood is a thin line (it has no thickness).
- **B, the tudung.** One round, loose cloth: full at the back of the head (`room()`, more than before, and a back that hangs from the crown and
  does not go in to the neck, `nape()`), closed round the neck (no hole under the chin), and down over the shoulders like a cape: it is wider than
  the sleeves, so that no white shoulder shows beside the neck (a test checks 6 mm more than the sleeve). The hem is a soft point, lowest in
  front (1.20 m), a little higher at the back, highest at the sides (1.30 m), made by `floor` in `Mesh.tube()`. A few soft folds on the shoulders
  and the chest (`dent` with negative numbers; not on `plain`, where a few sides could not show them). 32 sides on strong devices (a smoother
  edge round the face), 24 as before on `plain`. The pass on its ribbon hangs from under the hem. Skin showed through the crown when the
  middles of the rings moved too fast (the rings lean, see `room()`): `room()` now dies away slowly.
- **C, the traveller.** The batik shirt hangs loose from the chest (`loose` in `shirt()`), and the belt is gone (it showed through the shirt).
  New batik, painted in `manDress()` in `avatar.js`: flowers with five petals and leaves in gold and olive on dark brown, 13 cm high, with room
  between them, going round the shirt (and the same on both sides of the middle, as on a real shirt). **A moustache**: a little shape of grey
  hair over the lip (`moustache()` in `avatar-dress.js`, 3 to 6 mm out from the face, shaped like the lips), about 110 triangles on strong devices;
  on `plain` it is only painted, with a shape now (thick in the middle, thin and low at the corners).
- **All three, from 2 m** (`m2`, `m2s`, `m2f` in the viewer): faces, hands, shoes standing, walking, running. What looked like a doll: the hands
  when running. They are loose fists now (`curl` in `Rig.arm()`). The rest looked right from 2 m: faces calm, shoes plain but fine.

## Limits

| | Limit | Now |
| --- | --- | --- |
| Triangles, strong devices | 6,000 | A 5,532, B 5,342, C 4,948 |
| Triangles, `low` and `lowest` (`plain`) | 3,000 | A 2,353, B 2,289, C 2,051 |
| Drawings | 1 | 1 (and one for the shadow, as before) |
| Height, radius | 1.75 m, 0.32 m | 1.77 m highest point, 0.30 m widest (the backpack of A; a test checks it) |
| Uniforms for the bones | | 81 of the 128 vectors that WebGL 1 must give (a test checks `<= 96`) |
| New lists or objects at every picture | none | none: the update uses numbers only (a test runs 4000 frames and checks for NaN) |

## What was checked

- `npm test`: 198 pass (173 before, 25 new). `npm run build` passes.
- Pictures from the viewer, all three looks, strong and `plain` level: front, back, side, three quarters, face from the front and the side,
  hands, feet, hips; standing, walking, running, jumping, stairs up and down, sitting, standing in a moving train (with a strap), braking,
  starting, with the phone, sitting with the phone. Everything in `check-results/avatar/` (not in git). After the round of 25 December
  (shoulders, stance, mouth, crown): all three looks standing from four sides, walking, running, sitting, in the train, the faces close and
  from the side, the crown from behind, strong level and `plain`, by day (night: standing).
- In the game (`?3d`): the student, by day and by night, at KLCC; and in an MRT Kajang car at night: the hand goes up when the train moves,
  and the hand on the side of the rail takes it when the train code tells where the rail is (see below).
- **Faces in the city** (`?3d&avatar=student|office|traveller`, Jalan Bukit Bintang at 11:00, from the front, 2.5 m away, once in the sun and
  once in the shade of the shop at the corner): all three looked calm, no shelf on the lips, the brows show. One picture of the six:
  `check-results/avatar/faces-11h.jpg` (not in git).
- The weak level (`?plain`) looked at again at the end: walking, running, sitting, stairs, hips and the headscarf.
- **Round 2**: before and after, front, side and back, by day: `check-results/avatar/round2-before-after.jpg`; all three together in the city
  (Jalan Bukit Bintang, 11:00, in the sun, from the front, 4 m): `check-results/avatar/round2-city-after.jpg`; the neck, face and shoulders close
  (viewer, strong level), `plain` and by night (21:00); standing, walking and running from 2 m. All not in git.

## What was NOT checked

- **`npm run check:devices`: not measured.** The Mac was busy with five other sessions. The lead measures it.
- No real old phone or old graphics chip. The 81 vectors fit on paper. Not Safari on the iPhone, not Firefox.
- The game in the in-app browser runs at 1.5 pictures a second (software graphics), so nothing about speed was learned from it.
- The shadow was looked at only by eye. The depth material of the shadow follows the skin (a test checks that it is there and uses the same bones).
- In the game, all three were looked at once by day (11:00, standing); walking and running only in the viewer. By night in the game: only the student (KLCC).
- Photos: I looked at a few in the browser while making the drafts, nothing was copied, no logos, no real person.
- First person (the camera hides the body): not looked at.

## What is not good yet

- The shoes are plain (a sole, a toe, a heel). The white sneakers of A have little contrast to their soles.
- Faces are a little stern. Student hair is a bit blocky. The folds of the tudung of B are soft and few (5 mm), from far away only the shading shows them.
- The shirt of C has no hem that rises at the sides, no pocket flap, and its collar is a flat ring. The moustache is one shape: no single hairs.
- The hood of A seen from the front at some angles: a thin line where its edge is (no thickness, and no inside).
- Close to the face the lips are flat and the mouth is mostly paint. From the distance of the game camera they read as a mouth.
- The edge of the face opening of the headscarf (B) is still a little ragged close up (32 sides now on strong devices; a `window` cut with a rolled edge would be cleaner).
- **Stairs, going up, with the leg high:** the thigh can show a small patch at the hem of a short shirt (C). Walking, running and sitting are clean.
  The lower sides of a shirt ride on the thighs a little, that is what keeps them clean; a real cloth would do better.
- Going down stairs uses the walk. There is no special gait.
- Standing in a train, the hand holds a place in the air in the middle of the car if the train code does not tell where the rail is (below).
- A backpack may go through the back of a seat when somebody sits (A only; not looked at in a train seat).

## Needed from the shared code

Two things, both small. Nothing in the game breaks without them.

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

   `Player.place()` clears both when somebody leaves the train. The poles beside the doors are not used (the hand goes to the rail over the aisle).

## The three looks, and where to find them again

The owner chose **C, the traveller in the batik shirt** (25 December 2026). A (the student with the hood and the backpack) and B (the office
worker with the tudung) were deleted from the code. The last commit that has **all three** is `835a39b` ("Avatar round 2", on the branch
`avatar`; `c1fba2c` is the one before round 2). To bring one back:

```bash
git show 835a39b:src/life/avatar-dress.js   # the looks (LOOKS.student, LOOKS.office, LOOKS.traveller) and their pieces
git show 835a39b:src/life/avatar.js         # the painted details: youngDress(), womanDress(), uStyle
git checkout 835a39b -- dev/avatar.js tests/avatar.test.js   # the viewer and the tests that know the three
```

## What happens after the choice (done on 25 December 2026, see the next section)

When the lead brings the answer (A, B, C or something from one into another):

1. Keep one look in `LOOKS`; delete the other two and what only they need (`youngDress`, `womanDress`, `manDress`, `faceOf` variants, the `uStyle`
   switch in `avatarMaterials` and its painted details).
2. Take `?avatar=` out of `Player`.
3. `tests/avatar.test.js` loops over `LOOKS`; it keeps working with one look.
4. Polish the one that stays: face, hair, shoes, hands. Look from all sides and close to the face. Then the sheet with before and after.

## How to look

```bash
npm run dev:still   # port 5180, does not reload; or npm run dev on 5173
```

Open `/dev/avatar.html` (add `?plain` for the weak level). In the console: `await avatarView.sheet({ who: ['student','office','traveller'],
rows: [{ view: 'front', pose: 'stand' }, { view: 'face', pose: 'stand' }], hours: 11, w: 300, h: 420 })` gives a picture as a data URL. Views are
in `VIEWS`, poses in `POSES` and `PLAY` (`train`, `brake`, `start`, `phone`, `up`, `down`). The saving of the picture into a file
(`avatarView.save`) needs a small server step that is not in the repository; take the data URL and write it yourself.
