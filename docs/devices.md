# How smooth it is on which device

Results of **Check this device** (on the first screen of the game). It goes to four places: the KLCC park, Bukit Bintang on
foot, Jalan Alor running, and a ride on the monorail. "Even" is the share of pictures that came on time.
Add a line for every device you try, newest first. How to do it: [job 1](NEXT.md#1-real-phones-and-tablets).

## Real devices

All these devices still had other people and cars to show. Since the evening of 24 December 2026 there are none, so the same
devices have less to do now: see [below](#without-people-and-cars).

**Lines with a star are older than one more repair and have to be measured again.** Until then trees and street lamps close to
the player were drawn in a wrong place, and every second far tree was missing. So these devices had less to draw.

| Date | Device | Browser | Pictures a second | Even | Level | Errors |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-24 | Laptop, Intel i5-1135G7 with Iris Xe, on its charger, window of 1366 × 768, four runs | Chrome 159, hidden | 58 to 59 (busiest places 52 to 58) | 96 to 97 % (monorail 86 to 97 %) | medium, chosen by the game | none |
| 2026-12-24 | The same laptop, window of 1920 × 1080 | Chrome 159, hidden | 56 (monorail 53) | 94 % (monorail 87 %) | medium, chosen by the game | none |
| 2026-12-24 | The same laptop on battery, at a fifth of its speed, window of 1366 × 768 | Chrome 159, hidden | 59 (Jalan Alor 54, monorail 56) | 96 % (Jalan Alor 92 %) | low, chosen by the game | none |
| 2026-12-24 | Mac with M5 chip, window of 1366 × 768 at 2 | Safari 27.3 | 59 (park and Bukit Bintang 57) | 98 % | medium, chosen by the game | none |
| 2026-12-24 | The same Mac, window of 1280 × 785 | Firefox 162 | 75 at every place (screen of 75 Hz) | 100 % | high, chosen by the game | none |
| 2026-12-24 * | iPhone, window of 393 × 663 at 3, low power mode on | Safari 27.3 | 30 at every place | 99 % | lowest, chosen by the game | none |
| 2026-12-24 * | The same iPhone, second visit | Safari 27.3 | 60 at every place | 99 % | low, chosen by the game | none |
| 2026-12-24 * | The same iPhone, first visit | Safari 27.3 | 60 (park 30, Bukit Bintang 53) | 97 % (Bukit Bintang 88 %) | low, chosen by the game | none |
| 2026-12-24 * | Phone Xiaomi 21061110AG (Dimensity 1100, Mali-G77, 8 GB), Android 13 | Chrome 159 | 61 at every place | 100 % | low, chosen by the game | none |
| 2026-12-24 * | The same phone, level chosen by hand | Chrome 159 | 59 | 97 % | medium | black sky (mended since then, but not tried again on this phone) |

No tablet and no weak phone yet. The three lines of the laptop are the only ones with the version of the evening of 24 December,
see [At a new place](#at-a-new-place). In the afternoon it had 52 to 55 pictures a second, and only 28 to 36 on the monorail.

At the first visit the game also has to guess how sharp the picture can be. It guessed too much: the first seconds ran at 30
pictures a second, in the larger window the first 23 seconds. Now it knows what a picture costs the graphics chip and starts with
60, a little less sharp. After some even seconds it takes the sharpness back by itself.

The iPhone began its first visit with 30 pictures a second and went up to 60 about 20 seconds after the city was ready. The
test of the processor gave only 0.16 there, so the game was careful. Most likely that comes from the address: since iOS 27 an
iPhone runs the code of a page with plain `http` much slower, on purpose
([WebKit bug 324968](https://bugs.webkit.org/show_bug.cgi?id=324968)). On the imitated iPhone it was four to five times. Online,
with `https`, iPhones should be faster than this table says.

In low power mode an iPhone shows 30 pictures a second at most, and the game kept up with all of them. The screen goes dark
after half a minute without a touch, and that stops the check. So the check now asks for a touch in time.

## At a new place

The check starts to count a moment after each arrival, so it did not show this: at a new place the pictures stood still again and
again. Measured on the laptop on battery, at a fifth of its speed. It jumped to five places and ran for 8 seconds at each.

| Level | | Pictures a second | Longest standstill | Standing still |
| --- | --- | --- | --- | --- |
| medium | before | 13 to 29 | 2.3 s | 7 to 48 % of the time |
| medium | now | 46 to 59 | 0.18 s | 0 to 2 % |
| low | before | 42 to 57 | 1.1 s | 3 to 23 % |
| low | now | 56 to 60 | 0.18 s | 0 to 2 % |

There were three causes:

- The helpers painted the ground of new places with the graphics chip, up to 0.4 s for one picture, and the city had to wait.
- After a jump the light went on while the chip was still behind.
- On the monorail the game went down to 30 pictures a second, although a few dots less were enough for 60.

On the levels "low" and "lowest" a jump to some stations, KLCC among them, stayed dark for 14 s. Now it takes 2 to 3 s there.

## Imitated devices

A hidden Chrome on the laptop above, with the screen of the other device and its processor slowed down. Points say how fast the
processor is, counted like Google Lighthouse: a good phone of 2019 has 800 to 1200, a cheap one about 500, a very weak one 100.
The graphics chip cannot be slowed down, so real phones can be slower than this.

| Date | Device | Points | Pictures a second | Even | Level | City ready after | Errors |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-24 | Good phone, 390 × 844 at 3 | 995 | 60 (Bukit Bintang 55) | 98 % (Bukit Bintang 91 %) | low | 7 s | none |
| 2026-12-24 | Cheap phone, 360 × 640 at 2, three runs | 511 to 560 | 33, 34 and 60 | 89, 94 and 100 % | low | 7 to 9 s | none |
| 2026-12-24 | Weak phone, 360 × 640 at 2 | 314 | 58 (monorail 52) | 94 % (monorail 87 %) | lowest | 8 s | none |
| 2026-12-24 | Very weak phone, 360 × 640 at 1.5 | 108 | 55 | 95 % | light version | no city | none |
| 2026-12-24 | Tablet, 820 × 1180 at 2, two runs | 951 and 1012 | 56 and 57 (monorail 49 and 57) | 89 and 96 % | low | 6 to 8 s | none |
| 2026-12-24 | Old laptop, 1366 × 768 | 834 | 60 | 99 % | low | 7 s | none |

All of them with the version of the late evening. The laptop was unsteady then: while it charged its battery, its own speed
jumped between 400 and 2,600 points within minutes, and the imitated devices jumped with it. The cheap phone shows it best: 34
and 60 pictures a second with the same version, five minutes apart.

"City ready after" is the first visit, when the browser has to make every program for the graphics chip. It keeps them, so the
next visit is faster. The fronts of the houses get their last details some seconds later, on the weak phone after 16 to 18
seconds. The check waits for that.

The lesson with From and To works at once, while the city is still loading. A phone with about 200 points showed the city with only
14 to 19 pictures a second. So devices below about 270 points now start with the light version, and can still ask for the city.
The weak phone is close to that limit: in an earlier run it got the light version, with 53 pictures a second.

## Without people and cars

In the evening of 24 December 2026 the owner took out the other people and all cars. Walls that nobody can see, between two
houses, are left out too. So the numbers above are older than that. A hidden Chrome on the Mac with the M5 chip compared both, in
turns. That Mac is much faster than the laptop above, so its numbers belong only to each other.

**Work for one picture**, at the park, Bukit Bintang, Jalan Alor, an underground platform and in the monorail together. Each
version ran four times, and the best run counts: the Mac slows itself down when it has little to do.

| Level | Calculating | All work of the processor | Drawing calls | Triangles |
| --- | --- | --- | --- | --- |
| medium, 1366 × 768 | 65 % less | 30 % less | 15 % fewer | 29 % fewer |
| low, 360 × 640 at 2 | 53 % less | 20 % less | 7 % fewer | 19 % fewer |

On "low" the page also needs about 25 MB less memory.

**The imitated devices**, all with the new start of the city: with people and cars, and now. No errors, and 60 pictures a
second where nothing else is said.

| Device | Points | Even | Level | City ready after |
| --- | --- | --- | --- | --- |
| Good phone | 1214, 1076 | 100 %, now 100 % | medium | 1.9 s, now 1.8 s |
| Cheap phone | 551, 602 | 100 %, now 100 % | low | 2.9 s, now 2.4 s |
| Weak phone | 323, 329 | 99 %, now 99 % | lowest | 4.6 s, now 4.2 s |
| Very weak phone | 113, 107 | 98 %, now 97 % (56 pictures) | light version | no city |
| Tablet | 1028, 1110 | 100 %, now 100 % | low | 1.6 s, now 1.4 s |
| Old laptop | 725, 696 | 99 %, now 100 % | low | 1.9 s, now 2.1 s |
| Laptop, 1366 × 768 | 4405, 4646 | 100 %, now 100 % | high | 1.1 s, now 1.0 s |
| Desktop, 1920 × 1080 | 4688, 4555 | 100 %, now 100 % | high | 1.2 s, now 1.1 s |

So this Mac is fast enough for both. What the change is good for shows in the table before: slower devices have that much more
time left for every picture.

## Imitated iPhone

The iOS Simulator on the Mac above. It has the Safari of a real iPhone but the speed of the Mac. So this says that everything
works, not how smooth an iPhone is. Its graphics cannot compare depths: on the levels "medium" and "high" the whole city lies
in shade there. A tiny test without the game shows the same, so that is the simulator and not the game.

| Date | Device | Browser | Pictures a second | Even | Level | Errors |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-24 | iPhone Duo, folded, 382 × 580 at 3, with the new start, without people and cars | Safari, iOS 27.2 | 60 at every place | 100 % | medium | none |
| 2026-12-24 | The same before that | Safari, iOS 27.2 | 60 at every place | 99 % | medium | none |

The city was ready after 1 to 3 seconds. While it was loading, From and To answered every letter within 33 milliseconds.
