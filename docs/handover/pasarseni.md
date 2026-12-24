# Handover: Pasar Seni, Merdeka, Plaza Rakyat (25 December 2026)

Branch `claude/place-pasar-seni-312d2f`, not pushed. Notes per part: [pasarseni.md](../places/pasarseni.md), [merdeka.md](../places/merdeka.md).

## Done (commits)
- `a56e1b9` Real exits, glass entrances, signs, Petaling Street gates and roof, temple, Central Market, bus bay boards, names on 118 Mall, Stadium Negara and Pudu Sentral. Test: `tests/pasarseni.test.js`.
- `31621ae` The two notes in `docs/places`.
- `b39c58e` From Street View: gate board with the Chinese name, temple and market colours, blue entrance frames.
- Exits: Pasar Seni MRT has A and B only (C is the link). LRT KJ14 has D and E. Merdeka has A, B, D. Plaza Rakyat has one.

## Still a guess
- Look of the raised stations KJ14 and AG8/SP8, all platforms, ticket halls, Merdeka entrances: shared look, not checked.
- Temple hall and court; paving lines; bus bay positions are from OpenStreetMap, lines from klia2 (15 Nov 2026).
- Merdeka 118: plan matches OpenStreetMap, glass not compared with photos. Not changed.

## Seen in Street View, not built
- Temple: two-storey wings with columns and friezes on both sides of the tower, a richer tower (Jun 2024).
- Central Market: pale blue wall, white scalloped cornice, tall black windows with stepped white surrounds (Jul 2018).
- Bus hub: ground under the concrete LRT viaduct, steel railings, yellow tactile paving, yellow-black kerbs, Rapid KL buses (Mar 2024).
- Not seen: the Jalan Tun Tan Cheng Lock gate, Merdeka and Plaza Rakyat outside (no coverage or hoarding).
- Street View: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=LAT,LON&heading=DEG`.

## Open, in order
1. Watch walk-through videos: Pasar Seni MRT to LRT, Merdeka to Plaza Rakyat. Build ticket halls and the two links.
2. "Confluence" theme (Pasar Seni) and Merdeka art (Rukun Negara wall, star ceiling, state flags).
3. Temple wings, market cornice and windows, bus hub railings.
4. Bridge from Plaza Rakyat to Pudu Sentral; stadiums; the walkway to Kuala Lumpur station.
5. Update `merdeka.md` with links and dates.

## Needed from job 7a's files
- KJ14 exit D: the real one is about 59 m north of the middle; exits in `src/transit/stations.js` can only be near the hall (here u = 27). Needs a longer exit shape.
- Two paid links: Pasar Seni C (65 m, MRT B2 up to a bridge over Jalan Sultan Mohamed, into the LRT concourse) and Merdeka C (180 m, to Plaza Rakyat). Need a walkable way.
- Crash: `board` on exits in `shared/stations.js` is read as `s.own.part(...)` at `src/transit/stations.js:1168`. If a station has no file of its own (tests without the file glob), `hallInside` fails. Guard it with `s.own &&`.

## Checked
- `npm test`: 173 pass. `npm run build`: passed on 25 December 2026, after the last commit.
- In the game, by day: entrances A and B, gate, temple, Central Market, 118 Mall door, Plaza Rakyat. Night: entrance A and the gate. Walked from MRT exit B down to the platform, and out at Plaza Rakyat. No new console errors.
## Not checked
- "Lowest" quality in the browser (only triangle counts in tests), Merdeka platform, exits A, D of Pasar Seni and Merdeka, the second gate, `check:devices` (not run on purpose).
