# KL Sentral and Muzium Negara: what matches the real place

Files: `src/stations/klsentral.js` (KJ15, KT1, MR1), `src/stations/muziumnegara.js` (KG15), their entries in `SITES` in
`shared/stations.js`, and `tests/klsentral.test.js`. Looked up on 25 December 2026.

**How this was checked.** Only text pages could be read. Photos, Street View and video guides could **not** be opened in this
session, so no shape or colour below was compared with a picture. Where a page does not say something, it is "not known".
Nothing was drawn from memory without being listed here as such. No KTM, although its trains use the KL Sentral building.

Sources (all read on 25 December 2026):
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

| Part | Source says | Game now | Differs |
| --- | --- | --- | --- |
| Entrance A | south of Jalan Damansara; Q Sentral, Menara CIMB, St. Regis | glass entrance, name board, post, signpost | glass colours not known |
| Entrance B | north side, across from the museum, glass roof, lift to street and unpaid area | same, with a glass lift beside the stairs | size and colour of the lift not known |
| Entrance C | inside the gates, start of the walkway to KL Sentral; no street exit | none (not a street exit) | walkway not built, see below |
| Entrance look | shaped like quartz crystals (klia2, Wikipedia) | the shared `crystal` piece | as for the other crystal stations |
| Ticket hall | level B2: machines, customer service, gates; theme: history of public transport | the old escalator menu; no hall | **no hall** (needs a plan of the hall: not known) |
| Platform | one island, level B3; 1 to Kajang, 2 to Kwasa Damansara | shared platform | art panels and benches not built |

The map had both entrances as small buildings (12 m and 6.6 m high). They are hidden, because the file draws the entrances.

## KL Sentral

| Part | Source says | Game now | Differs |
| --- | --- | --- | --- |
| Kelana Jaya platforms | two side platforms; level 1 of the transit concourse (mrt.com.my) or "one level up" (klia2); platform 1 to Gombak, 2 to Putra Heights | shared raised station | colours and signs not known; levels differ between sources |
| KLIA Transit | one island (Wikipedia), ground level under the concourse (klia2) or the same level as the LRT (mrt.com.my) | shared underground station | sources disagree; not known |
| Main hall | Kisho Kurokawa; looks "ornate" in a roof photo caption only | the map's block (145 m x 38 m, 22 m high) with a neutral stone base, grey-blue glass band and name boards | **real shape, roof and colours not known**; the base is a placeholder |
| NU Sentral | mall of eight levels on Lot G, towers above; the way between the station and the monorail | the map's blocks with a dark placeholder base and name boards (NU SENTRAL, PARKSON); NU Tower 2 and Menara Allianz Sentral boards | outside look and the real name sign not known; no inside |
| Monorail MR1 | raised, two side platforms around one track; stairs, escalator, lift to the concourse; motorbikes park in the open space under it | shared station, plus concrete floor strip, two rows of motorbikes, a post, a bus stop and a signpost | colours of the station not known |
| Way MR1 to KL Sentral | 410 m, leave the gates, overhead bridge into NU Sentral, through the mall, out into the transit concourse | the map's raised footways only | **not checked**; not walkable as the real way |
| Signs | KLIA2 says the LRT station is now called "KL Sentral-redONE" (since 29 May 2023); Japanese was removed from the signs in 2025 | boards say "KL Sentral" | the new name is not on our boards, because the maps and signs may still show the short name |

## Around (outside only)

| Building | Game | Not known |
| --- | --- | --- |
| National Museum | the map's building, two mosaic murals on the front (two murals are in several sources), a porch with columns, the name, a roof with horns (Minangkabau style, sources) | colours of the murals and roof; the real porch; where the steam locomotive stands (the museum has one outdoors), so ours is a guess |
| Q Sentral, Menara CIMB | name boards on the sides to the walkway, neutral base | colours, shape, heights (map heights were not checked) |
| Hilton, Le Meridien | name boards high on the towers | colours, shape; **St. Regis has no board** (the map has only its canopy) |
| Sentral Residences, Platinum Sentral and other lots | untouched | everything |
| National Mosque | compared: umbrella roof with 16 points and the 73 m minaret are as in Time Out and others; no change made | the count of 48 small roofs and other details: no source found |

## What still differs

- No station has an inside from a video guide: none could be watched here. Hall, gates, signs and platform art of the four stops are
  as before.
- The walkway between KL Sentral and Muzium Negara (240 m, three flights of escalators up to a raised, covered way over Jalan Stesen
  Sentral 5, partly underground, free to walk, inside the gates at Muzium Negara) is **not built**. The map already has raised footways
  along that line, but they were not compared with the real walkway. Sources say 200 m in one place, 240 m in the others.
- Adverts and shop signs: none added.

## For job 7a

- The walk KJ15 to KG15 ends at entrance C of Muzium Negara, which has no street exit in our data; the way is "through the gates", and
  the other way round, from KL Sentral, goes by the arrival hall at the east end of the main building.
- The data has an exit "C" of KT1 on Jalan Tun Sambanthan at (-2653, 2779), 12 m from the monorail. Its sign says ERL. The real
  KLIA Transit gates are said to be on level 1 beside the NU Sentral entrance (klia2). That exit looks wrong.
- Monorail MR1 and Kelana Jaya both need the real walk through NU Sentral. A raised link from the monorail ticket hall to NU Sentral
  would go into `links` in `shared/stations.js`, but the real path is not known.
