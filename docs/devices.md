# How smooth it is on which device

Results of **Check this device** (on the first screen of the game). It goes to four places: the KLCC park, Bukit Bintang on
foot, Jalan Alor running, and a ride on the monorail. "Even" is the share of pictures that came on time.
Add a line for every device you try, newest first. How to do it: [job 1](NEXT.md#1-real-phones-and-tablets).

## Real devices

| Date | Device | Browser | Pictures a second | Even | Level | Errors |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-24 | Mac with M5 chip, window of 1280 × 785 | Firefox 162 | 75 at every place (screen of 75 Hz) | 100 % | high, chosen by the game | none |
| 2026-12-24 | The same Mac, window of 1366 × 768 at 2 | Safari 27.3 | 59 at every place | 99 % | medium, chosen by the game | none |
| 2026-12-24 | Phone Xiaomi 21061110AG (Dimensity 1100, Mali-G77, 8 GB), Android 13 | Chrome 159 | 61 at every place | 100 % | low, chosen by the game | none |
| 2026-12-24 | The same phone, level chosen by hand | Chrome 159 | 59 | 97 % | medium | black sky |
| 2026-12-24 | Laptop, Intel i5-1135G7 with Iris Xe, window of 1366 × 768 | Chrome 159, hidden | 60 (monorail 53) | 95 % (monorail 88 %) | medium | not noted |
| 2026-12-24 | The same laptop, window of 1920 × 1080 | Chrome 159, hidden | 52 (park and monorail 30 to 33) | 95 % (Jalan Alor 86 %) | medium | none |

No real iPhone and no tablet yet.

## Imitated devices

A hidden Chrome on the laptop above, with the screen of the other device and its processor slowed down. Points say how fast the
processor is, counted like Google Lighthouse: a good phone of 2019 has 800 to 1200, a cheap one about 500, a very weak one 100.
The graphics chip cannot be slowed down, so real phones can be slower than this.

| Date | Device | Points | Pictures a second | Even | Level | Errors |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-24 | Phone 390 × 844 at 3 | 1072 | 60 | 100 % | low | none |

Before the small map became faster, on the same day. [Job 2](NEXT.md#2-all-imitated-devices) measures them again:

| Device | Points | Pictures a second | Even | Level |
| --- | --- | --- | --- | --- |
| Phone 360 × 640 at 2 | 230 to 500 | 29 | 90 % | low |
| Phone 360 × 640 at 2 | 240 to 380 | 29 | 93 % | lowest |
| Phone 360 × 640 at 2 | about 150 and less | 45 to 53 | 93 to 95 % | light version |
| Phone 360 × 640 at 2 | about 100 | 39 | 88 % | light version |
| Tablet 820 × 1180 at 2 | slowed down 2 times | 60 | 98 % | not noted |
| Old laptop 1366 × 768 | slowed down 4 times | 29 | 94 % | not noted |

## Imitated iPhone

The iOS Simulator on the Mac above. It has the Safari of a real iPhone but the speed of the Mac. So this says that everything
works, not how smooth an iPhone is.

| Date | Device | Browser | Pictures a second | Even | Level | Errors |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-24 | iPhone Duo, folded, 382 × 580 at 3 | Safari, iOS 27.2 | 60 at every place | 100 % | medium | none |
