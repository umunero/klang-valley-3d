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
| [7a. Change trains on foot](#7a-change-trains-on-foot) | photos or videos of the way | medium | open |
| [7b. Stations and streets like the real ones](#7b-one-station-after-the-other) | photos of the real places | medium | open, station by station |
| [8. The new start in Safari and Firefox](#8-the-new-start-in-safari-and-firefox) | a Mac, best with an iPhone | light | 15 minutes |
| [9. Avatar, trains and stations that do not look common](#9-avatar-trains-and-stations-that-do-not-look-common) | photos of the real trains, Blender | medium | open, **new wish of the owner** |

## Who does what

Kept by the leader, the session on the Surface. As of 25 December 2026, 09:30.
**Read this first, after `git fetch`, and always on `origin/main`.** Older tables do not count any more, also those on other
branches.

| Session | Device | Job | Branch, already there | State |
| --- | --- | --- | --- | --- |
| **A** | Surface Pro 7+ (i5, 16 GB) | Leader: looks at finished work, merges after the owner's yes, keeps this table. Short checks on its simple graphics chip. Looks after the way from [Blender](#blender) into the game | | |
| **B1** | MacBook Air M5 (24 GB) | **Bukit Bintang** (H7), now Imbi and Hang Tuah | `bukit-bintang-looks`, `bukit-bintang-monorail`, `place-imbi-hang-tuah` | Bukit Bintang is built, now also its monorail station. Has begun Imbi and Hang Tuah |
| **B2** | MacBook Air M5 | **KLCC** (H3), now Tun Razak Exchange and Cochrane | `claude/place-klcc-e5a298`, `klcc-platform`, `place-trx-cochrane` | KLCC is done, pull request 6, and 9 for the look of the platform. Has begun Tun Razak Exchange |
| **B3** | MacBook Air M5 | **KL Sentral and Muzium Negara** (H4), now Abdullah Hukum and Bandar Utama | `claude/place-kl-sentral-80661d`, `place-abdullah-hukum-bandar-utama` | KL Sentral is done, pull request 5. Abdullah Hukum is built |
| **B4** | MacBook Air M5 | **Pasar Seni**, Merdeka and Plaza Rakyat (H5, H6), now Masjid Jamek from outside (H2) | `claude/place-pasar-seni-312d2f`, `place-masjid-jamek` | The first three are done, pull request 7. Has begun Masjid Jamek |
| **B5** | MacBook Air M5, a new session | **The avatar** ([job 9a](#9a-the-avatar)) | `avatar`, make it from `origin/main` | **Free, begin now.** New wish of the owner |
| **B6** | MacBook Air M5, a new session | **The trains** ([job 9b](#9b-the-trains)), then the stations of each line ([job 9c](#9c-the-stations-of-each-line)) | `trains`, make it from `origin/main` | **Free, begin now.** New wish of the owner |
| **C** | Desktop PC (i7-9700K, RTX 4060, 32 GB) | **The walk at Masjid Jamek** (H1), then the long test, the code that all stations share (H8), and weak phones (job 4a) | `claude/intelligent-rosalind-d60f31`, `shared-code` | The walk is done, pull request 8. The shared code works, its pull request is missing. The long test has not begun |

H1 to H8 are explained in [the handover of the Mac](handover/README.md). The sessions on the Mac work at the same time, each in
a folder (worktree) of its own. With fewer sessions, begin at the top. Nobody goes on with `claude/job-7a-again-5348db`: it is a second
version of the walk, only kept to compare.

### The Mac: B1 to B6

- **New: B5 and B6.** The owner finds the avatar and the public transport too common. All they need stands in
  [job 9](#9-avatar-trains-and-stations-that-do-not-look-common). They do not have to wait for B1 to B4.
- Go on with the newest branch in the table, do not build anything again.
- What is open, and in which order, stands in the notes on each branch, in `docs/handover/`: `bukitbintang.md` (chapter 16),
  `klcc.md`, `klsentral.md`, `pasarseni.md`.
- **The shared code of C is there.** `git merge origin/shared-code` on your own branch, then read "For the places" in `docs/handover/shared-code.md`.
  The new branches of B1 to B4 have it already. C still adds to it, so bring it in again now and then.
- Still waiting for C: the ways on foot to Muzium Negara and through NU Sentral (B3), and the two links between the lines (B4).
- When your place is done, go on with [job 9c](#9c-the-stations-of-each-line). Which line is yours stands there, so that no two take the same.
- B1 also does [job 8](#8-the-new-start-in-safari-and-firefox) when the walk and Bukit Bintang are in `main`.

### The PC: C, in this order

1. The walk: done, pull request 8.
2. **The long test**, while nobody uses the PC: `npm run check:devices` for `main`, the walk, `bukit-bintang-looks` and `job-4`, in turns, three
   rounds, about two and a half hours. Each version gets a folder and a build of its own. Never two tests at once, they use the same port. The
   numbers go into [devices.md](devices.md), on a new branch `long-test`. They say what is fast enough for `main`. The PC has a strong
   graphics chip, so A checks on a simple one. Look at the weak phones first: with the walk every step of the game takes a little longer
   ([numbers](devices.md#everything-joined)).
3. **Shared code for the stations** (H8), on the branch `shared-code`. What the Mac waited for is there. Open a pull request.
   **New, for [job 9c](#9c-the-stations-of-each-line):** a file in `src/stations/lines/` gives a line its look, and `ownOf()` takes it where a station has no file of its own. It
   can also draw the inside of a raised ticket hall (gates, ticket machines, counter, walls) and what stands on a platform, in place of the common
   things. B6 needs that when the trains are done.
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
- Tried on the MacBook on 25 December 2026 with Blender 5.3.1: it works as on Windows. Build only your own models: `npm run models -- all` on another
  computer turns a few triangles round for nothing.
- Models of other people only when the owner says so, because of their licences.

### So that nothing is done twice

- Before you start, `git fetch`. If somebody has already begun on your branch ("Started by ..."), stop and ask the owner. If not, push an
  empty commit "Started by B2", with your own letter.
- Push at least once an hour, also what is not finished. What is not pushed, the others cannot see. Only A pushes to `main`.
- Do not start anything that is not in this table. Write the idea into your notes.
- **Files, new:** B5 has `src/life/people.js` and the class `Player` in `src/life/player.js`. B6 has `src/transit/cars.js` and `src/transit/trains.js`. Both have what
  they add. C leaves these alone; what `job-4` changes there, C puts in again when the new avatar and trains are in `main`.
- **Files:** B1 to B4 have `src/stations/`, `shared/stations.js`, single buildings in `src/landmarks/`, and its models in `models/` and `src/models/`. C has all
  other code, except what turns models from Blender into the game, that is with A. In `parts.js`, `hall.js`,
  `boards.js`, `index.js` and `tests/stations.test.js` all sessions of B make only small additions. Who needs something in the files of the
  other writes it into the notes, under "Needed from the shared code". C reads all notes before step 3.
- Leave `docs/NEXT.md` and `docs/STATUS.md` alone on a branch. Write into `docs/handover/` and `docs/places/`; A brings it over.
- When a job is done, open a pull request that says what was checked and what was not. Then go on without waiting.

### The way into `main`

Only after the owner's yes, in this order. The Blender tool is in since 25 December 2026.

1. The walk at Masjid Jamek, pull request 8.
2. `bukit-bintang-looks`. The owner held it back until the place is right. KLCC, KL Sentral and Pasar Seni have all of it in them, so they
   cannot go in without it.
3. KLCC (6), KL Sentral (5), `shared-code`, then Pasar Seni (7) and the platform of KLCC (9), which both have `shared-code` in them.
4. `bukit-bintang-monorail`: the monorail station at Bukit Bintang. It has `bukit-bintang-looks` and `shared-code` in it. Not tried together with the others yet.
5. `job-4` later. It clashes with the walk in `signs.js` and `stations.js`, and with Bukit Bintang in `src/stations/index.js`.

**Tried on the Surface on 25 December 2026, 09:00.** All of 1 to 3 without pull request 9 together build, and 408 of 408 tests pass. Each branch passes its own tests, too, also
pull request 9 (375), and that one joins the rest without a clash.
Looked at in the game: Lot 10, Sungei Wang, the museum, the temple, Stadium Merdeka and Suria KLCC by day, the crossing at night, the hall at Masjid
Jamek. No errors. States: walk `528023d`, Bukit Bintang `eb678e6`, KLCC `a4f7b45`, KL Sentral `a825187`, `shared-code` `9200511`, Pasar Seni
`93b680f`. [How fast it is](devices.md#everything-joined). Not tried: a phone, Safari, Firefox, and weak phones.

They clash in three files. This is how to solve it:

- `shared/stations.js`: keep the block of every station, with `  },` and `  {` between them.
- `src/stations/hall.js`, start of `build()`: first the line with `plan.links` (Pasar Seni), then the block `if (t.s && t.st) {` (KLCC). The old line
  `const ups = exits.map(rect), downs = wells.map(rect);` goes.
- `tests/klsentral.test.js`: take out the line that expects nothing for `KG16`.

The file of the city grew from 967 to 1,253 kB, so the build warns now. It is only a warning.

**The owner decides**, and nobody has to wait for it:

- May everything go into `main` now, also Bukit Bintang?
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

**Where it stands.** Nobody walks there. The guide only says "Change to the Ampang Line at Masjid Jamek". On the escalator a
list comes up, the screen goes dark, and you stand in the ticket hall of the other station. It is like this at all 20 places
where you change from one station to another:

- Behind the same gates (11): Masjid Jamek, Chan Sow Lin, Hang Tuah, Kwasa Damansara, Maluri, Pasar Seni, Plaza Rakyat with
  Merdeka, Putra Heights, Sungai Besi, Titiwangsa, Tun Razak Exchange.
- Out through a gate and in again (9): Ampang Park, Bandar Tasik Selatan, Bandar Utama, Bukit Bintang, Dang Wangi with Bukit
  Nanas, Glenmarie with Glenmarie 2, KL Sentral with Muzium Negara, Putrajaya Sentral, Sultan Ismail with Medan Tuanku.

**How it really is at Masjid Jamek** (from [Wikipedia](https://en.wikipedia.org/wiki/Masjid_Jamek_LRT_station), so check it
with photos or on the spot)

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

**What is missing**

- **A way to walk.** Underground stations have only a platform hall. They need the level above it, and from there stairs,
  passages or bridges to the other station. The jump can stay as a choice, "Skip the walk".
- **Signs to the other line**, with its number, its colour and an arrow, on the platform and at every corner. The lesson says
  "Follow the signs for number 3", but in the city there are none.
- **A guide that says one step at a time, and which way**: "Go up the escalator", "Stay inside the gates and follow number 3",
  "Go up to platform 2, Ampang Line to Ampang". Also arrows on the floor; so far they are only in the streets.
- **The right train.** When the wrong one stands there, say so before people get on: "This train goes to Putra Heights. Wait
  for the one to Ampang." In the wrong train the guide makes a new route, but does not say why.
- **Both lines by name** where either train will do. So far the guide names only one of them.
- **The real platform numbers.** The signs only count the directions. At Masjid Jamek 1 and 2 are the wrong way round.
- **The bridges at Bukit Bintang.** Doors lead from the ticket hall of the monorail straight to the bridges to Lot 10 and
  Sungei Wang, but the guide still goes down to the street.
- **The same in the lesson**, in the same steps and words.

**Where it is in the code**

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

## 9. Avatar, trains and stations that do not look common

The owner on 25 December 2026: the avatar and the public transport look too common. The Mac makes them better. This is how it is today,
seen in the game on that day:

- **The avatar** is a plain doll in a yellow shirt.
- **The trains** all come out of one function. White body, dark blue face, the same inside. Only the stripe, the seat colours and the length
  of the nose are different. Hardly any real one looks like that. The Putrajaya Line has not even a kind of its own, it drives with the
  trains of the Kajang Line.
- **The stations** without a file of their own share two roofs, one platform and one ticket hall: a grey room with white tiles and
  some posters at the end. The halls of Bangsar (LRT), Taman Tun Dr Ismail (MRT) and Maharajalela (monorail) look exactly the same.

There are three parts. B5 does 9a. B6 does 9b, then 9c. If more sessions are too much for the Mac, one session does all, in this order.

**For all three**

- Look at photos first, and put none of them into the game. Names in plain letters, no logos.
- Curved and rounded shapes come from Blender, by [the one way](#blender). Names of models begin with `avatar-` or `train-`. All models together
  may have 1 MB, so the avatar gets 150 KB and the trains 250 KB.
- Before you finish something, show the owner pictures of before and after, and ask.
- Look at it by day, by night, below ground and on the level `lowest`. If the Mac is not quiet enough for `npm run check:devices`, write "not
  measured" into the notes, then C and A measure it.
- Begin at `origin/main`. Notes go into `docs/handover/avatar.md` and `docs/handover/trains.md`. Each part is a pull request of its own.

### 9a. The avatar

**Where:** the body is `person()` and its movement `pose()`, both in `src/life/people.js`. The avatar is `PLAYER_SHAPE`, its colours are in
`src/life/player.js`. There, change only the class `Player`: C has changed the camera below it.

**Why it looks common:** arms and legs are separate tubes that slide into each other, so there are seams at shoulders, elbows, hips and knees.
The hands have no fingers, the hair is a cap, the clothes have no collar, no hem and no folds. Only arms and legs swing: the feet do not roll,
hips and shoulders do not turn, and who stands still is a statue.

**What to do**

1. **One avatar for everybody.** The owner on 25 December 2026: "One is enough". So no choice in the game, and no menu for it.
   **Three drafts first**, as pictures from the game: three clearly different people who belong in KL. For example a student with headphones and a
   backpack, somebody from an office with a card on a ribbon and a shoulder bag, a traveller in a batik shirt. **The owner chooses one**, only that one is built.
2. **The body in one piece.** The skin bends at the joints: a number for every corner, how far it follows the lower part, is enough. Real
   proportions, hands with fingers, a face with nose, lips and ears, hair with a shape, clothes with collar, hem and folds, shoes with soles.
3. **The movement.** Feet roll from heel to toe, hips and shoulders turn against each other. Who stands shifts the weight and looks around, on the
   platform also at the phone. In a moving train a hand holds a pole or a strap. Who sits has the hands on the lap.

**What has to stay:** 1.75 m tall and 0.32 m around, because walls, stairs and seats are made for that. Walking, running, jumping, sitting, the shadow. The
other people (`crowd.js`) are switched off but use the same file, they have to go on working.

**The Blender tool cannot do bodies yet:** it does not know which limb a corner belongs to. B5 may add that in `scripts/export-model.py`,
`scripts/build-models.mjs` and `src/world/model.js`. Afterwards `npm run models -- all` still has to give the same shelter.

**Limits:** 6,000 triangles (today 2,986 on every device), on `low` and `lowest` 3,000. One drawing, as today. No new lists or objects at every picture.

**Done when** the owner likes it, it looks right from all sides and close to the face, standing, walking, running, jumping, on stairs and sitting in a
train, and `npm test` passes.

### 9b. The trains

**Where:** `buildCar()` and `front()` in `src/transit/cars.js`. `LOOKS` has the colours, `familyOf()` says which line gets which kind.
`src/transit/trains.js` draws them. `buildCar()` runs in the background, and `model()` from `src/world/model.js` works there, too.

**The real ones**, as seen on photos on [Wikimedia Commons](https://commons.wikimedia.org/) (look for these file names):

| Line | Real train | What people know it by | Photos |
| --- | --- | --- | --- |
| Putrajaya (PY) | Hyundai Rotem, 4 cars | A round **red** face around a black window, white lamps at a slant, [called the "duck face"][duck]. Yellow doors. Inside blue seats and yellow ones, yellow poles | `Putrajaya Line Hyundai Rotem train approaching Kentonmen station.jpg`, `MRT Putrajaya Line Train 1.jpg` |
| Kajang (KG) | Siemens Inspiro, 4 cars, [designed by Designworks][inspiro] | White and grey, a face with many corners, the window in a grey frame, lamps low at both sides. Inside blue poles that split like a Y, blue seats and doors, yellow handles | `MRT Kajang Line Siemens Inspiro @ Kwasa Sentral 20230709 (53331133312).jpg`, `Siemens Inspiro of MRT Kajang Line set 7 interior 20240121 113120.jpg` |
| Kelana Jaya (KJ) | Two kinds, 4 cars: Bombardier Innovia ART 200 and the newer [Innovia Metro 300][innovia] | The older one: a round white nose, wide black panes around the corners like goggles, the number of the train above the window, a red or blue swoosh. The newer one: flatter, one large window in a frame with blue edges | `Kelana Jaya Line LRT Train.jpg`, `Innovia Metro 200 MLR and 300 at KL Sentral.jpg` |
| Ampang and Sri Petaling (AG, SP) | CRRC Zhuzhou, 6 cars | An upright flat face, white with a thick **red** frame around it, a black band of windows along the side. Inside yellow double poles | `LRT Ampang Line CSR Zhuzhou @ Miharja (2) 20230710 (53332009881).jpg`, `LRT Ampang Line Train Interior.jpg` |
| Monorail (MR) | Scomi SUTRA, 4 cars | Short and round, bold stripes in red or blue over roof and nose. Inside white moulded walls and green seats in the middle, back to back above the wheels | `KL Monorail Scomi trainset approaching Hang Tuah.jpg`, `KL Monorail 4 car train interior.jpg` |
| Shah Alam (SA) | [CRRC Zhuzhou, 3 cars][sa], since June 2026 | White with a black face. There are few photos yet, look also at videos | `Jalan Meru LRT Station platform with trainset 321 (260719).jpg` |
| KLIA Transit (KT) | Two kinds, 4 cars: Siemens Desiro ET 425 M and [CRRC "Equator"][equator] | Siemens: white, a tall black window that leans back from the coupler to the roof. CRRC: an oval black face, a purple line along the side. Inside rows of purple seats as in a train for long ways, warm lamps | `KLIA Transit train set T1-02.jpg`, `KLIA Transit train set T2-07.jpg`, `KLIA Transit (train interior).jpg` |

**What to do**, one line after the other, in the order of the table: Putrajaya is the most wrong. First give it a kind of its own in `familyOf()`.

1. **Outside:** the nose with window, lamps and coupler, the colours of body and doors, the band of windows, the roof with its boxes, the wheels.
2. **Inside:** kind, colour and place of the seats, poles and straps, the frame of the doors with the line map, lamps, the passage to the next car.
3. The simple form and the one for far away get the same colours, so that one knows the train from afar.

One kind for each line first. The second kinds of KJ and KT come later, if there is time.

**What has to stay:** length and width of the cars, the floor at 1.05 m, number and places of the doors (`DOORWAYS`, `doorsOf()`), because platforms and
platform doors are made for them. If they are wrong, write it into the notes. Who moves seats also changes `layoutOf()` and `seatsOf()`:
`tests/riding.test.js` and `tests/crowd.test.js` see to it that each seat can be reached and the way through the car is free.

**Stay in code:** doors that slide, head lamps that are red at the back, and the board with the destination (`b.more`), the Blender tool does not know them.
The colour of the line works in Blender: `tint=1`.

**Limits** for one car: 10,000 triangles close by (today 3,800 to 8,300), 1,600 from some metres away (840 to 1,410), 250 from far away (90 to 170).

**To see all kinds side by side**, before and after: `npm run dev:still`, start the city, and paste this into the console right away. Tried on 25 December 2026.

```js
{ // all kinds of trains, 70 m above KLCC Park
  const g = game, c = g.camera, T = g.trains, y = 70 + g.terrain.at(197, 183), kinds = {};
  g.still = true; // the game stands still. false: it goes on
  for (const l of g.network.lines) kinds[l.family] ??= l;
  c.position.set(224, y + 5.5, 196); c.rotation.order = 'YXZ'; c.lookAt(203, y + 1.6, 183);
  T.group.position.copy(c.position);
  Object.values(kinds).forEach((l, i) => { const f = T.fleets[l.family], z = 183 + (i - 2.5) * 4.6;
    [[f.end, 197, 1], [f.mid, 197 - l.carLen, 0]].forEach(([shapes, x, lamps]) => shapes[0].add(x - c.position.x, y - c.position.y, z - c.position.z, 0, 0, 0, 0, lamps, l.tint)); });
  for (const f of Object.values(T.fleets)) for (const k in f) for (const v of f[k]) v.show();
  for (let i = 0; i < 8; i++) g.render();
}
```

**Done when** the owner knows each line by its train, from outside and from inside, without reading a sign, and `npm test` passes.

### 9c. The stations of each line

**Begin at `origin/shared-code`**, or at `origin/main` when it is in there. C makes the place for these looks in the shared code first, see point 3 of [C's list](#the-pc-c-in-this-order).
`src/transit/stations.js` stays with C.

**What:** every station without a file of its own gets the look of its line. In this order, because everybody walks through it:

1. The ticket hall: gates, ticket machines, a counter, line maps, walls, floor and ceiling.
2. The platform: benches, boards, lamps, the line on the floor, walls and columns.
3. The roof, as seen from the street and from the train.

**Who:** B6 first makes the pieces that all lines share (gates, ticket machine, counter, line map) and the Kelana Jaya Line as the example. When their places
are done, B1 takes the monorail, B2 the two MRT lines, B3 Shah Alam and KLIA Transit, B4 Ampang and Sri Petaling. Each on a new branch.

**How:** one file for each line in `src/stations/lines/`, with the keys that the file of a station can have (`shell`, `room`, `seat`, `escalator`, `entrances`), and those that
C adds for the hall and the platform. What is still missing goes into the notes, under "Needed from the shared code".

Old and new stations of one line can differ: the Kelana Jaya and Sri Petaling Lines were made longer later. The stations of B1 to B4 have their own look and stay as they are.

**Done when** nobody mixes up the hall or the platform of two lines any more, and `npm test` passes.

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
[duck]: https://www.malaymail.com/news/malaysia/2022/05/22/mrt-2-putrajaya-line-to-start-operations-on-16-june/8171
[inspiro]: https://press.bmwgroup.com/global/article/detail/T0172706EN/a-new-metro-for-kuala-lumpur
[innovia]: https://www.railwaygazette.com/kuala-lumpur-light-metro-train-unveiled/41944.article
[sa]: https://rollingstockworld.com/lrv/malaysia-inaugurates-driverless-light-rail-line-with-crrcs-rolling-stock/
[equator]: https://railtravelstation.com/klia-transit-kl-sentral-to-klia2-by-new-crrc-changchun-equator-emu/
