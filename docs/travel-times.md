# Published riding times and what the game does

Read on 23 December 2026. "Game" is the riding time in `network.js` (departure to arrival, stops in between included).

## How much to trust the sources

The sources disagree, sometimes by 30 %. There is no single official table that could be read:
MyRapid's line pages came back empty to the reader, and mymrt.com.my refused (403, not tried again).
The Transit app pages show one scheduled train each (probably from the operator's timetable feed, not confirmed).
Chosen targets are marked **target**.

## Sources

| Key | Link |
|---|---|
| ERL | https://www.kliaekspres.com/products-fares/klia-transit (first and last train per station, 39 min, every 15 / 30 min) |
| TA-KJ | https://transitapp.com/en/region/kuala-lumpur/rapid-kl/subway-kjl |
| TA-AG | https://transitapp.com/en/region/kuala-lumpur/rapid-kl/subway-agl |
| TA-SP | https://transitapp.com/en/region/kuala-lumpur/rapid-kl/subway-spl |
| TA-SA | https://transitapp.com/en/region/kuala-lumpur/rapid-kl/subway-sal |
| TA-KG | https://transitapp.com/en/region/kuala-lumpur/rapid-kl/subway-kgl |
| TA-PY | https://transitapp.com/en/region/kuala-lumpur/rapid-kl/subway-pyl |
| WIKI-AGSP | https://en.wikipedia.org/wiki/Ampang_and_Sri_Petaling_lines (41 and 74 min; peak 3 min shared, 6 min branches) |
| T36 | https://www.train36.com/ pages: lrt-kelana-jaya-line, lrt-ampang-line, kl-sentral-to-klcc, kl-sentral-to-masjid-jamek, pasar-seni-to-klcc, kl-sentral-to-putra-heights, tbs-to-masjid-jamek, mrt-bukit-bintang-to-muzium-negara, mrt-bukit-bintang-to-kajang, kajang-to-kl-sentral (all .html) |
| T36-SJ | https://train36.com/lrt-subang-jaya-to-kl-sentral.html |
| FMT | https://www.freemalaysiatoday.com/category/nation/2016/07/16/straight-run-on-lrt-to-putra-heights-tomorrow (Sri Petaling line 65 min) |
| NST-SA | https://www.nst.com.my/amp/news/nation/2026/06/1474433/lrt3-rolls-out-tomorrow (about 70 min, every 8 min at peak, 80 km/h) |
| PT-PY | https://paultan.org/2023/03/15/mrt-putrajaya-line-opens-tomorrow-weve-tried-it-heres-our-experience-and-guide-to-kvs-new-rail-line (Rapid KL: 84 min; peak every 4 to 6 min) |
| KLIA2-PY | https://www.klia2.info/rail/mrt-ssp/ (84 min; peak every 5 min) |
| MRT-F | https://mrt.com.my/g-around/Train_Frequency.htm (Kajang peak every 6 min, Putrajaya 5 min; undated, not MRT Corp) |
| SUN | thesundaily.my/news/1841630 (84 min Gombak to Putra Heights, 2016; seen in search results only, the page did not load) |
| STAR-P | starproperty.my/news/on-track-to-better-connectivity/91697 (Gombak to KLCC 20 to 25 min; search result only) |
| MONO | https://thesmartlocal.my/kl-monorail-guide/ and https://my.trip.com/guide/transport/kl-monorail-guide.html (whole ride 22 to 26 min, 6 to 7 min between trains at busy times) |
| MONO-2 | https://trainstracking.com/malaysia/monorail (5 to 6 min between trains at busy times; search result only) |
| R2R | rome2rio.com (Putrajaya Sentral to TRX 34 min, BTS to Masjid Jamek 16 min; search results only) |

## Whole lines

| Line | Published (min) | Game (min) |
|---|---|---|
| Kelana Jaya, Gombak - Putra Heights | **85** T36, 84 SUN, 98 TA-KJ | 86.2 |
| Ampang, Sentul Timur - Ampang | **36** T36, 41 WIKI-AGSP, 28 TA-AG | 36.2 |
| Sri Petaling, Sentul Timur - Putra Heights | **65** FMT, 74 WIKI-AGSP, 60 TA-SP | 65.0 |
| Shah Alam, Bandar Utama - Johan Setia | 70 NST-SA, 66 TA-SA (**target 68**) | 67.8 |
| Kajang, Kwasa Damansara - Kajang | **88** TA-KG and search results | 87.8 |
| Putrajaya, Kwasa Damansara - Putrajaya Sentral | **84** PT-PY, KLIA2-PY, 68 TA-PY | 83.8 |
| KLIA Transit, KL Sentral - KLIA T2 | **39** ERL | 38.1 |
| KL Monorail, KL Sentral - Titiwangsa | 22 to 26 MONO (**target 24**) | 24 |

## Pairs

| Pair | Published (min) | Game (min) | Off |
|---|---|---|---|
| KL Sentral - KLCC | 12 T36, 13 TA-KJ | 11.5 | -4 % |
| KL Sentral - Masjid Jamek (KJ) | 5 T36 | 4.8 | -3 % |
| KL Sentral - Pasar Seni (KJ) | 3 TA-KJ (whole minutes) | 2.6 | -0.4 min |
| Pasar Seni - KLCC | 8 T36, 10 TA-KJ | 8.3 | +4 % |
| Subang Jaya - KL Sentral | 33 T36-SJ, 35 TA-KJ | 30.0 | -9 % |
| KL Sentral - Putra Heights (KJ) | 53 T36, 62 TA-KJ | 52.9 | 0 % |
| Gombak - KLCC | 20-25 STAR-P, 23 TA-KJ | 20.6 | -6 % to 22 |
| Bandar Tasik Selatan - Masjid Jamek | 17 TA-SP, 16 R2R, 21 T36 | 17.7 | +4 % to 17 |
| Ampang - Masjid Jamek | 19 TA-AG (of a 28 min line) | 25.3 | +33 %, same share of the longer line |
| Bukit Bintang - Muzium Negara | 7 T36, 10 TA-KG | 6.6 | -5 % to 7 |
| Bukit Bintang - Kajang | 45 TA-KG, 37 T36 | 44.5 | -1 % to 45 |
| Muzium Negara - Kajang | 55 TA-KG, 40-44 T36 | 51.8 | -6 % to 55 |
| Tun Razak Exchange - Kajang | 42 TA-KG | 41.6 | -1 % |
| Putrajaya Sentral - TRX | 33 TA-PY, 34 R2R (of a 68 min line) | 39.0 | +15 %, fits the 84 min line |
| Bandar Utama - Stadium Shah Alam | 23 TA-SA | 23.5 | +2 % |
| KL Sentral - Bandar Tasik Selatan | 7 ERL (departure to departure) | 7.15 incl. stop | +2 % |
| KL Sentral - Putrajaya & Cyberjaya | 19 ERL (departure to departure) | 20.5 incl. stop | +8 % |
| KL Sentral - Salak Tinggi | 29 ERL (departure to departure) | 29.4 incl. stop | +1 % |
| KL Sentral - KLIA T1 | 36 ERL (departure to departure) | 36.0 incl. stop | 0 % |

## Time between trains used (seconds)

| Line | Game | Published peak |
|---|---|---|
| Kelana Jaya | 240 (242 real) | **4 min, official file**; 3 min in search results for MyRapid's LRT page and Lowyat March 2026 |
| Ampang, Sri Petaling | 360 each, 180 on the shared track | 6 and 3 min, WIKI-AGSP |
| Shah Alam | 480 (483 real) | 8 min, NST-SA |
| Kajang | 360 (366) | **6 min, official file** and MRT-F; 4 min T36 |
| Putrajaya | 300 (297) | 5 min, KLIA2-PY and MRT-F |
| KLIA Transit | 900 (930) | 15 min, ERL |
| KL Monorail | 420 (421) | **7 min, official file**; 5 to 7 min, MONO and MONO-2 |

## The official timetable file (GTFS)

Read on 28 December 2026: `https://api.data.gov.my/gtfs-static/prasarana?category=rapid-rail-kl`, described at
<https://developer.data.gov.my/realtime-api/gtfs-static>. It is the file of Prasarana. It gives a pattern of riding times and the time between trains,
not the clock time of every train. KLIA Transit is not in it, because Express Rail Link runs that line. All stations of the other seven lines
are in it, with the same codes as here.

Whole line, weekdays, both ways nearly the same. The riding times were only compared. The time between trains of
Kelana Jaya, Kajang and KL Monorail was taken from the file on the same day, as the owner decided. Ampang and Sri Petaling stay: they share tracks, and
it is not clear whether 3 min means each line or both together.

| Line | File (min) | Here (min) | Off | Time between trains at peak, file | Here |
|---|---|---|---|---|---|
| Kelana Jaya | 97.8 | 86.0 | -12 % | 4 min | 4 min, before 3 |
| Ampang | 27.7 | 36.2 | +31 % | 3 min | 6 min |
| Sri Petaling | 59.9 | 65.0 | +9 % | 3 min | 6 min |
| Shah Alam | 65.6 | 67.8 | +3 % | 8 min | 8 min |
| Kajang | 88.1 | 87.9 | 0 % | 6 min | 6 min, before 4 |
| Putrajaya | 67.9, without stops | 83.9 | see below | 5 min, back 4 min | 5 min |
| KL Monorail | 25.7 | 24.0 | -7 % | 7 min | 7 min, before 6 |

- **Putrajaya:** the file has no waiting time at the stations in between (0 seconds at 35 of 36). With 32 seconds at each of the 34 stations on the way it would be 86 min.
  So it does not speak against the 84 min of the other sources.
- **Kelana Jaya and Ampang** are really open: the file and the press differ, and the file counts only 15 and 18 seconds at a station.
- **Kajang:** the whole line fits, single legs do not (33 seconds off on average). In the file every leg of this line is a whole number of minutes, so they look rounded.
- **TA-** above shows nearly the same times as this file. So it is most likely the same source, not a second one.

## Not modelled

Temporary arrangements of 2026 (change of train on the Ampang line at Chan Sow Lin, fewer trains on the
Kelana Jaya line) are left out. The game runs the normal service.
