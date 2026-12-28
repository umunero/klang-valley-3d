# Buses, vans and taxis of public transport: notes, 28 December 2026

The vehicles of public transport that drive on the road. The trains are not here, they have [their own note](trains.md).
All are made in code after photos. No model and no picture of others is in them.

**Not in the city yet.** The owner wants no traffic (24 December 2026), so nothing in the game loads them and they cost the players nothing. Where they could stand first: at the bus
hub of Pasar Seni (`src/stations/pasarseni/hub.js` has the platforms, but no buses) and at the taxi rank of Suria KLCC. **Ask the owner first.**

## Look at them

- **The showroom**, a page of its own: `npm run dev`, then open `/dev/road.html`. Turn a vehicle with a finger, the mouse or the arrow keys, come nearer with two fingers, the wheel or
  `+` and `-`. The buttons: night, lamps, inside, all together. `/dev/road.html#gokl` opens one of them. The avatar stands beside it, so one sees how big it is.
- `npm run build:showroom` writes the same page into `check-results/showroom/`. It can be put online as a private page.
- `npm run look:vehicle -- higer` takes fifteen pictures, day and night, near and far, and puts them on one sheet. How to take a single picture from any place, or to lay the
  vehicle over a real photo, stands at the top of `scripts/look-vehicle.mjs`.
- `/dev/fleet.html?road` is the test page of the cars with these vehicles.

## What there is

"Guessed" means: no photo shows it. It is made plain, like on similar vehicles. A photo of the real thing would help.

| Name in the code | What it is | Size in the game | Measured on (Wikimedia Commons) | Guessed or left out |
| --- | --- | --- | --- | --- |
| `higer` | Rapid KL bus: Higer KLQ6129G | 12.0 × 2.55 × 3.2 m, axles 6.1 m apart | [front](https://commons.wikimedia.org/wiki/File:Rapid_478_Higer_KLQ6129G_at_Pasar_Seni.jpg), [front and left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_Higer_KLQ6129Q_%28RAPID454%29_at_Pasar_Seni_serving_route_751_%2820251021_145048%29.jpg), [left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_Higer_KLQ6129G_%28RAPID431%29_at_Pasar_Seni_serving_route_751_%2820250806_114105%29.jpg), [from above](https://commons.wikimedia.org/wiki/File:Rapid_KL_Route_T722_and_T725_Buses_at_Jambatan_Kota_LRT_Station.jpg) | The lower half of the rear |
| `selangor` | Smart Selangor, driven by Rapid KL: the same Higer | the same | [left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_SA04_Smart_Selangor_Bus_at_Padang_Jawa_KTM_Station_bus_stop_%28241031%29.jpg), [front](https://commons.wikimedia.org/wiki/File:Smart_Selangor_SA04_pulling_over_at_Dataran_Cendekia.jpg), [right side](https://commons.wikimedia.org/wiki/File:Smart_Selangor_SA05_bus_passing_by_Masjid_Al-I%27tisam.jpg) | The rear. The coats of arms are left out. The words above the windows on the right side are hard to read on the photo |
| `enviro500` | Double decker in the older cream colours: Alexander Dennis Enviro500 MMC | 12.0 × 2.55 × 4.2 m, axles 5.83 and 1.44 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:RapidKL-RapidBus-ADL-Enviro500MMC.jpg), [front and right side](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_RapidKL_WB5634U_420_2025-01-28.jpg), [front](https://commons.wikimedia.org/wiki/File:Single_Deck_and_Double_Deck_Assembled_by_DEFTECH_for_Prasarana.jpg) | The rear, the roof, the inside |
| `scania` | Older Rapid KL bus in cream: Scania K-series. The same body also stands on MAN chassis | 12.0 × 2.52 × 3.34 m, axles 5.92 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:RapidKL_Route_451_%28WA9479M%29_in_MRT_Putrajaya_Sentral_%28241029%29.jpg), [front and right side](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_RapidKL_WVC3470_421_2025-01-28.jpg), [shape](https://commons.wikimedia.org/wiki/File:Rapid_KL_bus_%28WVA_3152%29_on_route_751_at_KL2213_Hab_Pasar_Seni_%28Platform_B%29%2C_Kuala_Lumpur_20240307_120817.jpg) | The rear, the top of the roof, the far end of the left side |
| `feeder` | MRT feeder bus: Volvo B7RLE, body by Gemilang | 12.1 × 2.52 × 3.46 m, axles 6.13 m apart | [left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_bus_route_T772_%28VH_4925%29_at_SA1020_MRT_Kwasa_Sentral_%28Pintu_A%29_Bus_Stop%2C_Shah_Alam_20240120_093340.jpg), [right side](https://commons.wikimedia.org/wiki/File:%28MYS-Kuala_Lumpur%29_RapidKL_VH2544_T407_2025-01-29.jpg), [front](https://commons.wikimedia.org/wiki/File:Gemilang_bodied_Volvo_B7RLE_for_MRT_Feeder_bus.jpg), [rear](https://commons.wikimedia.org/wiki/File:Rapid_KL_bus_route_T807_%28VAF_5766%29_at_PJ387_MRT_Surian_%28Pintu_A%29_Bus_Stop%2C_Petaling_Jaya_20240120_155753.jpg), [roof](https://commons.wikimedia.org/wiki/File:Rapid_KL_VH_4925_T811_at_PJ539_1_Powerhouse_bus_stop%2C_Bandar_Utama_20260411_141103.jpg) | The inside. The logo of the MRT is left out, the lines with telephone and web address are bars |
| `lrtfeeder` | LRT feeder bus in pink: Volvo B7RLE | 12.0 × 2.55 × 3.2 m, axles 6.23 m apart | [front and left side](https://commons.wikimedia.org/wiki/File:Rapid_KL_bus_%28WPV_6605%29_on_route_T601_at_SJ237_Terminal_Puchong_Utama_Bus_Stop%2C_Taman_Puchong_Utama_20240221_123756.jpg), [front and right side](https://commons.wikimedia.org/wiki/File:Rapid_KL_590_%28WQR_7493%29_at_Lebuh_Pudu_bus_hub_%28240204%29.jpg) | The rear, the roof, the seats, the end of the name on the display |
| `brt` | BRT Sunway electric bus: BYD K9 | 12.0 × 2.55 × 3.3 m, axles 6.1 m apart | [front, new](https://commons.wikimedia.org/wiki/File:RapidKL_electric_bus.jpg), [front and door, new](https://commons.wikimedia.org/wiki/File:RapidKL_electric_bus2.png), [right side](https://commons.wikimedia.org/wiki/File:BRT_USJ7_bus_just_left.jpg), [inside](https://commons.wikimedia.org/wiki/File:BRT_Sunway_ebus_interior.JPG) | The rear, the finer things of the right side. No photo shows a mirror on the right, so there is none |
| `gokl` | GoKL City Bus: electric SKS | 12.0 × 2.55 × 3.34 m, axles 6.05 m apart. No source gives a size: 12 m is taken, the rest follows from the photos | [right side](https://commons.wikimedia.org/wiki/File:GoKL_SKS_Electric_Bus.jpg), [front](https://commons.wikimedia.org/wiki/File:SKS_LEC-300_GoKL_at_Maluri.jpg), [left side](https://commons.wikimedia.org/wiki/File:Go_KL_City_Bus_06_%28VLM_7501%29_at_PPR_Pantai_Ria_bus_stop_%28240417%29.jpg), [inside](https://commons.wikimedia.org/wiki/File:GOKL_City_Bus_GOKL-16_%28VMU_7075%29_interior_%28250402%29.jpg), [rear of the long GoKL bus](https://commons.wikimedia.org/wiki/File:GOKL_City_Bus_GOKL-16_%28VMU_7075%29_at_Terminal_Maluri_%28250402%29_02.jpg) | The rear (made after the one of the long bus), the rear half of the left side |

The number plates of the buses are the ones on the photos. The logos of the companies are left out: their names are written in plain letters.

## Where the sizes come from

The photos do not say how long a bus is. One size of each vehicle comes from a source or is taken (the wheels of a bus: 0.96 m high), all others follow from laying the model over
the photos until both fit. The sources below were found by a search on 28 December 2026. **The pages themselves could not be opened** from the cloud, only what the search showed.

- Higer KLQ6129G, 12.0 × 2.55 m, axles 6.0 or 6.1 m apart: auto-che.com, [one](https://auto-che.com/v/klq/klq6129gce4-247-higer.html),
  [two](https://auto-che.com/v/klq/klq6129ge5-253-higer.html), [three](https://auto-che.com/v/klq/klq6129ge4-288-higer.html).
- Enviro500, 12 m long and 4.2 m high: [carlist.my](https://www.carlist.my/news/rapid-kl-begins-operation-higher-capacity-double-decker-buses/19742/).
- BYD K9, 12.0 × 2.55 m: [landtransportguru.net](https://landtransportguru.net/byd-k9/), axles 6.1 m apart: [chinabuses.org](https://m.chinabuses.org/product/buses/542.html).
  The two do not agree about the height (3.5 and 3.3 m). The photos fit 3.3 m.


## Not built, because there are too few photos

The owner can help with photos: the front, both sides and the rear, straight and from a corner, by day.

- Golden Dragon, the shorter electric bus of Rapid KL: [one photo](https://commons.wikimedia.org/wiki/File:Golden_Dragon_XML6825JEV_at_Pasar_Seni.jpg).
- The new bus of the BRT Sunway, Foton C12: one photo of its front and one side.
- The buses that Rapid KL hires (SKS, white): [one photo](https://commons.wikimedia.org/wiki/File:Rapid_KL_Sksbus_Sa12-300_%28JNU6087%29_%28leased_from_CWL%29_at_Pasar_Seni_serving_route_851_%2820251021_144853%29.jpg).
- The free shuttle of KLIA between the terminals: [photos](https://commons.wikimedia.org/wiki/File:KLIA_shuttle_bus_service_%282025%29_01.jpg) of parts only.
- The long GoKL bus that bends in the middle: [front](https://commons.wikimedia.org/wiki/File:GOKL_City_Bus_GOKL-16_%28VMU_7075%29_at_Terminal_Maluri_%28250402%29_01.jpg) and [rear](https://commons.wikimedia.org/wiki/File:GOKL_City_Bus_GOKL-16_%28VMU_7075%29_at_Terminal_Maluri_%28250402%29_02.jpg), both at night.
- The buses to the airport: no photo was found.

## How they are made

Everything is in `src/transit/road/`, and every vehicle has a file of its own. `index.js` is the list for `Fleet` (`src/life/fleet.js`), which draws many of them at once.

- `skin.js`, the body. `new Skin({...})` makes a body with round corners from a few lines: how wide it is at every height, how far the front and the rear lie back, how round the corners are.
  Then `cut()` cuts outlines out of it and fills them with another colour, with glass or with nothing, and `lay()` puts thin things on it: letters, lamps, lines. All outlines are drawn on the
  flat side ("left", "right", "front", "rear", "top") in metres and land on the round body. `fade()` lets a colour run into another one.
- `letters.js`, all letters: `word()` for names on the body, `display()` for the lamps of the route display. A new letter is one line in a table.
- `fittings.js`, what many have in common: paints, wheels in their wells, doors, lamps, number plates, wipers, mirrors, seats, poles, the place of the driver.

Each one has three forms: near with glass to look through, seats and a driver, a simpler one, and one for far away. `tests/road-vehicles.test.js` checks for all three the size, the wheels,
the lamps, that no side is missing, and how many triangles there are: for a long bus at most 10,000, 2,000 and 700, for a double decker 12,500, 2,600 and 800, for a van or a taxi 8,000,
1,800 and 550.

**One more vehicle:** copy the file that is nearest to it, put it into `index.js`, write what the showroom says about it into `dev/road-about.js`, look at the sheet of pictures, and lay it
over the photos. What took the longest every time was the corner between the front and the side: measure it on a photo that shows both.

- A cut for the "sides" reaches around the corner into the front and the rear. End it before the corner.
- Words for both sides have to be laid on the left and on the right each, otherwise they are mirrored on one of them.
- `wheels()` wants the skin (`skin`), so that the dark wells begin right behind it. Seats over a wheel have to stand higher than the well (0.35 m and more).
- By day the inside is dark: little light gets into a bus. That is `K.lit` in `src/life/carshapes.js`, the old simple bus of the streets has it too.
