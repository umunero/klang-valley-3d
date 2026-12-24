# Open jobs

Every job stands on its own, so several devices can work at the same time. The heavy ones are here so that the
computer on which the game was made does not have to do them.

| Job | What it needs | Load | Time |
| --- | --- | --- | --- |
| [1. Real phones and tablets](#1-real-phones-and-tablets) | a phone, and a computer in the same Wi-Fi | light | 5 minutes a phone |
| [4. More even pictures on computers](#4-more-even-pictures-on-computers) | a computer with a simple graphics chip | heavy | open |
| [4a. Less work for weak phones](#4a-less-work-for-weak-phones) | a computer that does nothing else meanwhile | heavy | started, not finished |
| [5. Put it online](#5-put-it-online) | a decision of the owner | light | 10 minutes |
| [6. Nicer looks](#6-nicer-looks) | nothing special | medium | open |
| [7a. Change trains on foot](#7a-change-trains-on-foot) | photos or videos of the way | medium | Masjid Jamek connected, but not finished; 19 places open |
| [7b. Stations and streets like the real ones](#7b-one-station-after-the-other) | photos of the real places | medium | open, station by station |
| [8. The new start in Safari and Firefox](#8-the-new-start-in-safari-and-firefox) | a Mac, best with an iPhone | light | 15 minutes |

## Who does what

Kept by the leader, the session on the Surface. As of 25 December 2026, after all three devices had handed over their work.
**Read this first, after `git fetch`, and always on `origin/main`.** Older tables do not count any more, also those on other
branches.

| Session | Device | Job | Branch, already there |
| --- | --- | --- | --- |
| **A** | Surface Pro 7+ (i5, 16 GB) | Leader: looks at finished work, merges after the owner's yes, keeps this table. Short checks on its simple graphics chip. Looks after the way from [Blender](#blender) into the game | |
| **B1** | MacBook Air M5 (24 GB) | **Bukit Bintang** (H7) | `bukit-bintang-looks` |
| **B2** | MacBook Air M5 | **KLCC** (H3) | `claude/place-klcc-e5a298` |
| **B3** | MacBook Air M5 | **KL Sentral and Muzium Negara** (H4) | `claude/place-kl-sentral-80661d` |
| **B4** | MacBook Air M5 | **Pasar Seni**, then Merdeka and Plaza Rakyat (H5, H6) | `claude/place-pasar-seni-312d2f` |
| **C** | Desktop PC (i7-9700K, RTX 4060, 32 GB) | **The walk at Masjid Jamek** (H1), then the long test, the code that all stations share (H8), and weak phones (job 4a) | `claude/intelligent-rosalind-d60f31` |

H1 to H8 are explained in [the handover of the Mac](handover/README.md). The four sessions on the Mac work at the same time, each in
a folder (worktree) of its own. With fewer sessions, begin at the top. Nobody goes on with `claude/job-7a-again-5348db`: it is a second
version of the walk, only kept to compare.

### The Mac: B1 to B4

- Go on with the branch in the table, do not build anything again. B2, B3 and B4 first bring in `origin/bukit-bintang-looks`: the
  pieces that all stations share are newer there.
- What is open, and in which order, stands in the notes on each branch, in `docs/handover/`: `bukitbintang.md` (chapter 16),
  `klcc.md`, `klsentral.md`, `pasarseni.md`.
- These points wait for the shared code of C, so leave them out for now. B1: number 5, the monorail with its own roof, deck and columns, and
  the street below it. B2: the look of the platform. B3: the ways on foot to Muzium Negara and through NU Sentral. B4: exit D of the
  LRT and the two links between the lines.
- After that, so that no two take the same: B1 Imbi and Hang Tuah, B2 Tun Razak Exchange and Cochrane, B3 Abdullah Hukum and Bandar
  Utama, B4 Masjid Jamek from outside (H2). Each on a new branch.
- B1 also does [job 8](#8-the-new-start-in-safari-and-firefox) when the walk and Bukit Bintang are in `main`.

### The PC: C, in this order

1. **Finish the walk.** The list "What is left" is in job 7a, in the `docs/NEXT.md` of that branch. Take one small fault along: `hallInside`
   in `src/transit/stations.js` crashes when an exit has a `board` but its station has no file, so ask for `s.own` first. Then open a pull
   request.
2. **The long test**, while nobody uses the PC: `npm run check:devices` for `main`, the walk, `bukit-bintang-looks` and `job-4`, in turns, three
   rounds, about two and a half hours. Each version gets a folder and a build of its own. Never two tests at once, they use the same port. The
   numbers go into [devices.md](devices.md), on a new branch `long-test`. They say what is fast enough for `main`. The PC has a strong
   graphics chip, so A checks on a simple one.
3. **Shared code for the stations** (H8), on a new branch `shared-code`, cut from the walk. First what the Mac waits for: a station may draw its own
   platform (B2), its own roof, deck and columns (B1), exits farther from the hall (B4), a road of the map that can be moved (B1).
4. **Weak phones** ([job 4a](#4a-less-work-for-weak-phones)): keep only what the long test shows to be faster.
5. Ways on foot at more places ([job 7a](#7a-change-trains-on-foot)): Pasar Seni, Merdeka to Plaza Rakyat, KL Sentral to Muzium Negara.

### Blender

Since 25 December 2026 the owner allows it: "can use blender". The way into the game is ready and in `main`:

- **Get it:** `git fetch`, then `git merge origin/main` on your own branch. Who has brought in `origin/blender` already has all of it. Then read
  [models/README.md](../models/README.md). The example is a small shelter, [models/shelter.py](../models/shelter.py).
- **One way for all.** A shape from Blender becomes a part of a `Build`, like everything else, so it gets the same light and the same tests, and
  the tool makes a lighter form for weak devices. Nobody writes a loader of their own. If something is missing, write it into your notes,
  under "Needed from the shared code"; A adds it.
- **For what:** shapes that are clumsy in code, so curved, folded or rounded ones. What has to fit the map stays in code: platforms, halls,
  streets, bridges, straight walls. Do not build anything again only because of Blender. What is good stays.
- **Names** begin with your place, like `lot10-front`, so that nobody meets in one file. Everybody may add to `models/kit.py`, but not change what
  is there.
- Only who changes a model needs Blender, 4.1 or newer. If it is not on your computer, ask the owner before you install it.
- Nobody has tried it on a Mac yet. Whoever is first there runs `npm run models -- shelter look` and writes into the notes whether it works.
- Models of other people only when the owner says so, because of their licences.

### So that nothing is done twice

- Before you start, `git fetch`. If somebody has already begun on your branch ("Started by ..."), stop and ask the owner. If not, push an
  empty commit "Started by B2", with your own letter.
- Push at least once an hour, also what is not finished. What is not pushed, the others cannot see. Only A pushes to `main`.
- Do not start anything that is not in this table. Write the idea into your notes.
- **Files:** B has `src/stations/`, `shared/stations.js`, single buildings in `src/landmarks/`, and its models in `models/` and `src/models/`. C has all
  other code, except what turns models from Blender into the game, that is with A. In `parts.js`, `hall.js`,
  `boards.js`, `index.js` and `tests/stations.test.js` the four sessions of B make only small additions. Who needs something in the files of the
  other writes it into the notes, under "Needed from the shared code". C reads all notes before step 3.
- Leave `docs/NEXT.md` and `docs/STATUS.md` alone on a branch. Write into `docs/handover/` and `docs/places/`; A brings it over.
- When a job is done, open a pull request that says what was checked and what was not. Then go on without waiting.

### The way into `main`

One after the other, each after the owner's yes. The Blender tool is in since 25 December 2026.

1. The walk at Masjid Jamek.
2. `bukit-bintang-looks`. The owner held it back until the place is right. But KLCC, KL Sentral and Pasar Seni are built on it and use its
   pieces, so they cannot go in before it. On the Surface `a85a421` is as smooth as `main` on foot. The monorail is the tight place, so keep
   light what one sees from the train ([numbers](devices.md#bukit-bintang-with-its-new-looks)). The street may be heavier since then, so A
   measures it once more before it goes in.
3. KLCC, KL Sentral, Pasar Seni. They clash in one place in `shared/stations.js`: keep the block of every station. When KL Sentral and Pasar
   Seni are both in, take out the line in `tests/klsentral.test.js` that expects nothing for `KG16`.
4. `shared-code` and `job-4`. `job-4` clashes with the walk in `signs.js` and `stations.js`, and with Bukit Bintang in `src/stations/index.js`.

Tried on the Surface on 25 December 2026: `main` with the walk and all four branches of the Mac builds, and 214 of 215 tests pass. The
one that fails is the gap in the wall, step 1 of C. Nobody has looked at it in the browser or measured its speed.

**The owner decides**, and nobody has to wait for it:

- May Bukit Bintang go into `main` before it is finished?
- The corner of Lot 10 is being rebuilt: show the white folded metal of before? B1 begins with everything else.
- "KL Sentral" or "KL Sentral-redONE" on the signs of the LRT?
- "Merdeka 118", or "Menara Merdeka Maybank"?
- Leave out the made-up shops at the foot of the towers?
- Real phones, and the Surface by touch ([job 1](#1-real-phones-and-tablets)). When and where the game goes online ([job 5](#5-put-it-online)).

## Start

You need [Node.js](https://nodejs.org) 22.12 or newer and [git](https://git-scm.com).

```
git clone https://github.com/umunero/klang-valley-3d.git
cd klang-valley-3d
npm install
npm test
```

With Claude Code: open the folder and write, for example, **"Read Who does what in docs/NEXT.md on origin/main. You are B2. Do your job."**
The rules of the project are in [CLAUDE.md](../CLAUDE.md); Claude reads them by itself.

**So that nobody gets in the way of the others:** take only the job of your session, on the branch [in the table](#who-does-what). Results
of devices go into [devices.md](devices.md), one line each. A takes a job off this page when it is done; the others keep their numbers.

After bigger changes: `npm run build`, then `npm run check:devices` runs the check on eight imitated devices, one after the
other (12 minutes, and the computer should do nothing else). `npm run check:devices -- phone` takes only those with "phone" in the
name. The results are in `check-results/`.

## 1. Real phones and tablets

The most important job. One Android phone and one iPhone were very smooth (see [devices.md](devices.md)), but much has changed
since then: near trees and lamps stand at the right place, and the other people and all cars are gone. So they have to be
measured again. A tablet and a weaker phone are missing.

The owner needs no computer for it: open the private page on claude.ai on the phone and go on with "Check this device" below.

1. On the computer: `npm run build`, then `npm run preview -- --host`. It prints an address like `http://192.168.0.10:4173`.
   If the phone cannot open it, allow Node.js in the firewall of the computer for private networks.
2. On the phone, in the same Wi-Fi: open this address and press **Check this device**. Leave the page open for about a
   minute, until the result is there. Touch the screen when the game asks for it: if it goes dark, the check stops.
3. Press **Copy the result** and send the text to the computer. Put a line into [devices.md](devices.md).
4. Then play for five minutes: plan a trip from KLCC to Bukit Bintang, practise it in the city, ride a train, turn the
   phone, go to another app and come back.
5. On an iPhone or iPad also: lock it and unlock it, the sound has to come back by itself. Try it with the low power mode
   on. An iPhone that is switched to silent plays no sound; that is normal. Since iOS 27 these devices run the game slower
   over such an address than online (see [devices.md](devices.md)), so what is smooth here is smooth there too. In low power
   mode they may even get only the light version here; `?3d` at the end of the address brings the city.

**Done when** a tablet and a weak phone show 27 pictures a second or more, more than 75 % even, and no errors. That is what
the game itself calls "Smooth on this device".
**If not:** the result names the places that were slow. Go on with job 4.

**Also try the level "medium"** (the button with the sliders, "Picture quality") on a good phone, and check again. The sky must
not be black, and the result must not name anything under "Errors". If it is as smooth as "low", such phones may get
"medium" by themselves: lower the chip speed 0.75 in `levelFor` (`src/core/settings.js`) to a little below the speed of that
phone (the result names it).

## 4. More even pictures on computers

**Where it stands.** A laptop with Intel Iris Xe graphics on its charger, level "medium", chosen by the game:

- Window of 1366 × 768: 60 pictures a second, 98 % even, on the monorail too.
- Window of 1920 × 1080: 55 to 58 pictures a second, 89 to 93 % even. Only the monorail is behind, with 47 to 51 pictures, 74 to
  82 % even. With other people and cars it had 32 and 33 there.

**Watch out:** while this laptop charges its battery, it holds its processor back again and again. In a window of 1920 × 1080
one and the same version had 52, 37 and 57 pictures a second. So compare two versions only in turns: old, new, old, new.

**What is known**

- What a picture costs the graphics chip is a formula now, `costOf` in `src/core/looks.js`: a part that is always the same, a
  part for the dots, and the work on the whole picture afterwards. On this laptop it is wrong by 5 % on average. The first
  sharpness and `src/core/pace.js` both use it.
- The city may use at most 71 % of the time for a picture (`ROOM` in `src/core/pace.js`). The browser needs the rest of the chip.
- No other chip was measured. So weak ones (speed below 0.5) begin with an even 30 pictures, and try 60 about 15 seconds later.
- At the first visit the looks of seven famous buildings are made one after the other, until about 40 seconds after the start.
  Each one keeps a core of the processor busy for 2 to 3.5 seconds.

**Ideas**: one common look for famous buildings that are far away. Give glow and dark corners a step of their own. Measure
`costOf` on another chip. Give phones and tablets the level "medium" only from a chip speed of about 1.

**How to find the cause of late pictures.** In the console of the browser, `game.tally = (now) => …` is called at every picture;
count those that come later than 1.5 times the usual. Then switch off one part after the other for some seconds, for
example `game.ui.minimap.update = () => {}`, always in turns with everything switched on. That is how the small map was found: it
made 26 % of the pictures late while you turned, now it is 1 %. If the page and the chip both seem to have time, something else
uses the graphics thread of the browser. A recording with `chrome://tracing` (gpu, viz, skia) names it: that is how the painting
of the ground was found. On the level "medium" a picture is about 950 calls to the chip, on "low" 340 to 640.

**Done when** `npm run check:devices -- laptop` and `npm run check:devices -- desktop` show 95 % even or more at every place, and
`npm test` passes.

### 4a. Less work for weak phones

**Where it stands.** Started, then stopped by the owner on 25 December 2026. All of it is on the branch `job-4`, nothing in
`main`. Do not merge it yet. Who goes on with it, and in which order, stands under "C, weak phones" in
[Who does what](#who-does-what). This is what the session that began it knows.

**What is on the branch**

- `src/world/shortway.js` draws quicker. Before every single thing three.js looks through all that may have changed since the
  last one. Now a thing with the same surface as the last one needs only its shape and its place. On levels without shadows, a
  surface that was in the picture before needs only the numbers that are new. Shapes whose lists stay the same get `fixed()`.
  The old way is still there as `game.longWay`, for comparing.
- All trains send their numbers in one list, and trains outside the view are skipped. Groups that never move are not looked at
  any more (`resting` in `src/core/settle.js`).
- Tracks and stations are built in shorter pieces, because a long piece holds up a picture.
- On "lowest" and "low", famous buildings are left out where they would be only a few dots high (`famousOf` in
  `src/world/detail.js`).

**What is known**

- Imitated weak phone, the whole check, in turns: 29 and 39 pictures a second on `main`, 56 and 49 on the branch. That was
  before the last two points of the list above.
- **Against it:** at the full speed of the laptop, at Bukit Bintang on "lowest", a picture took 0.9 and 1.4 ms of the processor
  on `main`, but 1.6 and 2.4 ms on the branch. The speed of this laptop jumps, so it is not certain. Nobody knows the reason yet.
  So measure `game.update()` and `game.render()` each for itself.
- The quick and the long way made the same picture, dot by dot, on "lowest" and "low", at six places in three directions. On
  "medium" some dots in KLCC park were off by up to 2 of 255, but there two pictures by the long way were not alike either.
  This was also before the last two points. Nobody has compared the branch with `main` yet: look above all at the colours of the
  trains, the lamps and the trees.
- All 170 tests of the branch pass, but there are none for `src/world/shortway.js` yet.
- `toil` in `src/core/settings.js` decides how a weak phone starts. If the branch is faster, it has to be measured anew.
- The first seconds in the city are the slowest. On the imitated weak phone the small map takes 1.8 ms each time it is painted,
  ten times a second. There it could be painted less often.

**Done when** the imitated weak phone has more pictures a second than on `main` in several runs in turns, no other device has
fewer, the pictures look the same, and `npm test` passes. Real weak phones are job 1.

## 5. Put it online

Only when the owner says so, and only the owner can choose:

- **GitHub Pages**: free only for a public repository. Then everybody can see the code too.
- **Vercel**: works with a private repository. The free plan is for personal, non-commercial use.

The steps are in the [README](../README.md#put-it-online); all settings are ready. Nobody has tried them yet, so afterwards
open the page on a phone and press **Check this device**. A public repository should also get a licence for the code; that is a
decision of the owner. The map data keeps its own licence (ODbL), named in the README.

## 6. Nicer looks

This is not necessary.

- Shops are typical ones, not the real shop of each address. Only around Bukit Bintang their names are real, see
  `src/stations/data/`.

## 7. Stations and streets like the real ones

The owner wants the city to look like the real one, and **public transport comes first**: the stations, the streets in front
of them, and the malls, schools, hospitals and other places they lead to. The rest of the city comes later.

There are two parts, 7a and 7b. **Who does which station, and on which branch, stands in [Who does what](#who-does-what).** Several
stations have begun there already, so do not start one from the tables below.

### 7a. Change trains on foot

In a station with several lines the game has to show how to walk out of one train, which way to go, and which train to take
next. The example of the owner: Masjid Jamek, from the Kelana Jaya Line to the Ampang Line.

**Where it stands.** Masjid Jamek is built: the level above the platform, the plaza, the passage under Jalan Tun Perak, the
stairs to both raised platforms, signs, floor arrows, the guide and the lesson. `tests/passage.test.js` walks all ways, with the
guide and by the signs alone.

**The walk is connected with the game, but it is not finished** (25 December 2026, branch
`claude/intelligent-rosalind-d60f31`). The owner stopped the work there. This is newer than the table
[above](#who-does-what): `main` is in the branch, and the connection in `src/transit/travel.js` is written. Do not put the
branch into `main` before the list "What is left" is done.

What works:

- One walks from the Kelana Jaya Line to both platforms of the Ampang and Sri Petaling Lines and back. The screen does not
  go dark, and no list comes up on the way. Only on the way in from the street it still goes dark for a moment.
- At the stairs to the street a list shows the exits A to D and "Skip the walk to ...".
- The button says "Get on the wrong train, to ..." when the train does not go where the guide leads.

How it was tried, in hidden Chrome on Windows, each time from one train into the next:

- With the guide: to and from both raised platforms, three trips by day and one at night.
- Two of these trips also on imitated phones, with the thumb stick: 390 × 844 by day, 320 × 568 at night.
- By the signs alone: from the Kelana Jaya Line to platform 2 (Ampang, Putra Heights), by day.

What is left:

1. One of the 201 tests fails, in `tests/passage.test.js`: "the closed rooms of the way have no gap in their walls". Next to
   the stairs behind the hall of platform 1 there was a hole, and one saw the street. A new piece of wall closes it except for
   a slit of 6 cm: it ends at `L.v1` (`above` in `src/transit/jamekrooms.js`), but the wall of the hall stands at
   `L.v1 - 0.06` (`hallInside` in `src/transit/stations.js`). Nobody has looked at the new wall in the game yet.
2. Walk from platform 1 to the Kelana Jaya Line by the signs alone. That was tried only as far as those stairs.
3. Walk again on the imitated phone with 320 × 568, from Plaza Rakyat to Gombak. That trip reported one jump in height of
   1.3 m on the stairs down from platform 1. It is probably a mistake of the test script, but nobody has checked.
4. Look at these in the browser: loading the page again on the plaza, planning a trip from "Where I am" on the way, the list
   of exits at an ordinary underground station and at one with two levels (that code was moved), and how even the pictures are.
5. `npm run build` and `npm run check:devices`: not run since the walk was connected.
6. A review of the code, then the pull request.

At the other 19 places nobody walks. The guide only says "Change to ...". On the escalator a list comes up, the screen goes
dark, and you stand in the ticket hall of the other station. All 20 places:

- Behind the same gates (11): Masjid Jamek, Chan Sow Lin, Hang Tuah, Kwasa Damansara, Maluri, Pasar Seni, Plaza Rakyat with
  Merdeka, Putra Heights, Sungai Besi, Titiwangsa, Tun Razak Exchange.
- Out through a gate and in again (9): Ampang Park, Bandar Tasik Selatan, Bandar Utama, Bukit Bintang, Dang Wangi with Bukit
  Nanas, Glenmarie with Glenmarie 2, KL Sentral with Muzium Negara, Putrajaya Sentral, Sultan Ismail with Medan Tuanku.

**How it really is at Masjid Jamek** (sources: [how-to-travel.md](how-to-travel.md#changing-at-masjid-jamek))

1. Get off. The Kelana Jaya Line is below ground and has one platform between its two tracks.
2. Go up one level by stairs, escalator or lift. Stay inside the gates.
3. Choose your side here. To **Ampang or Putra Heights** (platform 2): up to the plaza at street level, then up to the raised
   platform. To **Sentul Timur** (platform 1): through the passage under Jalan Tun Perak, then up.
4. On the platform, read where the next train ends before you get on.

**Watch out: the Ampang Line and the Sri Petaling Line share the same track** and the same platforms, from Sentul Timur to
Chan Sow Lin (11 stations). After that one goes to Ampang and the other to Putra Heights.

- To a station on the shared part, either train will do. To all others, only the right one.
- In the wrong train: get off at Chan Sow Lin at the latest, and wait there for the right one.
- The Kelana Jaya Line ends at Putra Heights too. So always name the line and the end: "Sri Petaling Line to Putra Heights".

**What is missing** at the 19 other places

- **A way to walk.** Underground stations have only a platform hall. They need the level above it, and from there stairs,
  passages or bridges to the other station. The jump can stay as a choice, "Skip the walk".
- **Signs to the other line**, with its number, its colour and an arrow, on the platform and at every corner. The lesson says
  "Follow the signs for number 3", but in the city there are none.
- **A guide that says one step at a time, and which way**: "Go up the escalator", "Stay inside the gates and follow number 3",
  "Go up to platform 2, Ampang Line to Ampang". Also arrows on the floor; so far they are only in the streets.
- **The real platform numbers.** The signs only count the directions, except at Masjid Jamek (`platformNo`).
- **The bridges at Bukit Bintang.** Doors lead from the ticket hall of the monorail straight to the bridges to Lot 10 and
  Sungei Wang, but the guide still goes down to the street.
- **The same in the lesson**, in the same steps and words.

Done for all stations: the guide warns before one gets on a train to the wrong end and says why it makes a new route, and it
names both lines where either train will do.

**Not built at Masjid Jamek:** gates between the plaza and the street, lifts, and other people on the way.

**Where it is in the code**

- One place is one file: `src/transit/masjidjamek.js` has the points, links, rooms, signs and sentences,
  `src/transit/jamekrooms.js` draws them. `src/transit/passage.js` finds the way and the arrows for any such file; add new ones to
  its list. `src/transit/onfoot.js` tells the game where on the way the player is; `Travel` uses it as `foot`.

- The jump: `lifts`, `changes` and `change` in `src/transit/travel.js`. Below ground the city is switched off
  (`world.underground`), so the new way needs a spot where that can happen unseen, such as a closed staircase.
- Rooms and the ways through them: `underRooms`, `hallInside`, `way` and `across` in `src/transit/stations.js`.
- Words and target: `changeWords` and `aim` in `src/transit/guide.js`. Arrows: `lay` in `src/life/marker.js`. Signs:
  `stationSigns` in `src/transit/signs.js`. Lesson: `changeInside` in `src/transit/lesson.js`. Time for the walk: `changeLeg`
  in `src/transit/planner.js`; it is a guess from the straight line until there is a real way.

**Done when** somebody who has never been there walks from the Kelana Jaya Line at Masjid Jamek into the right train to
Ampang, and back, without the screen going dark: once with the guide, once by the signs alone, and on a phone too. New tests
play these walks, and `npm test` passes. Then the other places, first those behind the same gates. The easiest are Kwasa
Damansara, Putra Heights and Tun Razak Exchange: there the two stations stand side by side.

### 7b. One station after the other

**Where it stands.** All 175 stations are at the right place and height, but they are made of the same parts: two kinds of
roof for the raised ones, one kind of street entrance for the underground ones. Only **Bukit Bintang** has a look of its own,
and it is the example for the others: `src/stations/bukitbintang.js`. Elsewhere the streets have shop houses, trees and lamps,
but no bus stops, no signs to the station, no yellow paving for blind people, no parked motorbikes and no food stalls, and the
malls look alike and have no name (except Suria KLCC and Sunway Pyramid). Power lines are missing everywhere. Other people and
all cars are switched off, to save work for the processor.

Bukit Bintang also has a ticket hall to walk through, with signs and arrows on the floor to each exit (`hall` in the same file,
see [the README](../src/stations/README.md)). At every other underground station the escalator still asks which exit people want.
Most of their exits have places that the data script made up; exit B of Tun Razak
Exchange stands in the middle of a zebra crossing. The real places go into `shared/stations.js`.

**What to do for each station, in this order**

1. **The station**: entrances, roof, walls, colours and signs. Some looks serve several stations. The glass entrances of
   Muzium Negara, Pasar Seni and Bukit Bintang are all [inspired by quartz crystals][quartz]. Inside, each of the seven
   underground stations of the Kajang Line [has its own theme][art], for example a bright red wall at Bukit Bintang.
2. **The street in front of it**, where people walk to the train: what is missing above, and the real names of the places next
   to the entrance. The example of the owner is [this 3D Port Klang](https://www.facebook.com/reel/947874611648608): shop
   houses, food tables in the street, motorbikes, signs and power lines.
3. **What it leads to**: malls, schools, hospitals and other places, with their names on them, and the walkway, bridge or
   tunnel to them. They need no inside: the way ends at the door.

**The first stations.** The links were looked up on the web, not on the spot, and some of the pages are old. What is close by
comes from our own map.

| Station | Real links | Also close |
| --- | --- | --- |
| Tun Razak Exchange (KG20, PY23) | [below ground into the mall The Exchange TRX][trx] | TRX City Park |
| KLCC (KJ10) | [below ground to Suria KLCC, and an entrance in Avenue K][klcc] | KLCC Park, Petrosains |
| KL Sentral (KJ15, KT1, MR1) and Muzium Negara (KG15) | [walkway of 240 m between the two][sentral]; the mall NU Sentral lies on the way to the monorail | National Museum, schools in Brickfields |
| Masjid Jamek (KJ13, AG7, SP7) | see 7a | the mosque, St. John's school |
| Pasar Seni (KJ14, KG16) | | Central Market, Sri Maha Mariamman Temple, Confucian school |
| Merdeka (KG17) and Plaza Rakyat (AG8, SP8) | | 118 Mall, Stadium Negara, Methodist boys' school, Tung Shin Hospital |
| Hang Tuah (AG9, SP9, MR4) | [covered walkway to LaLaport][lalaport] | Victoria Institution |
| Imbi (MR5) | [straight into Berjaya Times Square][imbi] | Plaza Low Yat |
| Cochrane (KG21) | [below ground to MyTOWN with IKEA][cochrane] | SMK Convent Jalan Peel |
| Abdullah Hukum (KJ17) | [bridge of 250 m to Mid Valley][hukum] | KL Eco City Mall, The Gardens |
| Bandar Utama (KG09, SA1) | [bridge to 1 Utama][utama] | |
| Bandar Tasik Selatan (SP15, KT2) | | the bus terminal TBS |
| Hospital Kuala Lumpur (PY18) | | the hospital |

After these there is still a lot to do: 47 of the 175 stations have a mall within 300 m of an exit, 65 a school and 16 a
hospital. The names are in `public/data/places.bin`; `landmarkNear` in `src/ui/finder.js` shows how to look for them.

**Rules**

- Look at photos of the real place first, but put none of them into the game. Write names in plain letters, without logos.
- What belongs to one station only gets a file of its own, see [src/stations/README.md](../src/stations/README.md). Then
  several devices do not change the same file. Pieces for all stations are in `src/stations/parts.js`. The shared parts are in `src/transit/stations.js`, the looks of malls and shops in
  `src/world/buildings.js`, `src/world/facade.js` and `src/world/shopart.js`.
- Exits, pavements and the way of the guide stay free. Footbridges come from the map: look first what is there already.
- No KTM, also where its trains stop in reality: KL Sentral, Abdullah Hukum, Bandar Tasik Selatan.
- Weak devices get less of it (`src/core/settings.js`). Compare `npm run check:devices` before and after.

**A station is done when** somebody who knows the place recognises it at once, by day and by night, outside and on the
platform, and can walk from the train to the mall or the school by the real way. The pictures are as even as before, and
`npm test` passes. Then take the station out of the table and write a line into [STATUS.md](STATUS.md).

## 8. The new start in Safari and Firefox

On 24 December the start of the city was built anew: helpers in the background make shapes, and the programs for the
graphics chip are made while the files are still on their way (`src/workshop/`, `src/world/programs.js`, `openCity` in
`src/city.js`). It has been tried in Chrome and in Safari on an imitated iPhone. A real iPhone, Safari on a Mac and Firefox
are still missing. The other people and all cars went away on the same day.

1. `npm run build`, `npm run preview`, then open the address in Safari and in Firefox, each time in a new private window.
2. While the city is loading, type a trip into From and To. The page has to answer at once.
3. Look at the first picture: the Petronas Towers, trees and lakes have to be there, and no trains at the towers. Grass, paths and
   streets need their colours: the processor paints them now.
   After a few seconds the fronts of the houses get more details. That must not stop the picture.
4. Press **Check this device**. It has to end with "No errors" and "picture fine" at every place. The line "Ready after" says
   how long the start took and when the last details were there.

**Done when** Safari and Firefox have a new line in [devices.md](devices.md), best also a real iPhone. The lines with a star
there can go then.
**If something is missing or the city does not open:** the result names the error. `?2d` at the end of the address always
opens the lesson and the map.

[quartz]: https://en.wikipedia.org/wiki/Muzium_Negara_MRT_station
[art]: https://www.malaymail.com/news/malaysia/2017/07/13/masterpiece-at-seven-mrt-underground-stations/1419623
[trx]: https://en.wikipedia.org/wiki/Tun_Razak_Exchange_MRT_station
[klcc]: https://en.wikipedia.org/wiki/KLCC_LRT_station
[sentral]: https://paultan.org/2017/06/30/kl-sentral-muzium-negara-mrt-pedestrian-link-opens-july-17-with-launch-of-mrt-sg-buloh-kajang-phase-2
[lalaport]: https://mrt.com.my/transport_hubs/lalaport.htm
[imbi]: https://en.wikipedia.org/wiki/Imbi_station
[cochrane]: https://en.wikipedia.org/wiki/Cochrane_MRT_station
[hukum]: https://www.edgeprop.my/content/1610680/pedestrian-bridge-linking-lrt-ktm-komuter-stations-mid-valley-opened
[utama]: https://paultan.org/2018/02/01/1-utama-link-to-bandar-utama-mrt-station-now-open
