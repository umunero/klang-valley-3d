# Buses, vans and taxis of public transport: notes, 28 December 2026

The vehicles of public transport that drive on the road. The trains are not here, they have [their own note](trains.md).
All are made in code after photos. No model and no picture of others is in them.

**At the hub of Pasar Seni seven buses stand at their bays** since 28 December 2026: the owner asked for them. Nobody sits in them and none of them drives, because the owner wants no traffic
(24 December 2026). Nothing in the game loads the other vehicles, so they cost the players nothing. See [Buses at a hub](#buses-at-a-hub).

## Look at them

- **The showroom**, a page of its own: `npm run dev`, then open `/dev/road.html`. Turn a vehicle with a finger, the mouse or the arrow keys, come nearer with two fingers, the wheel or
  `+` and `-`. The buttons: night, lamps, inside (in a double decker first upstairs, then downstairs), all together. `/dev/road.html#gokl` opens one of them. The avatar stands beside it, so one sees how big it is.
- `npm run build:showroom` writes the same page into `check-results/showroom/`. It can be put online as a private page.
- `npm run look:vehicle -- higer` takes fifteen pictures, day and night, near and far, and puts them on one sheet. How to take a single picture from any place, or to lay the
  vehicle over a real photo, stands at the top of `scripts/look-vehicle.mjs`.
- `/dev/fleet.html?road` is the test page of the cars with these vehicles.

## What there is

"Guessed" means: no photo shows it. It is made plain, like on similar vehicles. A photo of the real thing would help.

| Name in the code | What it is | Size in the game | Measured on (Wikimedia Commons) | Guessed or left out |
| --- | --- | --- | --- | --- |
| `higer` | Rapid KL bus: Higer KLQ6129G | 12.0 × 2.55 × 3.2 m, axles 6.1 m apart | [front](https://commons.wikimedia.org/wiki/File:Rapid_478_Higer_KLQ6129G_at_Pasar_Seni.jpg), [front and left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_Higer_KLQ6129Q_%28RAPID454%29_at_Pasar_Seni_serving_route_751_%2820251021_145048%29.jpg), [left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_Higer_KLQ6129G_%28RAPID431%29_at_Pasar_Seni_serving_route_751_%2820250806_114105%29.jpg), [from above](https://commons.wikimedia.org/wiki/File:Rapid_KL_Route_T722_and_T725_Buses_at_Jambatan_Kota_LRT_Station.jpg), [inside of a bus of Rapid KL](https://commons.wikimedia.org/wiki/File:Inside_Rapid_KL_bus_%28220713%29.jpg) | The lower half of the rear |
| `foton` | New electric bus of Rapid KL, here as the shuttle of the BRT Sunway: Foton AUV C12 (BJ6129EVCA) | 12.0 × 2.55 × 3.4 m, axles 5.9 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_Foton_AUV_C12_BJ6129EVCA_%28RAPID733%29_at_Setia_Jaya_BRT_station_serving_BRT_Sunway_Line_%2820260925_190806%29.jpg) | The right side, the rear, the roof seen from above, the inside, the picture behind the second door |
| `dragon` | Short electric bus of Rapid KL: Golden Dragon XML6825JEV | 8.25 × 2.4 × 3.25 m, axles 4.6 m apart. The number plate (0.52 m wide) gave the scale | [front and left side](https://commons.wikimedia.org/wiki/File:Golden_Dragon_XML6825JEV_at_Pasar_Seni.jpg) | The right side, the rear, the roof seen from above, the seats, the small print between the doors, the words that begin behind the rear wheel (the photo ends there) |
| `dragonlong` | Short bus of line 750: Golden Dragon with a number plate of Johor, from the company Handal Indah. No source names the type | 8.8 × 2.5 × 3.1 m, axles 4.28 m apart. The width is taken, the rims (22.5 inch) agree with it, the rest is measured on the photos. The length may be 10 cm off | [front and right side](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_Handal_Indah_JXK4863_750_2025-01-28.jpg), [the same](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_Handal_Indah_JXK4868_750_2025-01-28.jpg) | The left side but for the front door, the rear below its window, the top of the roof, the seats |
| `sks` | Bus that Rapid KL hires: Sksbus SA12-300 | 12.0 × 2.52 × 3.2 m, axles 5.9 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_Sksbus_Sa12-300_%28JNU6087%29_%28leased_from_CWL%29_at_Pasar_Seni_serving_route_851_%2820251021_144853%29.jpg) | The right side, the rear, the roof seen from above. The words on the display cannot be read on the photo: they are those of route 851 |
| `k310` | Boxy bus of Rapid KL with a number plate of Johor: Scania K310IB | 12 × 2.54 × 3.39 m, axles 5.92 m apart. Only the length is taken, the rest is measured on the photo | [front, right side and roof](https://commons.wikimedia.org/wiki/File:Rapid_KL_Scania_K310IB_route_753_passing_Pusat_Komersial_Seksyen_7_%28Timur%29_bus_stop.jpg) | The left side, the rear, the inside |
| `b8l` | Double decker in red, white and blue: Volvo B8L, body by Gemilang | 12.0 × 2.55 × 4.2 m, axles 5.74 and 1.41 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:RapidKL_Volvo_B8L_bus.jpg), [the same from near](https://commons.wikimedia.org/wiki/File:Volvo_B8L_Gemilang_VGG9506_%40_640%2C_Pasar_Seni_20230710.jpg), [front and right side](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_RapidKL_VFJ4927_600_2025-01-28.jpg), [the same, line 600](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_RapidKL_VGN2850_600_2025-01-28.jpg), [front](https://commons.wikimedia.org/wiki/File:Volvo_B8L_BET7.jpg), [rear and left side](https://commons.wikimedia.org/wiki/File:Volvo_B8L_on_BET7_route.jpg), [upper deck inside](https://commons.wikimedia.org/wiki/File:Rapid_KL_Volvo_B8L_bus_interior_seats_%28220714%29.jpg) | The roof seen from above, the lower left corner of the rear, the lower deck inside, the staircase (a plain box) |
| `enviro500` | Double decker in the older cream colours: Alexander Dennis Enviro500 MMC | 12.0 × 2.55 × 4.2 m, axles 5.83 and 1.44 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:RapidKL-RapidBus-ADL-Enviro500MMC.jpg), [front and right side](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_RapidKL_WB5634U_420_2025-01-28.jpg), [front](https://commons.wikimedia.org/wiki/File:Single_Deck_and_Double_Deck_Assembled_by_DEFTECH_for_Prasarana.jpg) | The rear, the roof, the inside |
| `scania` | Older Rapid KL bus in cream: Scania K-series. The same body also stands on MAN chassis | 12.0 × 2.52 × 3.34 m, axles 5.92 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:RapidKL_Route_451_%28WA9479M%29_in_MRT_Putrajaya_Sentral_%28241029%29.jpg), [front and right side](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_RapidKL_WVC3470_421_2025-01-28.jpg), [shape](https://commons.wikimedia.org/wiki/File:Rapid_KL_bus_%28WVA_3152%29_on_route_751_at_KL2213_Hab_Pasar_Seni_%28Platform_B%29%2C_Kuala_Lumpur_20240307_120817.jpg) | The rear, the top of the roof, the far end of the left side |
| `scanianew` | The same Scania (K250UB) in the colours of today, with other lamps and mirrors | the same as `scania`. The front of the photo is about 6 cm higher than that of the model | [front and left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_Scania_K250UB_%28WB3644K%29_at_Pasar_Seni_serving_route_650_%2820260110_154318%29.jpg) | The right side, the rear, the end of the box on the roof |
| `feeder` | MRT feeder bus: Volvo B7RLE, body by Gemilang | 12.1 × 2.52 × 3.46 m, axles 6.13 m apart | [left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_bus_route_T772_%28VH_4925%29_at_SA1020_MRT_Kwasa_Sentral_%28Pintu_A%29_Bus_Stop%2C_Shah_Alam_20240120_093340.jpg), [right side](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_RapidKL_VH2544_T407_2025-01-29.jpg), [front](https://commons.wikimedia.org/wiki/File:Gemilang_bodied_Volvo_B7RLE_for_MRT_Feeder_bus.jpg), [rear](https://commons.wikimedia.org/wiki/File:Rapid_KL_bus_route_T807_%28VAF_5766%29_at_PJ387_MRT_Surian_%28Pintu_A%29_Bus_Stop%2C_Petaling_Jaya_20240120_155753.jpg), [roof](https://commons.wikimedia.org/wiki/File:Rapid_KL_VH_4925_T811_at_PJ539_1_Powerhouse_bus_stop%2C_Bandar_Utama_20260411_141103.jpg), [inside](https://commons.wikimedia.org/wiki/File:Rapid_KL_Route_T772_Volvo_B7R_Interior_Backseat_View.jpg) | The logo of the MRT is left out, the lines with telephone and web address are bars |
| `lrtfeeder` | LRT feeder bus in pink: Volvo B7RLE | 12.0 × 2.55 × 3.2 m, axles 6.23 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_bus_%28WPV_6605%29_on_route_T601_at_SJ237_Terminal_Puchong_Utama_Bus_Stop%2C_Taman_Puchong_Utama_20240221_123756.jpg), [front and right side](https://commons.wikimedia.org/wiki/File:Rapid_KL_590_%28WQR_7493%29_at_Lebuh_Pudu_bus_hub_%28240204%29.jpg) | The rear, the roof, the seats, the end of the name on the display |
| `brt` | BRT Sunway electric bus: BYD K9 | 12.0 × 2.55 × 3.3 m, axles 6.1 m apart | [front, new](https://commons.wikimedia.org/wiki/File:RapidKL_electric_bus.jpg), [front and door, new](https://commons.wikimedia.org/wiki/File:RapidKL_electric_bus2.png), [right side](https://commons.wikimedia.org/wiki/File:BRT_USJ7_bus_just_left.jpg), [inside](https://commons.wikimedia.org/wiki/File:BRT_Sunway_ebus_interior.JPG) | The rear, the finer things of the right side. No photo shows a mirror on the right, so there is none |
| `gokl` | GoKL City Bus: electric SKS | 12.0 × 2.55 × 3.34 m, axles 6.05 m apart. No source gives a size: 12 m is taken, the rest follows from the photos | [right side](https://commons.wikimedia.org/wiki/File:GoKL_SKS_Electric_Bus.jpg), [front](https://commons.wikimedia.org/wiki/File:SKS_LEC-300_GoKL_at_Maluri.jpg), [left side](https://commons.wikimedia.org/wiki/File:Go_KL_City_Bus_06_%28VLM_7501%29_at_PPR_Pantai_Ria_bus_stop_%28240417%29.jpg), [inside](https://commons.wikimedia.org/wiki/File:GOKL_City_Bus_GOKL-16_%28VMU_7075%29_interior_%28250402%29.jpg), [rear of the long GoKL bus](https://commons.wikimedia.org/wiki/File:GOKL_City_Bus_GOKL-16_%28VMU_7075%29_at_Terminal_Maluri_%28250402%29_02.jpg) | The rear (made after the one of the long bus), the rear half of the left side |
| `selangor` | Smart Selangor, driven by Rapid KL: the same Higer | the same as `higer` | [left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_SA04_Smart_Selangor_Bus_at_Padang_Jawa_KTM_Station_bus_stop_%28241031%29.jpg), [front](https://commons.wikimedia.org/wiki/File:Smart_Selangor_SA04_pulling_over_at_Dataran_Cendekia.jpg), [right side](https://commons.wikimedia.org/wiki/File:Smart_Selangor_SA05_bus_passing_by_Masjid_Al-I%27tisam.jpg) | The rear. The coats of arms are left out. The words above the windows on the right side are hard to read on the photo |
| `van` | Van of Rapid KL On-Demand: Foton View CS2 | 5.39 × 1.92 × 2.285 m, axles 3.11 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_On-Demand_Foton_View_CS2_RAPID_271_at_KL_Midtown%2C_MITEC%2C_KL_Metropolis_%28261114%29_01.jpg), [front](https://commons.wikimedia.org/wiki/File:Rapid_KL_On-Demand_van_at_Segambut_KTM_Station_%28250802%29.jpg), [right side](https://commons.wikimedia.org/wiki/File:Rapid_KL_On_Demand_Van_at_Bandar_Baru_Klang_LRT_Station.jpg), [rear and left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_On-Demand_Foton_View_CS2_RAPID_212_at_16_Sierra_MRT_Station_%28250430%29_01.jpg), [door open](https://commons.wikimedia.org/wiki/File:Rapid_KL_On-Demand_DRT_van_%28RAPID_217%29_at_Salak_Tinggi_ERL_station_%28250508%29.jpg), [roof](https://commons.wikimedia.org/wiki/File:Rapid_KL_Route_T722_and_T725_Buses_at_Jambatan_Kota_LRT_Station.jpg) | The seats, the floor from below. The address of the company, the weights and the stickers are bars, the emblem is a plain disc |
| `persona` | City taxi, red and white: Proton Persona (2007 to 2016) | 4.477 × 1.725 × 1.438 m (1.525 m with the sign), axles 2.6 m apart | [front and left side: its colours](https://commons.wikimedia.org/wiki/File:Teksi_Proton_Persona_HWE7570.jpg), [front and right side, with a blue bonnet](https://commons.wikimedia.org/wiki/File:Teksi_Proton_Persona_HWE2955.jpg), [left side of a green one: its stickers](https://commons.wikimedia.org/wiki/File:Green_NGV_Proton_Persona_Teksi_Bermeter.jpg), [rank at Suria KLCC](https://commons.wikimedia.org/wiki/File:Malaysian_Taxi_Rank_Suria_KLCC.jpg) | The rear, seen only from the sides, and the inside. The number plate is made up, the name of the company and its telephone number are bars, the emblem is a plain disc |
| `teks1m` | TEKS1M taxi of 2013 to 2016, silver and bronze: Proton Exora | 4.592 × 1.809 × 1.691 m without the sign and the aerial, axles 2.73 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:HJA4465_%28Proton_Exora%29.jpg), [right side of an older one](https://commons.wikimedia.org/wiki/File:Teksi1M_Proton_Exora_NGV.jpg), [front of a private one](https://commons.wikimedia.org/wiki/File:2012_Proton_Exora_Bold_CFE_Premium_%28Test_Drive_Car%29_in_Glenmarie%2C_Malaysia_%2801%29.jpg), [front of a private one](https://commons.wikimedia.org/wiki/File:2012_Proton_Exora_Bold_CFE_Premium_%28Test_Drive_Car%29_in_Glenmarie%2C_Malaysia_%2802%29.jpg), [front of a private one](https://commons.wikimedia.org/wiki/File:2014_Proton_Exora_%28FZ%29_GXR_van_%282015-07-15%29_01.jpg), [rear of a private one](https://commons.wikimedia.org/wiki/File:2014_Proton_Exora_%28FZ%29_GXR_van_%282015-07-15%29_02.jpg), [rear of a private one](https://commons.wikimedia.org/wiki/File:Proton_Exora_Bold_%28rear%29_in_Kuala_Lumpur%2C_Malaysia.JPG), [rear of a private one](https://commons.wikimedia.org/wiki/File:2023_Proton_Exora_Premium_in_Malaysia_-_rear_three_quarter_angle.jpg) | The colours at the rear, the right side (made like the left one, with the round sign and the paper of the older taxi), what stands on the sign on the roof, most of the inside. The number plate is made up, the name of the company on the doors is a bar |
| `innova` | Executive taxi, blue: Toyota Innova (new front of 2011) | 4.585 × 1.765 × 1.75 m, axles 2.75 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_Crystal_Vista_Taxi_Toyota_Innova_HBB2167_2025-01-29.jpg), [front of a brown one](https://commons.wikimedia.org/wiki/File:Budget_brown_taxi_Toyota_Innova.jpg), [rear and left side of an older one](https://commons.wikimedia.org/wiki/File:Taxi_in_Kuala_Lumpur_01.JPG) | The right side, the inside. The number plate is made up, the name of the company on the doors is a bar |
| `madani` | Teksi Madani, the new taxi of July 2026: Proton S70 | 4.602 × 1.809 × 1.466 m, axles 2.627 m apart | [front and left side of a private S70](https://commons.wikimedia.org/wiki/File:2024_Proton_S70_%28Front%29.jpg), [rear and left side of a private S70](https://commons.wikimedia.org/wiki/File:2024_Proton_S70_%28Rear%29.jpg) | No free photo of the taxi itself was found. Its red, the lamps with the word TEKSI and its white plates are made after a text. The number, the sills, the lower edges of the bumpers and the inside are guessed |

The number plates do not have to follow the photos (the owner, 28 December 2026). At the hub they are made up, in the showroom most buses have the one of their photo. The logos of the companies are left out: their names are written in plain letters.

## Where the sizes come from

The photos do not say how long a bus is. One size of each vehicle comes from a source or is taken (the wheels of a bus: 0.96 m high), all others follow from laying the model over
the photos until both fit. The sources below were found by a search on 28 December 2026. **The pages themselves could not be opened** from the cloud, only what the search showed.

- Higer KLQ6129G, 12.0 × 2.55 m, axles 6.0 or 6.1 m apart: auto-che.com, [one](https://auto-che.com/v/klq/klq6129gce4-247-higer.html),
  [two](https://auto-che.com/v/klq/klq6129ge5-253-higer.html), [three](https://auto-che.com/v/klq/klq6129ge4-288-higer.html).
- Enviro500, 12 m long and 4.2 m high: [carlist.my](https://www.carlist.my/news/rapid-kl-begins-operation-higher-capacity-double-decker-buses/19742/).
- BYD K9, 12.0 × 2.55 m: [landtransportguru.net](https://landtransportguru.net/byd-k9/), axles 6.1 m apart: [chinabuses.org](https://m.chinabuses.org/product/buses/542.html).
  The two do not agree about the height (3.5 and 3.3 m). The photos fit 3.3 m.
- Foton C12, 12 m, and Golden Dragon, 8.25 m: [malaymail.com](https://www.malaymail.com/amp/news/malaysia/2026/10/05/electric-buses-hit-the-test-track-as-rapid-penang-gears-up-for-greener-rides/237795),
  [soyacincau.com](https://soyacincau.com/2026/10/07/rapid-bus-trials-new-ev-bus-kl-sunway-penang/). The axles of the Foton (5.9 m apart, the front one 2.65 m behind the front) are those
  of its sister BJ6123EVCA: [auto-che.com](https://auto-che.com/v/bj/bj6123evca-12-251-foton.html).
- SKS SA12-300: hired since 1 June 2024 ([businterchange.net](https://businterchange.net/busphoto/album.php?album=901)), route 851 ([transitapp.com](https://transitapp.com/en/region/kuala-lumpur/rapid-kl/bus-851)).
  No source gives its size, 12 m is taken.
- Volvo B8L, 12 m long and 4.2 m high, three axles, 90 built for Rapid KL: [volvobuses.com](https://www.volvobuses.com/my/news-stories/press-releases/2021/dec/volvo-buses-delivered-90-units-volvo-b8l.html),
  [Wikipedia](https://en.wikipedia.org/wiki/Volvo_B8L).
- Foton View CS2, 5.39 × 1.92 × 2.285 m, axles 3.11 m apart: [Malaysian brochure](https://www.autointernational.com.my/WebNews/Advert/Foton%20Web%20iBlue_CS2%202L/CS2%202L/View%20CS2%202.0TD_HiRes.pdf),
  [carsguide.com.au](https://www.carsguide.com.au/foton/view-cs2/car-dimensions/2017) says 5.38 m.
- Proton Persona of 2007, 4.477 × 1.725 × 1.438 m, axles 2.6 m apart: [Wikipedia](https://en.wikipedia.org/wiki/Proton_Persona_(2007)), [carsguide.com.au](https://www.carsguide.com.au/proton/persona/car-dimensions/2008).
- Toyota Innova of 2012, 4.585 m long, axles 2.75 m apart: [cardekho.com](https://www.cardekho.com/car-faqs/toyota-innova-2012-2013/specify-the-dimensions-of-toyota-innova-20122013-7.html). For the width the
  sources say 1.76 to 1.775 m, for the height 1.745 to 1.76 m ([Wikipedia](https://en.wikipedia.org/wiki/Toyota_Innova)).
- Proton S70, 4.602 × 1.809 × 1.466 m, axles 2.627 m apart: [paultan.org](https://paultan.org/research/proton/s70/ss11/). What a Teksi Madani looks like (plain red, no sign on the roof, a board with lamps behind
  the windscreen, white plates with red letters): [paultan.org](https://paultan.org/2026/07/03/teksi-madani-launched-red-proton-s70-turbo-no-livery-without-taxi-topper-excise-sales-tax-exempt/).
  Its number plates have a series of their own, with the letters GET and a grey strip: [paultan.org](https://paultan.org/2026/07/03/teksi-madani-gets-new-ev-style-jpjeplate-get-series-with-white-plate-red-lettering-and-grey-tag/).
  The strip stands on the left, like the green one of electric cars: [says.com](https://says.com/my/lifestyle/jpjeplate-number-plates).
- Proton Exora, 4.592 × 1.809 × 1.691 m, axles 2.73 m apart: [carsguide.com.au](https://www.carsguide.com.au/proton/exora/car-dimensions/2014), [carsales.com.au](https://www.carsales.com.au/research/proton/exora/2015/gxr/).
  It was the taxi called TEKS1M from 2013 on; since 2016 its gold colour goes out of use: [paultan.org](https://paultan.org/2016/09/14/teks1m-rides-to-be-cheaper-from-october-new-fare-in-line-with-budget-taxis-gold-colour-to-be-phased-out).
- Scania K310IB with a number plate of Johor: seen on line 753, whose other end is UiTM Puncak Alam ([Transit](https://transitapp.com/en/region/kuala-lumpur/rapid-kl/bus-753)). Who made its body and
  how Rapid KL got it was not found. No source gives its size either, 12 m is taken.

## Buses at a hub

A place names its buses, see `buses` in [src/stations/README.md](../../src/stations/README.md). `src/stations/pasarseni/hub.js` is the example: which bus stands at which bay, and what is on its
display. In the frame of a platform (`ISLANDS`) the middle of a bus is half its width and 0.35 m beyond the kerb, its front is 1.5 m before the pole of the bay, and it looks towards `turn` − 90°.

- `src/transit/buses.js` is the only part that everybody loads. It waits until somebody comes near such a place, then it fetches the rest. Below ground it does nothing.
- `road/standing.js` puts the buses there, one after the other, the nearest first. From near they have glass and seats, from further away a simpler form, from far away the simplest, and then none:
  `inside`, `shape` and `halls` of the level (`src/core/settings.js`). Each leans with the road. People and the camera go around it. Whoever jumps to a place where a bus stands makes it go
  until they have left. Levels with `plain` show only the buses with `weak: true`.
- `road/worker.js` makes the shapes in the background (`road/shapes.js`), `road/maker.js` asks it, or does the work itself where there is no helper. The shapes are those of the vehicles
  without their driver, with a dark piece of ground under them. The shadow of a bus from near is that of its simplest form: that saves nearly half of what a bus costs on levels with shadows.
  That form lies in the same lists, from the corner `shade` on, and must never be seen itself: it stands as black windows behind the glass. So the meshes are not made with `meshOf()` of
  `src/world/built.js`: that one chooses for every picture what is drawn, and it is only for things that are never turned.
- `road/paint.js` is the paint. It looks like that of the cars on the streets, but it has a program of its own, so that nobody has to load the shapes of all cars. After dark the lamps of the
  buses are on, and the painted windows shine.
- `tests/standing.test.js` checks all this, and that every bus stands on the road, beside the kerb of its bay, and in nothing else.

What it costs (28 December 2026, in the cloud: what the graphics chip has to do for one picture, in brackets the same without the buses):

| Level | Place | Calls | Triangles |
| --- | --- | --- | --- |
| lowest | platform B | 79 (76) | 98,000 (86,000) |
| low | platform C | 131 (128) | 180,000 (168,000) |
| medium | platform B | 205 (191) | 307,000 (266,000) |
| medium | platform C | 211 (198) | 445,000 (404,000) |
| high | platform C | 249 (234) | 613,000 (565,000) |

How smooth it is was not measured: that needs a computer with a graphics chip.

On 29 December 2026, joined with the [pavements that reach the other road](pavements.md): under all seven buses lies nothing but the road, and the nearest kerb is 6 to 14 cm beside them. The mean of eight directions at platform B is
365,000 triangles on "medium" (322,000) and 85,000 on "lowest" (80,000). Pictures of all platforms: `node scripts/look-town.mjs scripts/views/pasarseni-hub.json`, also with `--hour=21` or `--level=lowest`.

**Where the next ones could stand.** The bus of GoKL fits the stop of KLCC in Jalan Ampang (`STOPS` in `src/stations/klcc/street.js`), its middle 3.3 m in front of the post, towards the road.
Taxis need a rank first: the map knows none, and at Tun Razak Exchange and Cochrane there is too little room beside the bus stop. The owner has to say where a rank is.

## Not built, because there are too few photos

The owner can help with photos: the front, both sides and the rear, straight and from a corner, by day.

- The free shuttle of KLIA between the terminals, blue and purple: [one photo](https://commons.wikimedia.org/wiki/File:KLIA_shuttle_bus_service_%282025%29_03.jpg) shows a part of its side.
- The long GoKL bus that bends in the middle: [front](https://commons.wikimedia.org/wiki/File:GOKL_City_Bus_GOKL-16_%28VMU_7075%29_at_Terminal_Maluri_%28250402%29_01.jpg) and [rear](https://commons.wikimedia.org/wiki/File:GOKL_City_Bus_GOKL-16_%28VMU_7075%29_at_Terminal_Maluri_%28250402%29_02.jpg), both at night.
- The buses to the airport: no photo was found.
- The small electric bus without a driver in Putrajaya, since October 2026: no photo was found.

Left out because they are old: the pink GoKL bus of the first years (Enviro200), and the buses of Nadi Putra in Putrajaya, which went back to their owner.

## How they are made

Everything is in `src/transit/road/`, and every vehicle has a file of its own. `index.js` is the list for `Fleet` (`src/life/fleet.js`), which draws many of them at once.

- `skin.js`, the body. `new Skin({...})` makes a body with round corners from a few lines: how wide it is at every height, how far the front and the rear lie back, how round the corners are.
  Then `cut()` cuts outlines out of it and fills them with another colour, with glass or with nothing, and `lay()` puts thin things on it: letters, lamps, lines. All outlines are drawn on the
  flat side ("left", "right", "front", "rear", "top") in metres and land on the round body. `fade()` lets a colour run into another one.
- `letters.js`, all letters: `word()` for names on the body, `display()` for the lamps of the route display. A new letter is one line in a table.
- `fittings.js`, what many have in common: paints, wheels in their wells, doors, lamps, number plates, wipers, mirrors. And the inside: `room()` makes the floor, the seats, the poles with
  yellow stop buttons, the grips, the ceiling with its two strips of light and the screen over the windscreen, `cockpit()` the place of the driver. The colours are after photos where there is one.

Each one has three forms: near with glass to look through, seats and a driver, a simpler one, and one for far away. `tests/road-vehicles.test.js` checks for all three the size, the wheels,
the lamps, that no side is missing, that one does not see the road through a wall or the floor from the seats, and how many triangles there are: for a long bus at most 10,500, 2,000 and 700, for a double decker 13,000, 2,600 and 800, for a van or a taxi 8,200,
1,800 and 550.

**One more vehicle:** copy the file that is nearest to it, put it into `index.js`, write what the showroom says about it into `dev/road-about.js`, look at the sheet of pictures, and lay it
over the photos. What took the longest every time was the corner between the front and the side: measure it on a photo that shows both.

- A cut for the "sides" reaches around the corner into the front and the rear. End it before the corner.
- Words for both sides have to be laid on the left and on the right each, otherwise they are mirrored on one of them.
- `wheels()` wants the skin (`skin`), so that the dark wells begin right behind it, and a box stands over each wheel inside. Without it one looks from the seats down to the road.
  Seats over a wheel have to stand higher than the well (0.35 m and more).
- The walls inside have their own colour: `skin.draw(pen, { lining: inside(0x…) })`. With `matt()` they stay dark at night, with `inside()` the lamps light them.
- Look around inside, also down to the front and up beside the windscreen: what is made for the eye outside cannot be seen from behind, so a gap there shows the road or the sky. A car needs a shelf
  from the dashboard to the windscreen, or one looks through its bonnet. `cockpit()` goes on with the floor to the front wall (`room`: how high the passengers' floor lies). `skin.draw(pen, { up: 0.97 })`
  gives nearly flat parts around a windscreen a wall inside too. Where the wall is bent, a post between two panes needs joints at the same heights as what lies beside it, or there is a slit.
  `tests/road-vehicles.test.js` looks out from the seats and says where one sees the road through a wall or the floor.
- By day the inside is dark: little light gets into a bus. That is `K.lit` in `src/life/carshapes.js`, the old simple bus of the streets has it too.
