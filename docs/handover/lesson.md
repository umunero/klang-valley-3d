# The lesson and the guide: what is open

26 December 2026. From the session on the PC that put the ticket machines before the gates, see [ticket-machines.md](ticket-machines.md). The owner
goes on with Claude in the cloud, so **this page holds everything that session knew and did not do.** Nothing here is begun, and nothing is an
order: what comes first stands in [NEXT.md](../NEXT.md). None of it is an issue on GitHub yet.

| | What | How big | Also on `main`? |
| --- | --- | --- | --- |
| [1](#1-the-practice-machine-does-not-know-that-two-stations-can-have-the-same-name) | The practice machine does not know that two stations can have the same name | small | yes |
| [2](#2-wrong-train-after-a-missed-stop) | "Wrong train" after a missed stop | small | yes |
| [3](#3-buy-the-token-where-there-is-no-token) | "Buy the token" where there is no token | very small | yes |
| [4](#4-just-off-the-train-the-lesson-shows-the-first-station-for-a-moment) | Just off the train, the lesson shows the first station for a moment | very small | yes |
| [5](#5-who-starts-the-guide-in-the-hall-passes-no-machine) | Who starts the guide in the hall passes no machine | small | needs this branch |
| [6](#6-between-kl-sentral-and-muzium-negara-the-arrow-does-not-stop-at-a-machine) | Between KL Sentral and Muzium Negara the arrow does not stop at a machine | small | needs this branch |
| [7](#7-halls-below-ground-the-lesson-is-ahead-of-the-person) | Halls below ground: the lesson is ahead of the person | big | yes, but only here the arrow can stop at a machine |

## Begin

The branch is `machines-before-gates`. It holds `main` up to `9f053de`.

```
npm ci
npm test
node scripts/practise.mjs Bangsar "KL Sentral"
```

[practise.mjs](../../scripts/practise.mjs) is new. It plays a practice trip like a person: it types From and To, reads the lesson, buys the token, follows
the arrow with the keys, takes the train and walks out to the street. It prints every word of the guide and of the lesson and takes a picture when
something new is on the screen. Point 4 was found with it, and point 7 was looked at again. Nothing has to be built before.

- It needs no graphics chip. With the chip switched off, Taman Jaya to Asia Jaya took three minutes on the PC
  (`SOFTWARE=1`, and `--level=lowest --size=480x360 --seconds=300`). Nobody has tried it in the cloud yet.
- After about 25 seconds the game asks a slow computer whether it wants to leave the 3D city, and everything waits for the answer. The tool stays in the city.

## The faults

### 1. The practice machine does not know that two stations can have the same name

**What one sees:** a trip to KL Sentral of the LRT. The machine asks "Which line is it on?". Whoever presses KL Monorail reads "KL Sentral is not on this
line. Go back and take the LRT Kelana Jaya Line." But it is in the list, and whoever presses it there reads "That is KL Sentral. Look for KL Sentral."

**Why:** `machine()` in `src/ui/practice.js` compares the station and not its name: once in `serves()`, once in the buttons of `stations()`. There are 35
ways to choose the line of the other station. All were tried, all end like this.

| | Stations |
| --- | --- |
| Behind the same gates: the other one is right, too | Putra Heights (KJ37, SP31), Pasar Seni (KJ14, KG16), Masjid Jamek (KJ13, AG7/SP7), Titiwangsa (AG3/SP3, PY17, MR11), Hang Tuah (AG9/SP9, MR4), Chan Sow Lin (AG11/SP11, PY24), Maluri (AG13, KG22), Sungai Besi (SP16, PY29), Tun Razak Exchange (KG20, PY23), Kwasa Damansara (KG04, PY01) |
| Each with gates of its own: say which one it is | KL Sentral (KJ15, MR1), Ampang Park (KJ9, PY20), Bukit Bintang (KG18A, MR6) |

**What to do:** `inside(a, b)` in `src/transit/lesson.js` knows which gates belong together. For the other three also the first question has to
name the line, because "You want to go to KL Sentral. Which line is it on?" has two right answers.

**Done when** a test goes through all 13 names and somebody has tried it in the game at 320 × 568. There is no test for `practice.js` yet. The
made-up page at the top of `tests/coach.test.js` is enough for it, if its buttons can be pressed.

### 2. "Wrong train" after a missed stop

**What one sees:** Bangsar to KL Sentral, and one stays in the train at KL Sentral. The guide says: "Wrong train, it goes to Gombak. Next stop is yours: Pasar
Seni". But the train was right. In a train that really is wrong the same words are good.

**Where:** `inTrain()` and `words()` in `src/transit/guide.js`. It is the same in pull request 63 and on `bukitbintang-platforms`.

**What to do:** the stop is missed when it lies behind the train, on the same line and in the same direction. Then say so, and how to get back. The practice
picture of the ride has good words for it already: "You missed KL Sentral. No problem: get off at Pasar Seni, go to the other platform and ride one stop back."

**Done when** a test has both, a missed stop and a wrong train. A test for the wrong train is in `tests/passage.test.js`.

### 3. "Buy the token" where there is no token

**What one sees:** at the Shah Alam Line the lesson says "Buy a ticket", and its button says "Buy the token". On the KLIA Transit the lesson says that a
token of Rapid KL does not work there, and the button says "Buy the token" again.

**Where:** `TRY` and `write()` in `src/ui/coach.js`. `passOf(step.system, this.pay)` in `lesson.js` says what it has to be: token, ticket or card.

**Done when** `tests/coach.test.js` asks for the button of all three.

### 4. Just off the train, the lesson shows the first station for a moment

**What one sees:** one gets off at KL Sentral. For a quarter of a second the lesson says "Go into Bangsar station", while the guide says "Leave KL Sentral by
exit A". It does not happen every time.

**Why:** in the first picture after the train the game does not know where the person is, or the guide has not gone on to the next part of the trip. The guide
leaves this one picture out (`stepping` in `update()`), the lesson does not. It looks four times a second. When that is just this picture, `stepAt()` in
`lesson.js` gives the first step of the whole trip. With 60 pictures a second that is about one time in 15, on a slow device much more often. High
stations do not show it, because there the lesson waits until it knows more.

**Done when** the lesson leaves the same picture out, and a test asks `stepAt()` with the guide still at the ride and the person already out of the train.

### 5. Who starts the guide in the hall passes no machine

**What one sees:** one stands in the hall before the gates and plans a trip on the map. The arrow leads straight through the gates, and no word about a token
comes. From the street it is right. Tried at Wawasan (KJ33), Miharja (AG12) and Sri Rampai (KJ4).

**Where:** `through()` in `guide.js` takes `stations.across()` for everybody who is inside already. `wayIn()` in `stations.js` is the way over a machine.

**Done when** the way goes over a machine for whoever stands before the gates and has to pay (`pays()`), and never for whoever stands behind them, with a test
for both.

### 6. Between KL Sentral and Muzium Negara the arrow does not stop at a machine

**What one sees:** Semantan to Bangsar in the lesson. At the change it says "Buy a token, RM1.10: This is a new trip with its own fare, so you pay again". Before
the gates of the LRT there is no machine, and the arrow leads straight through. The other way, Bangsar to Semantan, there are machines at the south wall of Muzium
Negara, but the arrow does not stop there either.

**Where:** the way stands in `src/transit/walks/klsentral.js` (the part `gates`), its look in `src/stations/klsentral/link.js` (`gateway()`). The arrow stops at every
point of a way that has `tickets: true`, see `toShop()` in `guide.js`. The ways on foot have no such point.

**Not known:** where the real machines stand between the two stations. The owner may have a photo.

**Done when** the arrow stops at a machine in both directions until the token is bought, and goes past it for a card.

### 7. Halls below ground: the lesson is ahead of the person

Seven halls below ground can be walked through. Played on 26 December, with a token, from Merdeka to Cochrane and back.

**What one sees:**

| | KLCC, Cochrane, Tun Razak Exchange, Bukit Bintang (KG18A) | Merdeka, Pasar Seni, Muzium Negara |
| --- | --- | --- |
| The practice pictures of the machine and of the gate | come up on the stairs in the street, before one has seen the hall | the same |
| The lesson in the hall, before the gates | "Find the platform to …" | the same |
| The guide in the hall, before the gates | "Take the train to …", as if one stood on the platform | right: "Go in through the gates. Follow number 9" |
| The arrow | goes past the machines | the same |

**Why:**

1. `goDown()` in `src/transit/travel.js` asks for the pictures (`game.gates('in')`) before it opens the hall. After them the lesson takes the token and the gate as done.
2. In the first four halls `where()` in `src/transit/guide.js` says `platform: true` for everybody, also in the hall. The other three have a way on foot to another
   station, and that knows on which side of the gates one is (`travel.foot.gates`).
3. The arrow comes from `next()` in `src/stations/hall.js`, or from `walkOn()` in `guide.js` where there is a way on foot. The gates stand in the plan of each hall
   (`gates`). The machines do not: they are only drawn, by the code of the look. Their places have to go into the plan first.

**Good to know:** Bukit Bintang gets a new hall on the branch `bukitbintang-mrt`, with a plan and machines of its own. Leave it out until that one is in `main`, and
begin with one of the others.

**Done when** the pictures come up at the machine and at the gate, the words of the lesson and of the guide change behind the gates and not before, and the arrow
stops at a machine for a token. A test for each of the seven halls.

## Small things

- In a small, low window on a computer (with a mouse, 568 × 320 to 740 × 360) the panel of the guide lies over the name of the place and over one button. With
  fingers, as on a phone or a tablet, nothing lies on anything: measured in an imitation at eight sizes, from 320 × 568 to 1280 × 620.
- `machines()` in `src/stations/lines/parts.js`, a whole row of them, is only used by a test now. It may be useful for point 7. If not, take it out.

## Not known, not checked

- **How many machines a station really has, and where.** Two at each of the 296 doors are made up. In reality the hall before the gates is much larger, too: here it is 1.5 m
  deep. That belongs to [issue 36](https://github.com/umunero/klang-valley-3d/issues/36).
- **A real phone or tablet, Safari and Firefox:** nobody has tried this branch there.
- **How smooth it is:** `npm run check:devices` ran without an error on all eight imitated devices (26 December, 12:32). Its numbers are worth nothing, because
  another program was busy on the same computer. It was not compared with `main`. This cannot be done in the cloud.
- **The voice** was not listened to.

## Ideas nobody has decided on

They come from a comparison with Chennai Metro 3D, see below. Ask the owner first.

- At the end of a practice trip a card with the time, the distance and the fare. Now there is only "You made the trip. Now you can do it for real."
- One short line with "step 5 of 12" and the metres, instead of two panels, one of the guide and one of the lesson. On 320 × 568 they cover much of the picture. Near to
  [issue 57](https://github.com/umunero/klang-valley-3d/issues/57).
- Buy the token at the machine in the hall itself, not only in a picture that comes up.

**Decided by the owner on 26 December:** the gates in the game stay open for everybody.

## Others who do something like this

Looked for on 26 December 2026. This game is not the first in three.js that teaches public transport. But nobody was found with a lesson for any From and To that goes on
through the real streets, and for Kuala Lumpur only one station and one line by themselves. For ideas only: Chennai Metro 3D, Tokyo platform and Mini Tokyo 3D have the MIT
licence, from the others nothing may be copied without asking.

| | |
| --- | --- |
| [Chennai Metro 3D](https://github.com/madesh-ops/chennai-metro-3d) | nearest in the walk: from the street to the counter, the gate, the train and out again. One plan for all stations, no change of lines |
| [Metro Explorer 3D](https://github.com/mrh-jishan/metro-explorer-3d) | nearest in the teaching: 13 fixed missions in six cities. Small built rooms, not the real city |
| [Tokyo platform](https://github.com/norio/tokyo-platform), [Shinjuku indoor](https://github.com/satoshi7190/Shinjuku-indoor-threejs-demo), [Mini Tokyo 3D](https://github.com/nagix/mini-tokyo-3d) | one real station; the floors of a real station; trains on a map |
| [Kelana Jaya station](https://github.com/Thilak7c/lrt-3d-simulation), [Kajang Line](https://github.com/noowxela/public-transport) | Kuala Lumpur |
| [Manhattan](https://bikenyc.netlify.app/) and [Singapore](https://sg3d.chazrt.com/) by bike, [Kelana](https://kelana.ridhuandaud.my/) on the motorway | examples the owner sent. Kelana asks that its code and pictures are not copied |
