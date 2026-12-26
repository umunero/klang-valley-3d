# Robot, pictures and measuring

Small tools from the work on the stations, 25 and 26 December 2026. A hidden Chrome plays the game: it walks with the guide, takes pictures and measures.
They were made beside other work. They run, but nobody has tidied them, and they are not part of `npm test`. That comes before they go into `main`.

For pictures inside a station `npm run look` is enough, it is part of `main`. These tools are for the rest: walks, trips, two versions side by side, speed.

## Begin

The tools test the version of the game they lie in. So put them into the branch you want to look at. They are not part of it: leave them out of your commits.

```
git fetch origin
git restore --source=origin/test-tools -- scripts/robot
npm ci
npm run build
cd scripts/robot
```

Start everything in `scripts/robot`. Pictures go to `shots/` there, git leaves that folder out.

- **Chrome** is looked for in the usual places. `CHROME=<path>` names another one.
- **No graphics chip**, as on most computers in the cloud: put `ANGLE=swiftshader` before the command and `level=lowest` behind it. A walk also wants `extra=15 limit=300`: more
  steps for each picture, and more time. The first walk below took 2 minutes 20 seconds that way, four pictures with `eyeshots.mjs` 20 seconds, on a PC with 8 cores. Start one at a
  time, drawing takes all cores.
- **Speed** is only worth something on a computer that does nothing else.

## The ones you need most

| What you want | Command |
| --- | --- |
| Walk with the guide from a platform out to the street | `node on.mjs dist lead.mjs c-out KG18A 0 -3.4 out 1 every=4 limit=100` |
| The same from the street to a platform, as a phone, by night | `node on.mjs dist lead.mjs f-in KG18A 0 -3.4 in 4 goal=KG17 every=4 limit=100 phone level=lowest night` |
| All pictures of a walk on one sheet | `node sheet.mjs shots/c-out.jpg shots/c-out 4 640` |
| A trip: walk to the train, ride, get off | `node on.mjs dist trip.mjs t1 KJ14 0 KJ10` |
| Pictures through somebody's eyes, below the ground | `node eyeshots.mjs v=dist out=shots/eyes.png spots=spots/eyes.json cols=2` |
| Pictures in the street and at raised stations | `node spotshots.mjs v=dist out=shots/street.png spots=spots/street.json` |
| Pictures from the air | `node air.mjs v=dist out=shots/air.png spots=spots/air.json` |
| Where do two versions look different? | `node cross.mjs a=before b=dist out=shots/cross` |
| How long the graphics chip needs for a picture | `node gpu.mjs versions=before,dist spots=spots/eyes.json` |
| How much processor time the game needs | `node cpu.mjs versions=before,dist` |
| Holes and walls seen from behind, in the ticket hall of KG18A | `node bukitbintang/holes.mjs` |
| All tests in three parts at once, and the build | `bash suite.sh ../.. /tmp/logs` |

- `dist` is the build of this folder. `before` is any older build that you put into `builds/before`, for example with `mkdir -p builds && cp -r ../../dist builds/before`.
- `KG18A` is the code of a station, `0 -3.4` a place on its platform, `out 1` the exit: 0 is the first one in the list of the station. At the new Bukit Bintang 0 to 4 are
  A, C, D, E and F.
- A place in a station is `u, v`: metres along the station and across, from its middle. `spots/` has an example for each kind of picture, the first line of each script says
  what the numbers are.

## What `lead.mjs` answers

The last picture is `99 end.jpg`, and `text` is what the guide says there. Out: it should say "You have arrived at a shop". In: the player should stand in front of the
train doors, or be on the train. `back`: how often the arrow went back to a point it had shown before, `backAt` says where. `bad`: nothing was drawn, or somebody jumped.
"stands still" comes with the walls around that place. `trace=1` writes every point of the arrow into `shots/<name>/trace.txt`.

A walk that arrives does not prove that the station is right. Look at the pictures.

## Steer it by hand

Start the game with `npm run dev:still`, then:

```
node drive.mjs 5191 start level=high
node drive.mjs 5191 at KG18A 0 10
node drive.mjs 5191 go "0 12; 90 5"
node drive.mjs 5191 look 45 0.1
node drive.mjs 5191 close
```

Each command gives the path of a picture. The other commands stand at the top of `drive.mjs`.

## All of them

The first line of each script says how it is started. Those with a star want a running game: start them through `on.mjs`, or give the address in `GAME`.

- **Walks:** `lead`\*, `trip`\*, `around`\* (into a station from every side), `pairs` (every platform of a hub to every other), `odd` (asks the guide in the middle of a way),
  `skip` (the button that skips a walk), `streetstuck` (out of the exits to places around them), `crossover` and `between` (over to the other platform), `stuck` and `askspot`
  (one place).
- **The lesson and the texts:** `coachtrip`, `early`, `overlap`, `lessonwalk`, `mapcard`, `names`, `phonewalk`.
- **Pictures:** `eyeshots`, `spotshots`, `walkshots` (a way on foot between two stations), `air`, `inside`\*, `sheet`, `ends`, `crop`, `pave` (the pavements of the map).
- **Two versions side by side:** `cross`, `crosstrains`, `dots`, `same`.
- **Speed:** `gpu`, `cpu`, `cost`, `mini` (small map), `profile`, `drawprofile`, `drawn`, `longs`, `building`, `piece`, `pieces`, `pending`, `ready`, `first`, `tile-time`.
- **`bukitbintang/`:** the new MRT station Bukit Bintang, without a browser. They need a branch that has this station, like `bukitbintang-mrt`; `main` does not yet: `holes`, `joints`, `unseen`, `ray`,
  `slip`, `at`, `land`, `count`, `steps`, `hallsteps`, `boards`.
- **`masjidjamek/`:** the way on foot at Masjid Jamek. With a browser: `again`\*, `wall`\*, `v-skip`\*, `where`\*, `afterjump`. The others only calculate.
- **Used by the others:** `chrome`, `served`, `on`, `free`, `walker.js`, `hands.js`, `probe.js`, `live`, `peek` (looks into a hidden browser that hangs), `suite.sh`.

## What was tried and what not

Each script ran from this folder on 26 December 2026, on Windows 11 with Chrome and an RTX 4060: `masjidjamek/`, the trips and the lesson on `main` (`fbc1444`), the others on the
branch `bukitbintang-platforms` (`f561a14`), which has the new Bukit Bintang. Without the graphics chip only `lead.mjs` and `eyeshots.mjs` were tried. Not tried: Linux and Mac.
