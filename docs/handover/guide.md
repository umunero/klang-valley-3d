# The arrow: nine small faults (issue 33)

Branch `fix-guide`, part C, 25 December 2026. State: finished, for one pull request.

## What was wrong, and what is there now

| Where | What one saw | Why | Now |
| --- | --- | --- | --- |
| Hang Tuah and Imbi, both monorail | The arrow ended at a wall | It led between the gates of another door | Around the gates of all doors, not only of its own |
| Bandar Utama, Abdullah Hukum | It pointed down through the floor of the platform | The hall below was nearer than the foot of the stairs | Another storey counts 100 times |
| Chan Sow Lin, Bandar Tun Razak, Bandar Tasik Selatan, Bukit Bintang | People stood still at a post or a machine beside the stairs | The ways beside the stairs did not know what stands there | `lane()` in `src/transit/stations.js` looks for a free one |
| 14 stations on the Ampang, Sri Petaling and KLIA Transit lines, and Sri Rampai | From one platform to the other: one ran into the side of a machine in the hall and slipped past it | People turned 70 cm before the point | 30 cm where something stands in the way |
| Bukit Bintang (monorail) | On the last steps the arrow showed the train through the side wall. One slipped along it, 2 s longer | One counts as on the platform 90 cm below it | First up to the end of the stairs |
| In every train | "Get off at Masjid Jamek" right after getting on | Offered at every stop | "Get off too early, at ..." before the right stop |
| Masjid Jamek | The yellow line on the pavement ran into the small house | The pavement of the map goes on below it | It ends with a field of dots, and slabs lead around the corner |
| Every station above the ground | The board over the stairs from the street did not say which lines stop there | | The numbers of all lines, at Masjid Jamek also the direction, because each of its stairs leads to one platform only |
| KL Sentral, KLIA Transit | "Exit C" came up at the monorail, 180 m away | The entrance of the map is that of the monorail | The stairs stand before the main hall. [Notes](klsentral.md) |
| KL Sentral, main hall | No sign to the KLIA Transit and the monorail | | One more row on the signs of the way, and a sign in the hall |
| Ways between two stations | Who left by the other station read the exit and the metres of the first one | The route did not change | The rest of the trip begins at the exit people are led to |
| Trips that only go to a station | 105 to 150 s left on arrival | The way out to the street counted | The time, the bar and the map end where one arrives |
| In the street, at 55 places of 6,593 ways | The way cut the corner of a building, at KLIA T2 also 62 m right through one | Points were moved to the kerb or left out without a look at the walls; and it led to where the buildings are not known | A look at the walls after each of these steps, and no way leaves the known part |

## For others

- **`all.clearStreet(st, u0, u1, v0, v1)`** in `src/transit/stations.js`: takes streets, paths and pavements of the map away in
  this field and keeps the ground. For a station that paves the street itself. Call it before the station is built, as `prepare()`
  in `src/transit/jamekrooms.js` does. Slabs over a pavement of the map are not enough: from some metres above, the pavement is
  drawn over them.
- **`others: { lines, title, text }`** in a file of `src/transit/walks/`: one more row on every sign up to the place where people
  change to these lines.
- A thing in a ticket hall has to be in `s.stands`, else the arrow does not know it. `tests/everyway.test.js` finds it: the arrow
  leads out by every exit, in to the train and over to the other platform, at all 149 stations above the ground, with the looks
  they have in the game (30 s).

## Checked

- `npm test`: 1,190 of 1,190, `npm run build`. Together with the open pull requests 54, 56, 59 and 60: 1,210 of 1,210.
- 1,812 walks from every platform out by every exit and back in, 2,136 from one platform to the other: all arrive, and no arrow
  jumps back and forth.
- 6,593 ways in the street around all stations: 55 places where a way led through a building before, 22 now. These 22 begin in
  yards that are closed all around.
- 52 faults put into the new code on purpose, one at a time: a test notices each. Three more nobody notices: when the running game
  does not take the pavement out (looked at instead), when the arrow keeps 40 cm from the gates of other doors instead of 20, and
  when the way from one platform to the other forgets the stairs one comes down (nobody gets stuck by it).
- Looked at in the game: the boards, the pavement, the entrance of the KLIA Transit and the signs at KL Sentral, by day and by
  night; "Get off too early" on 320 x 568 and on a desktop; a whole trip with the lesson, Semantan to KL Sentral on foot, on 320 x 568;
  walks from one platform to the other at 9 stations.

- Joined with `main` on 26 December 2026, with the ticket machines before the gates and the lesson in the halls: 1,294 of 1,294 tests, `npm run build`, and four whole
  practice trips on 320 x 568: Hang Tuah to Imbi, Masjid Jamek to Merdeka, Bangsar to Putrajaya & Cyberjaya, Semantan to Bangsar.

## Not checked

- A real phone, Safari, Firefox. `npm run check:devices`: the long test comes after this.
- Whether the stairs of the KLIA Transit begin exactly there: from photos and descriptions, nobody measured it.

## Seen, not mended

- On 320 x 568 the panel in the train shows only the first word of a long station name (issue 57).
- IOI Puchong Jaya (SP24): a post stands 8 cm beside the way through the hall. People slip past it.
- Kwasa Damansara: a wide column of the tracks stands right before the stairs of Exit A.
