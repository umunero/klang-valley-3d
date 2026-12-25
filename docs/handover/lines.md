# Handover: the look of the Kelana Jaya Line (job 9c, B6)

Branch `lines-kelana-jaya`, session B6, 25 December 2026. It has `shared-code` in it (9d87df2), so the new rules of C are in. Nothing here
was made with Blender. `docs/NEXT.md` and `docs/STATUS.md` are untouched.

## Done

Four files and the shared pieces, all in `src/stations/lines/`:

| File | For | What it has |
| --- | --- | --- |
| `kelanajaya.js` | the whole line (KJ1 to KJ24 and the stations below ground) | the older look: hall, platform, roof, rooms below ground |
| `kelanajaya-new.js` | `codes`: KJ25 to KJ37 (2016) | the newer look: hall, platform, roof. It goes before the line file |
| `kelanajaya-ampang.js` | `codes`: KJ9 | Ampang Park: peach and orange room, white columns with a brown foot |
| `parts.js` | no look (the game does not load it) | the shared pieces: gates, ticket machines, counters, maps, benches, bins, and a roof piece (`shed`) |

`hall.js` has the small change of the lead for all halls: the back of a hanging sign is a quiet grey plate, not a black hole (`quiet()`).

**The older look (KJ1 to KJ24):**

- *Hall:* a floor of cream and slate-blue squares like a chess board (squares twice as large on weak devices), a light ceiling, walls with a blue
  band of louvres under the ceiling and blue frames round the doors. Flap gates with dark bodies and red wings between silver bars. At the end
  walls: a closed customer service cabin with a blue frame and a blue board (a flat window in the wall in halls on the ground), three silver
  ticket machines with red screens, one green card machine, a dark red band over them, a map on a black foot with a red head, a board with
  three steps, and three or four large posters.
- *Platform:* a grey floor, the yellow line, a low wall with a green steel fence on it along the street, steel benches with blue legs, teal bins.
  Name boards are blue with white words (`signs`).
- *Roof:* blue square posts, each with a rafter, a strut and a red rod, under a flat roof of ribs that rises towards the track, with a V over a
  platform between two tracks (the post is in the middle, two beside the stairs). The edge is in the colour of the line.
- *Below the ground (Kampung Baru, Dang Wangi):* grey walls, a dark floor, square white columns, platform doors with black frames and a red line.

**The newer look (KJ25 to KJ37):**

- *Hall:* a pale floor, a grey ceiling, white walls with grey louvres, white and raspberry. Slim steel flap gates with raspberry wings, glass
  at their sides and a black and white zebra crossing before them. A glass pavilion for customer service with a raspberry band, three grey
  kiosks with a green light and a red strip, one card machine, a map in a frame on the wall, large posters on the other wall.
- *Platform:* a light floor, a white low wall with a glass fence, seats for everybody in steel, boards in raspberry.
- *Roof:* white round posts with white arms, a white roof with a raspberry edge.

## Photos used

Only looked at, in the browser, no download, nothing of them is in the game or in the repository. Wikimedia Commons, by category:

- Kelana Jaya (KJ24): concourse (4 pictures), fare gates, platform, exterior. Taman Jaya (KJ20): concourse (2), platform, stairs.
  Universiti, Asia Jaya, Taman Paramount, Taman Bahagia: outside and platform.
- Ampang Park (KJ9), Kampung Baru (KJ11), Dang Wangi (KJ12): concourse, platform, entrance, exit boards.
- SS15, SS18, Putra Heights, Wawasan: concourse, gates, machines, platform level. Lembah Subang, Ara Damansara, Glenmarie: the roofs from the
  train.

## Compared with the photos

Looked at in the game and in the photos from the same side (hall from the end wall, gates from the hall, platform along the track, roof from the street and from the platform), with the
pictures of the photos in mind, not beside each other in one window.

| Shape | Matches | Differs |
| --- | --- | --- |
| Older hall | the cream and slate floor, the blue band at the top of the walls, the silver machines with red screens and the green card machine, the dark red band over them, the white map board with the red head, the cabin with blue frame and board | the floor squares are straight, in the photos they are diagonal; Taman Jaya has terracotta stripes; the photos have blue steel columns in the hall (not built: columns need a place the file cannot know); the counter in the photos is open glass, ours is a cabin |
| Newer hall | white columns' mood, the zebra crossing, the raspberry boards, the glass pavilion with its band, the grey kiosks | the photos have a dark ceiling with round lamps (ours is grey with strips); yellow guiding stripes on the floor; machines in a niche; 8 lanes (the game has 2 lanes and 3 posts) |
| Older platform | blue posts and trusses with red rods, the green fence, the yellow strip, the blue boards | the roof sheets in the photos are corrugated and darker; yellow diamonds on the floor |
| Newer platform and roof | white posts and trusses, a glass fence, red boards | the posts in the photos branch like trees and the roof is translucent; the floor has diamond patterns |
| Roof from the street, newer | a white roof with a raspberry line over a concrete building | **not built:** the big steel canopy with curved wings over the station building (Wawasan, Ara Damansara). It needs supports from the deck and a place for them |
| Below ground | the white or red columns, the black frames of the platform doors, the orange of Ampang Park | the hanging boards there are red (ours are blue like above the ground, there is one colour for both); the entrances are the usual ones; chevrons on the floor; the box with the strip map round a column |

## Numbers

Triangles more than the usual station (`tests/lines.test.js`, the weak devices in brackets; the limits are 5,000 and 1,500):

| Look at | More | More on weak devices |
| --- | --- | --- |
| `kelanajaya.js` at KJ36 | 1,990 | 194 |
| `kelanajaya.js` at KJ21 (island) | 1,802 | 268 |
| `kelanajaya.js` at KJ34 | 1,716 | −322 |
| `kelanajaya.js` at KJ4 (ground) | 1,662 | −132 |
| `kelanajaya.js` at KJ12 (below) | −268 | −268 |
| `kelanajaya-new.js` at KJ36 | 1,136 | 120 |
| `kelanajaya-new.js` at KJ34 | 1,054 | −334 |
| `kelanajaya-ampang.js` at KJ9 | −268 | −268 |

The map of the line (37 stops) is 480 to 520 triangles in a hall, 70 to 100 on weak devices.

The roofs and buildings are not in these numbers (they are in `outer`): with the look the outside has 100 to 570 triangles *less* than the usual one (KJ20 568, KJ4 416, KJ33 352, KJ21 232, KJ31 100).

## Checked

- `npm test` and `npm run build`: see the end of this file, "Second round".
- `tests/linesparts.test.js`: 17 tests, also for the roof, the depth of counters, the maps and the adverts. `tests/lines.test.js` tries each file at one station of each
  kind (the line file at KJ4, KJ9, KJ10, KJ12, KJ13, KJ18, KJ21, KJ34, KJ36, KJ37; the newer file at KJ34, KJ36, KJ37): people get in and out by
  every exit, nothing stands that they walk through.
- In the game (the dev server, `?3d`, a free camera): hall, gates, platform and the roof from the street at KJ20 (two platforms) and KJ21
  (island), at KJ33 (newer), the hall and the platform of KJ4 (ground), the platforms of KJ9 and KJ12 (below ground). By night: hall of KJ20,
  hall and platform of KJ33, KJ4 from the street. On the level "lowest": hall and platform of KJ20.

## Not checked

- `npm run check:devices`: **not measured** (the lead does it). Triangles are counted above, the time is not.
- Phones and old devices, other browsers than Chrome, the lesson inside the new halls. The look was not walked by a person, only by the tests.
- KJ25 to KJ37 other than KJ33; KJ1 to KJ24 other than KJ4, KJ20, KJ21; Kampung Baru by eye (it has the same colours as Dang Wangi).

## Needed from the shared code

1. **`t.roofs` in `shell.roof`:** a list `{ from, to, posts }` like `roofs()` in `stations.js`. Now the roof piece guesses the stretches from
   `t.posts` (posts less than 15 m apart belong together, plus 2 m at each end).
2. **Posts of a roof are not solid** (the usual ones neither): people walk through them. A `t.wall` for each post would do it, but the arrow
   along the platform must then keep clear of them, as it does for `stands`.
3. **A colour for the boards below the ground** apart from the one above it (`signs.back`): the older stations below the ground have red hanging boards and blue ones above.
4. **The depth of the places at the end walls:** they are 2.4 m above the ground and 1.2 m on it (`endsOf` in `turns.js`). `ends` now picks the
   kind of counter that fits, down to a flat `window` of 0.85 m. A hall on the ground could have a deeper place at its widest wall, if C wants a cabin there.
5. **Interchanges for the map of the line:** `t.s` only knows the stops of its own station. Masjid Jamek, KL Sentral and Pasar Seni of the
   Kelana Jaya Line are stations of their own with one code each, so the map cannot mark them as places where one changes. It marks a stop
   when its station has more than one code or line. A list of the other stations of the hub (`network.hubs.get(st.hub)`) in `t.s` would do it.
6. **Entrances of stations below ground** for a whole line without knowing the names (`entrances.all.build`) are not used by this look yet; a small
   helper for a flat roof on glass would save every line from drawing its own.
7. The dev server does not see a *new* file in `src/stations/lines/` until it restarts or `src/stations/index.js` is touched (Vite keeps the list
   of the glob). Written in the README of the folder.

## Not built, ideas

- The steel canopy of the newer stations, columns in the older halls, diagonal squares, yellow guiding stripes, the open glass counter, a
  second look for Kelana Jaya itself (KJ24 has a bigger map board).
- Red hanging boards below ground (needs 3 above).

## Second round (after the first look of the lead)

The lead looked at the pieces at KJ21, KJ31, KJ4 and found four things. All four are mended in `parts.js`:

1. **The counter never appeared.** The first push asked for a place deeper than 2.4 m, and real places are exactly 2.4 m. That was mended in
   `af7c288` (a counter now needs its own depth plus 0.1 m: `room(kind)`, 2.2 m for a booth, 1.95 m for a desk); the test said nothing because
   it gave a deeper place. New test `at real stations, in the real places, the counter is built`: KJ20, KJ21, KJ31, KJ33 and KG05, with each
   kind and with both looks. With the old condition (`deep > 2.4`) the test fails.
2. **Halls on the ground (KJ4, AG12) had no office.** New kind `window`: a window in a panel of the wall, a shelf, a coloured band with the
   board, a lamp. It is 0.85 m deep, 2.4 m wide. `ends` takes the kind the file asks for if the place is deep enough and else the next
   flatter one (`booth`, `desk`, `window`), so the two looks need no change. Tried at KJ4 by day and by night: office window, three machines,
   card machine and map in the 8.5 m of the wall, and nothing sticks out of the 1.2 m.
3. **The map was nearly empty.** The line is drawn in rows that run to and fro, as many as make the dots largest: 37 stops on a standing map
   are 7 rows of 5 or 6. The line is 6.3 cm thick (it was 2.4 cm), the dots 10 cm (they were 2.8 cm) with a dark ring, the station of the hall
   has a golden halo, a bigger dot and a coloured centre. Weak devices get square dots, every second one. `mapFace(kind, look)` gives the size of
   the face, and a `board` of the file fills the whole of it, so a real picture has the room; `w` and `h` make a map larger. The `stand` is
   1.1 × 1.95 m now, the `wall` 1.5 × 0.95 m, the `strip` 3 × 0.42 m (they were 0.95 × 1.95, 1.1 × 0.72, 2.6 × 0.3).
4. **The adverts stood in a row of nine, the first one twice.** Now they are 1.05 × 2.1 m, four in a place at the most (two on weak devices),
   1.2 m or more between them and spread over the free part of the wall; each place begins with another poster (0, 4, 2, 6 of the eight).

`npm test`: 445 pass, 0 fail. `npm run build` works. `check:devices` is still not measured.

Seen in the game, 3 to 6 m from the pieces: KJ4 hall by day and by night; KJ21 and KJ33 halls, both end walls, by day.
Not seen: the maps and posters on weak devices (the tests count them), other stations with a map of 37 stops than the Kelana Jaya Line.
