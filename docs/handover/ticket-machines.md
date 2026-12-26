# The ticket machines stand before the gates

Branch `machines-before-gates`, cut from `main` at `87be8f1`. 26 December 2026. The owner asked for it: the machines move, the arrow leads
there, **the gates stay open**.

## Why

The lesson says: "The ticket machines are in the hall before the gates." In the halls above the ground they stood at the end walls, behind
the gates. Whoever followed the arrow came to the platform without having seen one, and the token was bought somewhere in the hall.

## What is there

| What | Where |
| --- | --- |
| Two machines at each of the 296 doors above the ground, before its gates, beside the lane that the arrow takes. At 44 doors they stand on the left, because on the right the stairs are too close | `SHOP` and `ticketsOf()` in `src/transit/turns.js`, `shop()` in `src/transit/stations.js` |
| Each line has its own kind and colours there, the same as before | `inside.tickets`, the piece `tickets()` in `src/stations/lines/parts.js`, see [the look of a line](../../src/stations/lines/README.md) |
| The way in comes to a machine first, then goes through the lane beside it | `wayIn()` in `stations.js` |
| "Buy a token at the machine, or have your card ready". A ticket at the Shah Alam Line and the KLIA Transit | `buy()` in `src/transit/guide.js` |
| On a practice trip the arrow waits at the machine until the token is bought, then it goes on at once. Whoever pays by card is led straight to the gates and hears nothing of a machine. On the KLIA Transit that is everybody, because there the lesson lets them tap a card at the gate. Whoever walks through the gates without a token is led on, too, and never sent back | `unpaid` in `src/ui/coach.js` (`true`: wait, `false`: lead past it, `null`: not known), `lead()` in `guide.js` |
| How to buy a token (1 Choose where to go, 2 Pay, 3 Take the token) hangs over the machines of the Kelana Jaya Line. It hung behind the gates before | `tickets({ steps })` |
| Whoever only changes trains behind the same gates is not told to buy anything, also where the game leads them over the street. Whoever only walks through a station to the train of another one is not led to its machine | `pays()` in `guide.js` |

**Everything there is low**: 1.80 m in the look of a line, 1.85 m the usual machines. Only boards that hang freely are higher. Behind the gates
people turn to the stairs, and the camera swings over the machines. With a band and a board up to 2.40 m it jumped closer too often. Over all
922 ways in and out of these halls: it jumped 932 times before the machines stood there, 1,205 times with the high ones, 929 times now.

**Have they paid?** The guide has to ask that at every picture, not once while it makes the way. The lesson starts the guide first and then the
coach, so while the way of a second trip is made, the coach still speaks of the first one.

**An older fault, mended on the way:** at the seven doors in the end wall of a hall (KJ14, KJ17, AG8, two at KG09, two at MR5) the arrow pointed
back to the street for one picture, when somebody stepped in from the bridge. The game asks for the hall before a step and for the bridge after
it, and only there the two did not overlap, see `onWay()` in `shared/station.js`. The walker of the tests (`led()` in `tests/walker.js`) takes its
steps in the order of the game now. Before, no test could see this.

## What is different for a look

- `ends` has no ticket machines and no board of steps any more. `ends({ machines })` and `ends({ steps })` throw and say where they belong.
  With them went the options `count`, `soffit` and `niche`. `machines()`, a whole row, is still there for halls below ground, but nobody uses it
  at the moment.
- There is a new tool beside `sign()`: `hang()`, a board that hangs from the ceiling and fades out while it is in front of the camera.
- A colour for `ends` paints the frames of the posters now, no longer the machines.
- `tickets: false` leaves the machines out, and the arrow leads straight to the gates.

## What was checked

- All tests, 1,092 of them, and `npm run build`. New are `tests/tickets.test.js` and parts of `linesparts`, `lines` and `coach`: at each of the
  296 doors the machines stand before the gates, nobody walks into them, the arrow comes to them, and the way in and out stays free.
- In the real game, in a hidden Chrome, a robot that presses the keys of a player followed the arrow from the street to the exit. No error:

  | How they pay | Trip |
  | --- | --- |
  | Token | Bangsar to KL Sentral, also on a screen of 320 by 568 on the level `lowest`; Chow Kit to Medan Tuanku |
  | Ticket | Bandar Baru Klang to Pasar Klang |
  | Card | Taman Jaya to Asia Jaya; Putrajaya & Cyberjaya to Salak Tinggi |
  | Two tickets, the second one at the change | Subang Jaya to Subang, over Glenmarie; Kayu Ara to Taman Tun Dr Ismail, over Bandar Utama |
  | One token, a change behind the same gates | Salak Selatan to KL Sentral, as far as the second platform: nobody tells them to buy again |
  | Nothing, they walk past the machine | Hang Tuah, out to the street; Miharja, as far as into the train |
  | The same trip again, begun from "Learn" when the first one is paid | Bangsar to KL Sentral with a token: the arrow waits at the machine once more. Bandar Baru Klang to Pasar Klang with a card: straight to the gates |

- Pictures: all nine looks from the bridge, by day and by night, eight of them also on the level `lowest`; all nine from the hall; four while
  the camera swings over them.
- Cost: on average 100 of about 8,200 triangles more in a hall. The most is 630 at Putra Heights, where the map of the line now has room on the
  wall. In the real game at four places, on the levels `low` and `high`: the same number of things to draw (3 more at the most), the same
  time for the processor. The guide needs as much time and memory for a picture as before.
- Two reviews by an agent that had not written it. What it found is mended, but for one point below: the guide that is started in the hall.

- `npm run check:devices`, 26 December, 12:32: no error on any of the eight imitated devices. How smooth it was says nothing, because another program was
  busy on the same computer. It was not compared with `main`, and none of its places is a hall with these machines.
- After `main` was joined (`9f053de`), the lesson once more in the real game with `node scripts/practise.mjs`: Bangsar to KL Sentral; Semantan to Bangsar on a screen of
  320 by 568, over Pasar Seni with one token; Taman Jaya to Asia Jaya without a graphics chip; KL Sentral to Semantan and Muzium Negara to Bangsar, both with the way on
  foot between the two stations. All five arrived without an error.
- **The last of these found a fault of this branch, and it is mended:** KL Sentral to Semantan begins with the walk to Muzium Negara, and the token is bought there. But the
  arrow led to a machine of KL Sentral and stayed there for ever. There is a test for it now.

**Not checked:** a real phone or tablet, Safari, Firefox.

## What is open

Everything stands in [lesson.md](lesson.md), with what one sees, where it is in the code and when it is done. What belongs to the machines:

- [Who starts the guide in the hall passes no machine](lesson.md#5-who-starts-the-guide-in-the-hall-passes-no-machine).
- [Between KL Sentral and Muzium Negara the arrow does not stop at a machine](lesson.md#6-between-kl-sentral-and-muzium-negara-the-arrow-does-not-stop-at-a-machine).
- [Halls below ground](lesson.md#7-halls-below-ground-the-lesson-is-ahead-of-the-person) are not changed. Those that one can walk through have their machines before the
  gates already, but the arrow does not stop there.
- How many machines a real station has, and where, is made up, see [there](lesson.md#not-known-not-checked).

## Joining it

`main` is in it up to `9f053de`. With the pull requests 59, 60, 62 and 65 it joins without a conflict. Together with 65 (`bukitbintang-mrt`,
`c07256f`) all 1,375 tests pass and the build is good.

With **63** (the guide) it clashes at three places. Both sides are wanted there:

1. `guide.js`, the import: `import { inside, systemOf } from './lesson.js';`
2. `stations.js`, the import from `turns.js`: all names of both sides, so also `planOf`.
3. `stations.js`: `wayIn()` from here, then `inHall()` from 63.

Joined like this, with `main`, all 1,253 tests of both pass.
