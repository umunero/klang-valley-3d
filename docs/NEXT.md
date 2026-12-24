# Open jobs

Every job stands on its own, so several devices can work at the same time. The heavy ones are here so that the
computer on which the game was made does not have to do them.

| Job | What it needs | Load | Time |
| --- | --- | --- | --- |
| [1. Real phones and tablets](#1-real-phones-and-tablets) | a phone, and a computer in the same Wi-Fi | light | 5 minutes a phone |
| [2. All imitated devices](#2-all-imitated-devices) | a computer with Chrome that does nothing else | heavy | 12 minutes |
| [3. Firefox and Safari](#3-firefox-and-safari) | Firefox; a Mac, iPhone or iPad for Safari | medium | half an hour each |
| [4. More even pictures on computers](#4-more-even-pictures-on-computers) | a computer with a simple graphics chip | heavy | open |
| [5. Put it online](#5-put-it-online) | a decision of the owner | light | 10 minutes |
| [6. Nicer looks](#6-nicer-looks) | nothing special | medium | open |

## Start

You need [Node.js](https://nodejs.org) 22.12 or newer and [git](https://git-scm.com).

```
git clone https://github.com/umunero/klang-valley-3d.git
cd klang-valley-3d
npm install
npm test
```

With Claude Code: open the folder and write, for example, **"Do job 2 in docs/NEXT.md"**. The rules of the project are in
[CLAUDE.md](../CLAUDE.md); Claude reads them by itself.

**So that nobody gets in the way of the others:** take one job, work on a branch with its name (`git switch -c job-2`),
push the branch and open a pull request. Results of devices go into [devices.md](devices.md), one line each. Delete a job
from this page when it is done.

## 1. Real phones and tablets

The most important job. One Android phone was very smooth (see [devices.md](devices.md)), but that was before near trees,
people and lamps were drawn at the right place, so it has to be measured again. An iPhone, a tablet and a weaker phone are
missing.

1. On the computer: `npm run build`, then `npm run preview -- --host`. It prints an address like `http://192.168.0.10:4173`.
   If the phone cannot open it, allow Node.js in the firewall of the computer for private networks.
2. On the phone, in the same Wi-Fi: open this address and press **Check this device**. Leave the page open for about a
   minute, until the result is there.
3. Press **Copy the result** and send the text to the computer. Put a line into [devices.md](devices.md).
4. Then play for five minutes: plan a trip from KLCC to Bukit Bintang, practise it in the city, ride a train, turn the
   phone, go to another app and come back.

**Done when** an iPhone, a tablet and a weak Android phone show 27 pictures a second or more, more than 75 % even, and no
errors. That is what the game itself calls "Smooth on this device".
**If not:** the result names the places that were slow. Go on with job 4.

**Also try the level "medium"** (the button with the sliders, "Picture quality") on a good phone, and check again. The sky must
not be black, and the result must not name anything under "Errors". If it is as smooth as "low", such phones may get
"medium" by themselves: lower the chip speed 0.75 in `levelFor` (`src/core/settings.js`) to a little below the speed of that
phone (the result names it).

## 2. All imitated devices

1. Close everything else on the computer. `npm run build`
2. `npm run check:devices` runs the check on eight imitated devices, one after the other, and writes `check-results/`.
   `npm run check:devices -- phone` takes only those with "phone" in the name.
3. Put the table into [devices.md](devices.md).

**Done when** every device has "Smooth" or "Very smooth" and no errors. A very weak phone gets the light version (lesson and
map); that is intended. **If not:** look at the text and the picture of that device in `check-results/`, then job 4.

## 3. Firefox and Safari

Nobody has opened the game in these two yet. For every browser:

1. `npm run build`, `npm run preview`, open the address with `?check` at the end. The check has to end with "No errors", and
   every place has to say "picture fine".
2. Look at the city by day and by night, a station under the ground, a train from inside. Compare with
   [the pictures](pictures). Listen: steps, trains, doors, the voice.
3. Do the lesson and one whole practice trip.
4. On an iPhone or iPad also: turn the device, go to another app and come back, try it with the low power mode on.

**Done when** all of this works in Firefox and in Safari (Mac and iPhone), with a line each in [devices.md](devices.md).
What only older browsers lack belongs into `src/core/old.js`.

## 4. More even pictures on computers

**Where it stands.** On a laptop with Intel Iris Xe graphics the game runs with 52 to 60 pictures a second. Two places are not
even enough: Jalan Alor (86 to 92 %) and the ride on the monorail (88 %). On a screen of 1920 × 1080 the park and the
monorail go down to about 30 pictures a second, although the chip could do more with a little less sharpness.

**What is known**

- At 1366 × 768 on the level "medium" the graphics chip needs 10.6 to 12.6 ms for a picture; there are 16.7 ms. Dark corners take
  1.7 to 2.7, the glow 0.3 to 2.4, smooth edges (4 samples) 2.2 to 3.5, shadows nearly nothing. The rest is about
  5.5 ms and 5.9 ms for every million dots.
- `firstStep` in `src/core/looks.js` guesses the first sharpness with older numbers: 2.7 ms and 6.5 ms for a million dots
  (`dots` in `src/core/settings.js`). On "high" 9 and 7.3 were measured. So the start is too sharp, and
  `src/core/pace.js` has to correct it while you play.

**Ideas**: put the measured numbers into `firstStep`. Give glow and dark corners a step of their own before the pictures a second
are halved. Give phones and tablets the level "medium" only from a chip speed of about 1.

**How to find the cause of late pictures.** In the console of the browser, `game.tally = (now) => …` is called at every picture;
count those that come later than 1.5 times the usual. Then switch off one part after the other for some seconds, for
example `game.ui.minimap.update = () => {}`, always in turns with everything switched on. That is how the small map was found: it
made 26 % of the pictures late while you turned, now it is 1 %.

**Done when** `npm run check:devices -- laptop` and `npm run check:devices -- desktop` show 95 % even or more at every place, and
`npm test` passes.

## 5. Put it online

Only when the owner says so, and only the owner can choose:

- **GitHub Pages**: free only for a public repository. Then everybody can see the code too.
- **Vercel**: works with a private repository. The free plan is for personal, non-commercial use.

The steps are in the [README](../README.md#put-it-online); all settings are ready. Nobody has tried them yet, so afterwards
open the page on a phone and press **Check this device**. A public repository should also get a licence for the code; that is a
decision of the owner. The map data keeps its own licence (ODbL), named in the README.

## 6. Nicer looks

None of this is necessary. In the order of what one notices first:

- People stand on the ground without a soft dark spot on the levels "low" and "lowest", so they seem to float a little.
- Traffic lights work but have no poles.
- Shops are typical ones, not the real shop of each address.
- Nobody has looked closely at trains that turn round at the end of a line, or at the edges between map tiles.
- Nobody has tried by hand to sit down in a train, or listened to the sounds.
