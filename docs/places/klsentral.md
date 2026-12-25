# KL Sentral and Muzium Negara: what matches the real place

Files: `src/stations/klsentral.js` (KJ15, KT1, MR1), `src/stations/muziumnegara.js` and `src/stations/muziumnegara/` (KG15: the
museum front and the ticket hall), their entries in `SITES` in `shared/stations.js`, `tests/klsentral.test.js` and
`tests/klsentral-hall.test.js`. Looked up on 25 December 2026, in three rounds. What the next session has to build, and what the
shared code has to do: [docs/handover/klsentral.md](../handover/klsentral.md).

**How this was checked.**
- Round one: text pages only (list below). No shape or colour was compared with a picture.
- Rounds two and three: Street View (road views and photo spheres) and four video guides by Jalan Jalan MRT, watched in one Chrome
  tab, without sound. Nothing was saved or copied: no picture, logo or sound is in the game or the repository. The months are the
  capture dates that Street View shows.
- Where no picture or page says something, it is "not known". No KTM, although its trains use the KL Sentral building.

Pictures used (all looked at on 25 December 2026):

| Picture | Used for |
| --- | --- |
| Street View, museum front: road view Mar 2024, photo spheres Jul 2018, Jan 2020, Jan 2021 | murals, roof, stair, canopies, pylons |
| Photo sphere Oct 2018 | the locomotive: colours, number, place |
| Photo sphere Oct 2024, inside Muzium Negara | the hall: white walls, tan slat ceiling, light strips |
| Video 4:09 and video 5:33 (Jalan Jalan MRT, Muzium Negara to KL Sentral) | the hall: green stripe, ticket machines, gates, mural; the walk |
| Videos 6:58 and 3:49 (same maker) | the walks from the monorail and from the LRT |
| Photo sphere Oct 2014, KL Sentral concourse | star floor, pink-brown granite, beige ceiling |
| Photo sphere Jul 2022 inside NU Sentral; road view Mar 2024 on Jalan Tun Sambanthan | atrium; the podium, canopy, red brick drop-off |
| Road view Mar 2024 on Jalan Stesen Sentral | the pink-brown building with arches; dark louvres on the NU Sentral podium |
| Photo sphere Mar 2020 on the NU Sentral roof | roof garden: grass mound, glass pyramids (not built) |
| Photo sphere Apr 2015 at the KLIA Transit platform | long-slat ceiling, round white columns, pink "Keluar / Way Out" signs (not built) |

Text sources (all read on 25 December 2026):
[klia2 Muzium Negara](https://www.klia2.info/rail/mrt-sbk/muzium-negara-mrt-station/),
[Wikipedia Muzium Negara](https://en.wikipedia.org/wiki/Muzium_Negara_MRT_station),
[Malay Mail 2017](https://www.malaymail.com/news/malaysia/2017/09/11/brush-with-the-past-at-the-muzium-negara-mrt-station/1462201),
[klia2 monorail](https://www.klia2.info/rail/kl-monorail/kl-sentral-monorail-station/),
[klia2 LRT](https://www.klia2.info/rail/rapidkl-lrt/kelana-jaya-line/kl-sentral/),
[klia2 ERL](https://www.klia2.info/trips/malaysia/kl-sentral-erl-station/),
[mrt.com.my KL Sentral](https://mrt.com.my/transport_hubs/kl_sentral.htm),
[Wikipedia KL Sentral](https://en.wikipedia.org/wiki/Kuala_Lumpur_Sentral_station),
[Wikipedia National Museum](https://en.wikipedia.org/wiki/Muzium_Negara),
[Time Out Masjid Negara](https://timeout.com/kuala-lumpur/things-to-do/masjid-negara).
Positions and names of buildings: our own map (OpenStreetMap) and `public/data/places.bin`.

## Muzium Negara (KG15)

| Part | Source or picture says | Game now | Differs |
| --- | --- | --- | --- |
| Entrance A | south of Jalan Damansara; Q Sentral, Menara CIMB, St. Regis | glass entrance with a white portal and a green "A", name board, post, signpost | glass colours not known |
| Entrance B | north side, across from the museum, glass roof, lift to street and unpaid area | same, with a glass lift beside the stairs | size and colour of the lift not known |
| Entrance C | inside the gates, start of the walkway to KL Sentral; no street exit | none (not a street exit); a board "KL Sentral: walkway" hangs in the hall beyond the gates | the walkway itself is not built |
| Entrance look | shaped like quartz crystals (klia2, Wikipedia) | the shared `crystal` piece | as for the other crystal stations |
| Ticket hall | level B2: machines, customer service, gates. Pictures: white walls with a green stripe, a ceiling of tan slats, long light strips, grey ticket machines with blue screens along one wall, silver gates, a colourful mural | **built** (`muziumnegara/hall.js`): the same walls, ceiling and stripe; six machines; one row of gates; exits A and B with boards and yellow floor marks; two stairs down, one over each platform escalator. The hanging boards have a back for those who come in from the streets: "Tren MRT / MRT trains" with an arrow to the way on | **the length is ours** (only the two street stairs are real); the mural and the customer desk are not built |
| Platform | one island, level B3; 1 to Kajang, 2 to Kwasa Damansara | shared platform | art panels and benches not built |

The map had both entrances as small buildings (12 m and 6.6 m high). They are hidden, because the file draws the entrances.

## KL Sentral

| Part | Source or picture says | Game now | Differs |
| --- | --- | --- | --- |
| Kelana Jaya platforms | two side platforms; platform 1 to Gombak, 2 to Putra Heights. Video 5:33: the hall with the gates is **above** the platform; one goes **down** by an escalator and a stair. A steel roof with orange arches, half-height screens | shared raised station, the hall **below** the rails | colours and signs not known; **the levels are the wrong way round** (shared code, see the hand-over) |
| LRT ticket hall | the lobby behind the silver gates: grey stone walls, dark red timber-look panels, pink and blue advert screens, a white ticket kiosk | the shared look of raised halls: blue-grey tiles, grey panels | **not changed**: only the shared code can give it a look |
| KLIA Transit | one island (Wikipedia), ground level under the concourse (klia2) or the same level as the LRT (mrt.com.my). Photo sphere Apr 2015: tiled platform, ceiling of long slats with light strips, round white columns, pink hanging signs | shared underground station | sources disagree on the level; the look is not built |
| Main hall | Kisho Kurokawa; the arched steel roof (video); the main concourse has big eight-pointed stars on pink-beige granite and round red columns (photo sphere Oct 2014 and videos) | the map's block (145 m x 38 m, 22 m high) with a base of pink-brown granite (a guess for the outside), grey-blue glass band and name boards | **the real shape and roof are not known**; the inside is not built |
| Building with arches | beside Jalan Stesen Sentral: pink-brown granite, rows of arched recesses, dark base (road view Mar 2024). It looks like part of the station complex; its name is not known | the map's block (22.6 m) clad in bands of granite and dark slits | the arches themselves are not drawn |
| NU Sentral | mall of eight levels on Lot G, towers above. Road view Mar 2024: dark louvres in front of glass on the podium, a covered steel bridge over the road, a silver sign pylon | the map's blocks with a base of dark louvres, a glass band and name boards (NU SENTRAL, PARKSON); NU Tower 2 and Menara Allianz Sentral boards. The floors above the louvres are drawn as plain windows: the game draws every big "shop" of the map as a shopping centre, with made-up shop names and posters, and that is switched off for NU Sentral and the main hall (`style` in `SITES`, 25 December 2026) | no inside; the roof garden (grass mound, glass pyramids), the bridge and the real name sign are not built; the real upper floors are glass behind louvres, ours are plain office windows |
| Monorail MR1 | raised, two side platforms around one track; stairs, escalator, lift to the concourse; motorbikes park in the open space under it | shared station, plus concrete floor strip, two rows of motorbikes, a post, a bus stop and a signpost | colours of the station not known |
| Way MR1 to KL Sentral | 410 m, leave the gates, overhead bridge into NU Sentral, through the mall, out into the concourse. Video 6:58: a level bridge from the platform into NU Sentral, 120 m of mall, an escalator down into the concourse | the map's raised footways only | **not built**; written down for session C in the hand-over |
| Signs | KLIA2 says the LRT station is now called "KL Sentral-redONE" (since 29 May 2023); Japanese was removed from the signs in 2025 | boards say "KL Sentral" | the new name is not on our boards; the owner decides |

## Around (outside only)

| Building | Game | Not known or differs |
| --- | --- | --- |
| National Museum | the map's building with: two earth-tone murals (terracotta, ochre, brown, a little blue), a very wide stair of dark red-brown steps, three white pointed canopies over a patterned recess between two heavy white pylons, white boxes with dark curled canopies at both sides, dark grey-brown tile roofs with a horned gable, the name (Street View Mar 2024, Jul 2018, Jan 2020, Jan 2021) | the forecourt is higher and has the words "SELAMAT DATANG / WELCOME" on pink-brown paving and rows of flagpoles; the stair is only to look at (walls stop people); **the inside is not built** |
| Locomotive | one green steam engine with a yellow stripe and the number 321.01, on a short track at (-2606, 2224); not drawn on "lowest" (weak devices) | the real place is the east side near a white arched gate; a row of engines stands there, ours is one; the exact spot is a guess |
| Q Sentral, Menara CIMB | name boards on the sides to the walkway, neutral base | colours, shape, heights (map heights were not checked) |
| Hilton, Le Meridien | name boards high on the towers | colours, shape; **St. Regis has no board** (the map has only its canopy) |
| Sentral Residences, Platinum Sentral and other lots | untouched | everything |
| National Mosque | compared: umbrella roof with 16 points and the 73 m minaret are as in Time Out and others; no change made | the count of 48 small roofs and other details: no source found |

## What still differs

- Inside, only the ticket hall of Muzium Negara is built. The inside of KL Sentral (concourse, LRT lobby, KLIA Transit), NU Sentral and the
  museum are not.
- The walks between the stations are **not built**: Muzium Negara to the KL Sentral LRT (about 420 m, with four escalators, three
  travelators and a walk across the concourse), the monorail to Muzium Negara, and the LRT to the monorail. They are written down with
  times, levels, stairs and signs in [docs/handover/klsentral.md](../handover/klsentral.md). The numbers there are estimates from the
  length of the videos, up to 25% wrong.
- The tower fronts (Menara Allianz Sentral, NU Tower 2) are still the map's blocks.
- Adverts and shop signs: none added.

## For job 7a

- The walk KJ15 to KG15 ends at the hall of Muzium Negara, which has no exit "C" in our data; the way is "through the gates" and a board
  shows it. The other way round, from KL Sentral, goes through the concourse and over the covered walkway.
- The data has an exit "C" of KT1 on Jalan Tun Sambanthan at (-2653, 2779), 12 m from the monorail. Its sign says ERL. The real
  KLIA Transit gates are said to be on level 1 beside the NU Sentral entrance (klia2). Street View there (Mar 2024) shows the NU Sentral
  podium and a taxi drop-off and no ERL sign. That exit still looks wrong, but nothing was changed.
- Monorail MR1 and Kelana Jaya both need the real walk through NU Sentral. A raised link from the monorail ticket hall to NU Sentral
  would go into `links` in `shared/stations.js`, but `links` cannot do a hall, a travelator or a stair that is up one way and down the other.

## Questions for the owner

- "KL Sentral" or "KL Sentral-redONE" on the boards?
- Should the National Museum inside be built later, or never?
- The locomotives: one is there. More are cheap, but their places are guesses.
