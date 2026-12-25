# Open jobs

Every job stands on its own, so several devices can work at the same time. The heavy ones are here so that the
computer on which the game was made does not have to do them.

| Job | What it needs | Load | Time |
| --- | --- | --- | --- |
| [1. Real phones and tablets](#1-real-phones-and-tablets) | a phone, and a computer in the same Wi-Fi | light | 5 minutes a phone |
| [4. More even pictures on computers](#4-more-even-pictures-on-computers) | a computer with a simple graphics chip | heavy | open |
| [4a. Less work for weak phones](#4a-less-work-for-weak-phones) | a computer that does nothing else meanwhile | heavy | built, the long test is missing |
| [5. Put it online](#5-put-it-online) | a decision of the owner | light | 10 minutes |
| [6. Nicer looks](#6-nicer-looks) | nothing special | medium | open |
| [7a. Change trains on foot](#7a-change-trains-on-foot) | photos or videos of the way | medium | 4 of 20 places are built, 16 are open |
| [7b. Stations and streets like the real ones](#7b-one-station-after-the-other) | photos of the real places | medium | open, station by station |
| [8. The new start in Safari and Firefox](#8-the-new-start-in-safari-and-firefox) | a Mac, best with an iPhone | light | 15 minutes |
| [9. Avatar, trains and stations that do not look common](#9-avatar-trains-and-stations-that-do-not-look-common) | photos of the real trains, Blender | medium | built, waits for the owner's yes |

## Who does what

Kept by the leader, the session on the Surface. As of 25 December 2026, 17:00.
**Read this first, after `git fetch`, and always on `origin/main`.** Older tables do not count any more, also those on other
branches.

**Everything that was finished today is joined on the branch `everything`**: the pull requests 5 to 26 and the branch `walks`. All 933 tests
pass there. It goes into `main` as soon as the owner says yes to A, see [below](#the-way-into-main).

**So begin all new work at `origin/everything`**, or at `origin/main` once it is in there: `git fetch`, then
`git switch -c <new branch> origin/everything`. Do not go on with the old branches, and do not join them again.

| Session | Device | Its job now | New branches |
| --- | --- | --- | --- |
| **A** | Surface Pro 7+ (i5, 16 GB) | Leader: joins, puts it into `main` after the owner's yes, keeps this table. Short checks on its simple graphics chip. Looks after the way from [Blender](#blender) into the game | `everything` |
| **B** | MacBook Air M5 (24 GB). One session leads the others and divides the list | [The next places](#the-mac-b), with the walks between their lines | `place-...`, one for each place |
| **C** | Desktop PC (i7-9700K, RTX 4060, 32 GB) | [The long test](#the-pc-c-in-this-order), then the code that all stations share | `long-test`, `shared-code-2` |

**Finished, so nobody builds it again.** The notes are in `docs/handover/` and `docs/places/` on `everything`:

- **Walks from train to train:** Masjid Jamek, Pasar Seni, Merdeka with Plaza Rakyat, Muzium Negara with KL Sentral.
- **Places like the real ones:** Bukit Bintang, KLCC, KL Sentral, Muzium Negara, Pasar Seni, Merdeka, Plaza Rakyat, Abdullah Hukum, Bandar Utama,
  Tun Razak Exchange, Cochrane, Masjid Jamek, Imbi with Berjaya Times Square, Hang Tuah with LaLaport.
- **[Job 9](#9-avatar-trains-and-stations-that-do-not-look-common):** the traveller in a batik shirt, a train of its own for each line, a look for the stations of each line.
- **Faults at all 175 stations:** stairs that ended on roads or in rivers, boards that hung in the air, walls that flickered.
- **Weak phones:** a quicker way to draw.

### The Mac: B

One place is for one session only. The first three are the most useful, because there people change trains:

1. **Maluri** (KG22 below ground, AG13 raised), 151 m apart.
2. **Dang Wangi with Bukit Nanas** (KJ12 below ground, MR8 raised), 337 m apart, and the way to KL Tower.
3. **Titiwangsa** (PY17 below ground, AG3 with SP3 and MR11 raised), and **Hospital Kuala Lumpur** (PY18).
4. **Bandar Tasik Selatan** (SP15, KT2) with the bus terminal TBS.
5. **KLIA T1 and T2** (KT5, KT6), where visitors arrive, and **Putrajaya Sentral** (PY41, KT3).

For each one: the station, the street in front of it and what it leads to ([job 7b](#7b-one-station-after-the-other)), and at 1 to 3 the walk
between the lines. How to make a walk stands in `docs/handover/walks.md`, under "Make a new place". So far it goes from a station below ground, with one platform in
the middle, up to a raised one. These three are like that in the map data. The other kinds are with C.

Besides, for one session of the Mac:

- **Safari and Firefox**, [job 8](#8-the-new-start-in-safari-and-firefox), with the branch `everything`. Nobody has opened it there yet.
- **The checks for all stations** on the branch `station-checks`: tidy them, so that `npm run check:stations` starts them, and open a pull request.

### The PC: C, in this order

1. **The long test**, while nobody uses the PC: `npm run check:devices` for `main` (`9fff47c`) and for `everything`, in turns, three rounds, a bit more than an hour.
   Each version gets a folder and a build of its own. Never two tests at once, they use the same port. The numbers go into
   [devices.md](devices.md), on the branch `long-test`. Look at the weak phones first. What the Surface measured stands
   [there](devices.md#everything-joined) already.
2. **The rest of `job-4`**, now that the new trains and the avatar are there: one list for all trains, no work for trains outside the view, `fixed()` for their shapes.
3. **The wishes for the shared code:** `docs/handover/joining.md` on `everything`, points 1 to 14, and "Needed from the shared code" in `trx-cochrane.md` and
   `abdullahhukum.md`. Also the spots that flicker most, from the check of A: Bukit Bintang (KG18A, 16 m²), Tun Razak Exchange (15 m²), Merdeka with Pasar Seni (8 m²),
   Muzium Negara and Bukit Bintang's monorail (6 m² each).
4. **The other kinds of walks:** between two raised stations, between two below ground, and from platforms that lie one above the other. First where both stand side by
   side: Tun Razak Exchange (18 m), Putra Heights (21 m), Kwasa Damansara (25 m), Sungai Besi (42 m). Then Bukit Bintang to the monorail (75 m), many people change there.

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
  empty commit "Started by B", with your own letter.
- Push at least once an hour, also what is not finished. What is not pushed, the others cannot see. Only A pushes to `main` and to `everything`.
- Do not start anything that is not on this page. Write the idea into your notes.
- **Files:** B has `src/stations/`, `shared/stations.js`, new files in `src/transit/walks/`, single buildings in `src/landmarks/`, the avatar, the trains, and its
  models in `models/` and `src/models/`. C has all other code, except what turns models from Blender into the game, that is with A. In `parts.js`, `hall.js`,
  `boards.js`, `index.js`, `passage.js` and `tests/stations.test.js` B makes only small additions. Who needs something in the files of the
  other writes it into the notes, under "Needed from the shared code".
- Leave `docs/NEXT.md` and `docs/STATUS.md` alone on a branch. Write into `docs/handover/` and `docs/places/`; A brings it over.
- When a job is done, open a pull request that says what was checked and what was not. Then go on without waiting.

### The way into `main`

Only after the owner's yes. The Mac wrote down that the owner said "Yes, all" there at 15:37. A still needs to hear it in its own chat.

**`everything` is ready.** Then it is one step for A, and all pull requests from 5 to 26 close by themselves.

- **Checked on the Surface on 25 December 2026, 16:15 to 16:50:** 933 of 933 tests, the build, all checks of `station-checks` for the 175 stations. Looked at in the game: the avatar, all
  trains from outside and inside, platforms, halls, the three new walks by day, raised stations by night. No errors. About as fast as `main`
  ([numbers](devices.md#everything-joined)). C joined the same branches, too, solved the clashes in the same way and got the same 933. C's robot made nine trips over the new walks.
- **Not checked:** `npm run check:devices` with everything (the Mac did it without the walks and without the work for weak phones: 57 to 60 pictures a second on all imitated
  devices), a real phone or tablet, Safari, Firefox.
- The file of the city grew from 967 to 1,553 kB (packed 292 to 515), so the build warns. It is only a warning.

**The owner decides**, and nobody has to wait for it:

- May `everything` go into `main` now?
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

With Claude Code: open the folder and write, for example, **"Read Who does what in docs/NEXT.md on origin/main. You are C. Do your job."**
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

**Where it stands.** Built by C in pull request 22, and in `everything`. It draws quicker (`src/world/shortway.js`), does not work out again what never moves, builds stations
in shorter pieces, and leaves out famous buildings that would be only a few dots high. All about it stands in `docs/handover/weak-phones.md`.

**What is known.** On the desktop PC the processor needs 24 to 40 % less time for a picture on "lowest" at KLCC park and Bukit Bintang, 19 to 29 % less on "low", and about the
same where there is little to draw. The pictures are the same, dot by dot. The old way is still there as `game.longWay`, for comparing.

**What is open**

- **The long test**, first in the list of [C](#the-pc-c-in-this-order). Before the work, an imitated weak phone had 28 to 52 pictures a second.
- **The rest of the branch `job-4`:** all trains send their numbers in one list, trains outside the view are skipped, and their shapes get `fixed()`. The same for the avatar.
- `toil` in `src/core/settings.js` decides how a weak phone starts. It has to be measured anew.

**Done when** the imitated weak phone has more pictures a second than `9fff47c` in several runs in turns, no other device has fewer, and `npm test` passes. Real weak
phones are job 1.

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

There are two parts, 7a and 7b. **Who does which station, and on which branch, stands in [Who does what](#who-does-what).**

### 7a. Change trains on foot

In a station with several lines the game has to show how to walk out of one train, which way to go, and which train to take
next. The example of the owner: Masjid Jamek, from the Kelana Jaya Line to the Ampang Line.

**Where it stands.** One walks at 4 of the 20 places where you change from one station to another. There are signs with the number and the colour of the line, arrows
on the floor, and the guide and the lesson say one step at a time. At the other 16 the screen still goes dark, and you stand in the hall of the other station.

| | Places |
| --- | --- |
| **Done** | Masjid Jamek, Pasar Seni, Plaza Rakyat with Merdeka, KL Sentral (LRT) with Muzium Negara |
| Below ground to raised, the tool can do it | Maluri (151 m), Dang Wangi with Bukit Nanas (337 m), Titiwangsa (178 m) |
| Two raised stations | Putra Heights (21 m), Kwasa Damansara (25 m), Sungai Besi (42 m), Glenmarie with Glenmarie 2 (191 m), Bandar Utama (208 m), Sultan Ismail with Medan Tuanku (575 m) |
| Two below ground, or platforms one above the other | Tun Razak Exchange (18 m), Bukit Bintang (75 m), Ampang Park (223 m) |
| With a station on the ground | Putrajaya Sentral (64 m), Hang Tuah (91 m), Chan Sow Lin (121 m), Bandar Tasik Selatan (123 m) |
| At KL Sentral | KLIA Transit, and the monorail through the mall NU Sentral |

The distance is the straight line between the two stations in the map data. How to make a new place: `docs/handover/walks.md`. Look at videos of the real way first.

**Watch out: the Ampang Line and the Sri Petaling Line share the same track** and the same platforms, from Sentul Timur to
Chan Sow Lin (11 stations). After that one goes to Ampang and the other to Putra Heights.

- To a station on the shared part, either train will do. To all others, only the right one.
- In the wrong train: get off at Chan Sow Lin at the latest, and wait there for the right one.
- The Kelana Jaya Line ends at Putra Heights too. So always name the line and the end: "Sri Petaling Line to Putra Heights".

The guide knows this already: it names both lines where either train will do, says "This train goes to Putra Heights. Wait for the one to Ampang", and so does the button.

**Also open:** the guide does not know the bridges that start at a door of the ticket hall, at Bukit Bintang (to Lot 10 and Sungei Wang) and Abdullah Hukum (to
Mid Valley). It still goes down to the street.

**A place is done when** somebody who has never been there walks from the one train into the right next one, and back, without the screen going dark: once with the
guide, once by the signs alone, and on a phone too. Tests play these walks (copy `tests/pasarseni-walk.test.js`), and `npm test` passes.

### 7b. One station after the other

**Where it stands.** All 175 stations are at the right place and height. The stations of each line have a look of their own now, and 14 places were built after photos,
with the street in front of them: see the list in [Who does what](#who-does-what), and `docs/places/`. Elsewhere the streets have shop houses, trees and lamps,
but no bus stops, no signs to the station, no yellow paving for blind people, no parked motorbikes and no food stalls, and the malls look alike and have
no name. Power lines are missing everywhere.

The best examples to copy are `src/stations/bukitbintang.js` and `src/stations/pasarseni.js`, with [the README](../src/stations/README.md). Exits often have places that the data
script made up; the real ones go into `shared/stations.js`.

**What to do for each station, in this order**

1. **The station**: entrances, roof, walls, colours and signs. Some looks serve several stations. The glass entrances of
   Muzium Negara, Pasar Seni and Bukit Bintang are all [inspired by quartz crystals][quartz]. Inside, each of the seven
   underground stations of the Kajang Line [has its own theme][art], for example a bright red wall at Bukit Bintang.
2. **The street in front of it**, where people walk to the train: what is missing above, and the real names of the places next
   to the entrance. The example of the owner is [this 3D Port Klang](https://www.facebook.com/reel/947874611648608): shop
   houses, food tables in the street, motorbikes, signs and power lines.
3. **What it leads to**: malls, schools, hospitals and other places, with their names on them, and the walkway, bridge or
   tunnel to them. They need no inside: the way ends at the door.

**The next stations**, in the order of [the list for the Mac](#the-mac-b). What is close by comes from our own map.

| Station | Leads to |
| --- | --- |
| Maluri (KG22, AG13) | the mall AEON with its Old Wing and New Wing, Sunway Velocity Mall, SMK Yaacob Latiff |
| Dang Wangi (KJ12) with Bukit Nanas (MR8) | the towers and the hotel Renaissance beside it, the way to KL Tower |
| Titiwangsa (AG3, SP3, PY17, MR11) | the temple Wat Meh Liew, KPJ Sentosa Specialist Hospital |
| Hospital Kuala Lumpur (PY18) | the hospital: its buildings begin 25 m from an exit |
| Bandar Tasik Selatan (SP15, KT2) | the bus terminal TBS |
| KLIA T1, KLIA T2 (KT5, KT6) | the airport |
| Putrajaya Sentral (PY41, KT3) | buses into Putrajaya |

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
`npm test` passes. Then write a page into `docs/places/`; A takes the station out of the table.

## 8. The new start in Safari and Firefox

On 24 December the start of the city was built anew: helpers in the background make shapes, and the programs for the
graphics chip are made while the files are still on their way (`src/workshop/`, `src/world/programs.js`, `openCity` in
`src/city.js`). It has been tried in Chrome and in Safari on an imitated iPhone. A real iPhone, Safari on a Mac and Firefox
are still missing. The other people and all cars went away on the same day.

Take the branch `everything` for it: the new trains, the avatar and the quicker way to draw have never been opened in Safari or Firefox.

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

The owner on 25 December 2026: the avatar and the public transport look too common. The Mac made all three parts on the same day. They are in `everything`,
**the owner has to look at them**:

- **The avatar** (pull request 24): one for everybody, a traveller with grey hair, glasses, a batik shirt and a camera. The body is one piece, the feet roll, and in the
  train a hand holds the rail. `docs/handover/avatar.md`
- **The trains** (14): seven different ones, outside and inside, after photos. `docs/handover/trains.md`
- **The stations of each line** (16 to 20): halls, gates, platforms and roofs. `docs/handover/lines.md` and the pages beside it.

**What is left**, when there is time:

- The second kind of train on two lines: Kelana Jaya (Innovia Metro 300, flatter, with blue edges) and KLIA Transit (CRRC "Equator", an oval black face with a purple line).
- What the notes list under "Not built", for example red hanging boards at the older stations below ground, and the long street buildings of Miharja and Pandan Jaya.
- The wishes of these sessions for the shared code are with C.

**Rules that stay:** photos are only looked at, none goes into the game. Names in plain letters, no logos. A car has at most 10,000 triangles close by, 1,600 from some metres away and
250 from far away, the avatar 6,000 and 3,000 on weak devices.

[quartz]: https://en.wikipedia.org/wiki/Muzium_Negara_MRT_station
[art]: https://www.malaymail.com/news/malaysia/2017/07/13/masterpiece-at-seven-mrt-underground-stations/1419623
