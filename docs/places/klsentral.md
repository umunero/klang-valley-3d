# KL Sentral and Muzium Negara: what matches the real place

Files: `src/stations/klsentral.js` (KJ15, KT1; the monorail station MR1 has the look of its line, `src/stations/lines/monorail.js`), `src/stations/muziumnegara.js` and `src/stations/muziumnegara/` (KG15: the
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
| Entrance C | inside the gates, start of the walkway to KL Sentral; no street exit | none (not a street exit): the way on foot to KL Sentral begins there, under a board for it (see below) | the way is built, simplified |
| Entrance look | shaped like quartz crystals (klia2, Wikipedia) | the shared `crystal` piece | as for the other crystal stations |
| Ticket hall | level B2: machines, customer service, gates. Pictures: white walls with a green stripe, a ceiling of tan slats, long light strips, grey ticket machines with blue screens along one wall, silver gates, a colourful mural | **built** (`muziumnegara/hall.js`): the same walls, ceiling and stripe; six machines; one row of gates; exits A and B with boards and yellow floor marks; two stairs down, one over each platform escalator. The hanging boards have a back for those who come in from the streets: "Tren MRT / MRT trains" with an arrow to the way on | **the length is ours** (only the two street stairs are real); the mural and the customer desk are not built |
| Platform | one island, level B3; 1 to Kajang, 2 to Kwasa Damansara | shared platform | art panels and benches not built |

The map had both entrances as small buildings (12 m and 6.6 m high). They are hidden, because the file draws the entrances.

## KL Sentral

| Part | Source or picture says | Game now | Differs |
| --- | --- | --- | --- |
| Kelana Jaya platforms | two side platforms; platform 1 to Gombak, 2 to Putra Heights. Video 5:33: the hall with the gates is **above** the platform; one goes **down** by an escalator and a stair. A steel roof with orange arches, half-height screens | shared raised station, the hall **below** the rails | colours and signs not known; **the levels are the wrong way round** (shared code, see the hand-over) |
| LRT ticket hall | the lobby behind the silver gates: grey stone walls, dark red timber-look panels, pink and blue advert screens, a white ticket kiosk | **built** as the last part of the way on foot (below); the station's own hall under the platforms keeps the shared look of raised halls | two halls where there is one: only the shared code can join them |
| KLIA Transit | one island (Wikipedia), ground level under the concourse (klia2) or the same level as the LRT (mrt.com.my). Photo sphere Apr 2015: tiled platform, ceiling of long slats with light strips, round white columns, pink hanging signs | shared underground station | sources disagree on the level; the look is not built |
| Main hall | Kisho Kurokawa; the arched steel roof (video); the main concourse has big eight-pointed stars on pink-beige granite and round red columns (photo sphere Oct 2014 and videos) | the map's block (145 m x 38 m, 22 m high) with a base of pink-brown granite (a guess for the outside), grey-blue glass band and name boards; inside, a hall that the way on foot crosses (below) | **the real shape and roof are not known**; only the hall on the way is built, and its sizes are ours |
| Building with arches | beside Jalan Stesen Sentral: pink-brown granite, rows of arched recesses, dark base (road view Mar 2024). It looks like part of the station complex; its name is not known | the map's block (22.6 m) clad in bands of granite and dark slits | the arches themselves are not drawn |
| NU Sentral | mall of eight levels on Lot G, towers above. Road view Mar 2024: dark louvres in front of glass on the podium, a covered steel bridge over the road, a silver sign pylon | the map's blocks with a base of dark louvres, a glass band and name boards (NU SENTRAL, PARKSON); NU Tower 2 and Menara Allianz Sentral boards. The floors above the louvres are drawn as plain windows: the game draws every big "shop" of the map as a shopping centre, with made-up shop names and posters, and that is switched off for NU Sentral and the main hall (`style` in `SITES`, 25 December 2026) | no inside; the roof garden (grass mound, glass pyramids), the bridge and the real name sign are not built; the real upper floors are glass behind louvres, ours are plain office windows |
| Monorail MR1 | raised, two side platforms around one track; stairs, escalator, lift to the concourse; motorbikes park in the open space under it | the look of the line since issue 40 (black tiles with pale squares, ribbed vault on white bows, green signs; photos on Wikimedia Commons, "Category:KL Sentral Monorail Station", show the same), plus concrete floor strip, two rows of motorbikes, a post, a bus stop and a signpost | one platform; the way into the mall is not built |
| Way MR1 to KL Sentral | 410 m, leave the gates, overhead bridge into NU Sentral, through the mall, out into the concourse. Video 6:58: a level bridge from the platform into NU Sentral, 120 m of mall, an escalator down into the concourse | the map's raised footways only | **not built**; written down for session C in the hand-over |
| Signs | KLIA2 says the LRT station is now called "KL Sentral-redONE" (since 29 May 2023); Japanese was removed from the signs in 2025 | the name boards of the LRT (KJ15) say "KL Sentral" and, smaller, "sponsored by redONE" (owner, 27 December 2026); all other names say "KL Sentral" | no logo |

## Around (outside only)

| Building | Game | Not known or differs |
| --- | --- | --- |
| National Museum | the map's building with: two earth-tone murals (terracotta, ochre, brown, a little blue), a very wide stair of dark red-brown steps, three white pointed canopies over a patterned recess between two heavy white pylons, white boxes with dark curled canopies at both sides, dark grey-brown tile roofs with a horned gable, the name (Street View Mar 2024, Jul 2018, Jan 2020, Jan 2021) | the forecourt is higher and has the words "SELAMAT DATANG / WELCOME" on pink-brown paving and rows of flagpoles; the stair is only to look at (walls stop people); **the inside is not built** |
| Locomotive | one green steam engine with a yellow stripe and the number 321.01, on a short track at (-2606, 2224); not drawn on "lowest" (weak devices) | the real place is the east side near a white arched gate; a row of engines stands there, ours is one; the exact spot is a guess |
| Q Sentral, Menara CIMB | name boards on the sides to the walkway, neutral base | colours, shape, heights (map heights were not checked) |
| Hilton, Le Meridien | name boards high on the towers | colours, shape; **St. Regis has no board** (the map has only its canopy) |
| Sentral Residences, Platinum Sentral and other lots | untouched | everything |
| National Mosque | compared: umbrella roof with 16 points and the 73 m minaret are as in Time Out and others; no change made | the count of 48 small roofs and other details: no source found |

## The way on foot (Muzium Negara to the LRT)

Built on 25 December 2026. Where it runs, its signs and its tests: `src/transit/walks/klsentral.js` and `tests/klsentral-walk.test.js`.
How it looks: `src/stations/klsentral/link.js`. About 4,800 triangles of our own, about 1,500 on weak devices.

| Part | Built | Source |
| --- | --- | --- |
| Corridor below the towers | white panels, three doors and five lit advert frames on the right; a mural of our own big shapes on the left; grey floor with a black line for blind people; black skirting | walk 1; [Entrance C][c1], [corridor][c2] |
| Lobby | big round white columns, black stripes in the floor, a sign to Platinum Sentral, Q Sentral, Menara CIMB, Hilton and Meridien | walk 1 (sign at 1:24) |
| Escalators and landing | the escalators of the way; white walls and glass | no source shows the house over them |
| Covered walkway | glass with thin steel braces and white blinds on the right, white panels on the left, timber-look slats in gentle waves, three travelators with red caution stickers, a big red advert after them | walk 1 |
| Into the building | a red band with "KL SENTRAL" | walk 1: a red band sign ending in "KUALA LUMPUR" |
| Main hall | pink-beige granite; floor with eight-pointed stars, orange diamonds and black stripes; round red columns; steel arches and two strips of daylight; a gallery; red banners; the KLIA Transit counters with their pink sign; cash machines; a yellow and green recycling machine; a coffee shop with a timber canopy | walks 1 and 2; [concourse][m1], [concourse][m2] |
| Way to the stairs | granite floor with a lattice, a map, the white and red customer service counter, the red wall with the flag | walk 1 (4:39); [east wing][l1] |
| Behind the gates | grey stone walls, dark red timber-look panels, pink and blue advert screens, a white ticket kiosk, grey columns, a yellow line for blind people | walk 1 (4:58); [LRT concourse][l2], [LRT concourse][l3] |

The walks are the videos of [docs/handover/klsentral.md](../handover/klsentral.md):
[walk 1](https://www.youtube.com/watch?v=uYE9kVskHA4) (Muzium Negara to the LRT) and, for the counters,
[walk 3](https://www.youtube.com/watch?v=LaepSFYJSj8) (the other way round). The pictures of Wikimedia Commons were looked at on
25 December 2026; none of them, and no logo, is in the game.

[c1]: https://commons.wikimedia.org/wiki/File:SBK_Line_Muzium_Negara_Entrance_C_3.jpg
[c2]: https://commons.wikimedia.org/wiki/File:KL_Sentral_Renovated_Corridor_1.jpg
[m1]: https://commons.wikimedia.org/wiki/File:KL_Sentral_concourse_%28211030%29.jpg
[m2]: https://commons.wikimedia.org/wiki/File:Cmglee_KL_Sentral_concourse.jpg
[l1]: https://commons.wikimedia.org/wiki/File:KL_Sentral_LRT_Station_%28230506%29_east_wing_concourse.jpg
[l2]: https://commons.wikimedia.org/wiki/File:KL_Sentral_LRT_Station_concourse_%28211110%29.jpg
[l3]: https://commons.wikimedia.org/wiki/File:KJ15_KL_Sentral_LRT_Concourse_20221229_142222.jpg

**Simplified.**
- From the streets one gets to the walkway without ticket gates in reality; in the game the unpaid west part of the museum station's
  hall lies behind its gates.
- The real corridor bends below the towers; ours is straight.
- Nobody has measured the main hall: one crosses it once, from its east wall, and the sizes of its things are ours.
- The real LRT hall is above the platforms; in the game it is below them.
- Three travelators run side by side in reality; here two are on the left and one on the right, so that the middle stays free.
- The mural, the adverts and the screens are plain colours or our own shapes. Shop names are left out.

**Not built:** the wide stair down beside the walkway after the travelators; the red lights, yellow edge lines and red side panels at the
foot of the escalators; the pink-red hanging sign at the LRT; the shop fronts in the hall and the banner for KLIA Ekspres tickets.

**Not known:** the exact sizes of anything; how the house over the escalators and the walkway look from the street; what the adverts
show. That the KLIA Transit counters are on the right is read from walk 3, which shows their pink sign on the left on the way back.

## What still differs

- Inside, the ticket hall of Muzium Negara and the way on foot through KL Sentral are built. The rest of KL Sentral (the concourse away
  from that way, the KLIA Transit gates and platform), NU Sentral and the museum are not.
- The walks from the monorail to Muzium Negara and from the LRT to the monorail are **not built**. They are written down with times,
  levels, stairs and signs in [docs/handover/klsentral.md](../handover/klsentral.md). The numbers there are estimates from the length of
  the videos, up to 25% wrong. The walk from Muzium Negara to the LRT is built (above).
- The tower fronts (Menara Allianz Sentral, NU Tower 2) are still the map's blocks.
- Real adverts and shop signs: none. The frames for adverts on the way are plain colours.

## For job 7a

- The walk between KJ15 and KG15 is built (above): it begins in the hall of Muzium Negara, which has no exit "C" in our data, and goes
  through its gates, over the covered walkway and through the main hall of KL Sentral.
- The data had an exit "C" of KT1 on Jalan Tun Sambanthan, 12 m from the monorail. It was the monorail's: OpenStreetMap has this entrance on
  level 2, on the bridge to NU Sentral (node 10830050822), beside the monorail's entrance A on the ground (node 9504210028). Since 25 December 2026 KT1
  has one exit "A" before the east entrance of the main hall (node 11292475708), straight on over the crossing. In reality one goes through that
  door: the KLIA Transit gates are on level 1 beside the entrance of NU Sentral (klia2), and escalators lead down to the platform inside.
- Monorail MR1 and Kelana Jaya both need the real walk through NU Sentral. A raised link from the monorail ticket hall to NU Sentral
  would go into `links` in `shared/stations.js`, but `links` cannot do a hall, a travelator or a stair that is up one way and down the other.

## Questions for the owner

- Should the National Museum inside be built later, or never?
- The locomotives: one is there. More are cheap, but their places are guesses.
