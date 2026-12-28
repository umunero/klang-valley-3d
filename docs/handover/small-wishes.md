# Small wishes of the places and lines (issue 37)

Done on 27 December 2026. How to use each option stands in [src/stations/README.md](../../src/stations/README.md) and
[src/stations/lines/README.md](../../src/stations/lines/README.md). The numbers are those of [joining.md](joining.md).

## New for stations and lines

| Wish | What there is now |
| --- | --- |
| Roofs on footbridges of the map | `covered: [x, z, r]` in `shared/stations.js`. Used at Abdullah Hukum and Bandar Utama. The rails are the walls; there is no glass |
| One helper for covered bridges | `coveredLinks()` and `linkPiers()` in `src/stations/parts.js`. Abdullah Hukum and Bandar Utama use it. `bukitbintang/bridges.js` does not: it has shapes of its own |
| Brick ground | `brick: [rings]` in `shared/stations.js`. **Not used yet:** Masjid Jamek still lays its own squares (`pave()` in `masjidjamek.js`) |
| Words on the platform boards | `signs.words`, by the end of the line. The number of the platform stays that of the guide. **Not used yet** |
| 1 The code of the station | `t.station` in the tools of `shell` |
| 2 Colours of exit and hanging boards | `signs.exit`, `signs.below`. **Not used yet** |
| 3 Colours of a station | `colors: { PY20: { wall, seat } }`. The `putrajaya-*.js` files are left as they are |
| 4 Platform doors | `platform.doors`. Black on the Kajang Line, orange and yellow on the Putrajaya Line |
| 5 Posts of a file | `shell.posts`, and `t.roofs` |
| 6 The hub | `t.s.others`; the drawn line map marks these stations as places to change |
| 7 Dark ceilings | `inside.ceilingLight`, `light` of `lamps()`. **Not used yet** |
| 8 Counters in halls on the ground | `inside.deep`. **Not used yet** |
| 15 to 19 | Columns, floor inlays, a slanted path, `roof('truss')`, gate signs and `gates('cabinet')`, adverts on both sides of `stands()`. Only the last one changes what is there today |
| 17 Vault | `shell.vault` for its colours |
| 20 Shared code of a line | Was there already: a folder in `lines/`, like `mrt/` |

## Faults

- Jumping on stairs: `Player.walk()` keeps it now, `Travel.after()` does nothing about it.
- The board of an exit at a station on the ground has a bar and posts: KJ4 (A, B), AG9 (A), SP18 (A, B), PY15 (A).
- The monorail has its lid between the beams at every raised station, from `src/transit/track.js`.
- Hang Tuah: no column before a poster any more; that was already so. What was left of the same fault at Masjid Jamek and Plaza
  Rakyat (AG7, AG8) is gone too.

## Not done

- Two halls or two stations in one file, and rooms at a slant: issue 36 rebuilds that code.

## Questions for the owner

1. Which platform boards should say what, and at which stations? (`signs.words`)
2. Which halls have green exit boards, and which stations below the ground red hanging boards? (`signs.exit`, `signs.below`)
3. Do the orange frames of the Putrajaya platform doors look right? The exact colours are a guess from the handover notes.
4. Are the footbridge of Abdullah Hukum and the walkway of Bandar Utama covered all along, and with which kind of roof?
