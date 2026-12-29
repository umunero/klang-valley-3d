# Tunnels: apart from each other, with a wall round every mouth (29 December 2026)

From the front window of a train the floor of another tunnel hung in the air ([issue 64](https://github.com/umunero/klang-valley-3d/issues/64)). [Pull request 82](https://github.com/umunero/klang-valley-3d/pull/82) laid
the tracks apart. When it was joined with the newest `main` ("Join 82", [pull request 138](https://github.com/umunero/klang-valley-3d/pull/138)), the ends of the tunnels were looked at as well: there one saw the sky through the ground.

## What it brought

| | Before | Now |
| --- | ---: | ---: |
| Stretches where one tunnel stands in another one, all lines | 51 | **0** |
| The deepest of them | 1.84 m | 0 |
| Mouths of tunnels with a wall that one can see, of 26 | 0 | **26** |
| Room between a train and the wall to the next tunnel, at its narrowest | not counted | 15 cm |

The stations and their platforms are where they were. **How deep the tunnels really lie is not known**, see [Tun Razak Exchange](../places/trx.md#the-tunnels-around-the-station).

## How it works

- **Where the tracks lie:** the list `BENDS` in [scripts/lib/settle.mjs](../../scripts/lib/settle.mjs), and `npm run data:stations`. All about it stands on the page of
  [Tun Razak Exchange](../places/trx.md#the-tunnels-around-the-station).
- **All that is seen of a tunnel** is made in [src/transit/track.js](../../src/transit/track.js). It has three groups: `deep` is seen only by somebody below ground, `open` by everybody on the ground, and `dark` only by
  those who are not below ground. The first 50 m of a tunnel are in `open`, too, because one can look into them.
- **The mouth:** `portal()` builds a wall where the tube begins. It has an opening as wide as the tube, a top, a back and two ends, and it stands a little higher than the ground, so nobody walks over its edge onto the tracks. The
  old wall looked into the hill and stood 10 m too far inside: nobody ever saw it.
- **The dark end:** `plug()` closes the 50 m for people outside. Without it there was daylight at the end of every tunnel. Who rides in the train does not see it.
- **The floor:** below the tracks lies a second floor, 6 cm lower, in a cutting and in the first 50 m of a tunnel. The ground has an opening there, and without that floor a light blue line shows between the two tracks.
- **The walls of a cutting** have an end where the next piece has no wall, at the half-sunken stations for example. Before they were open like a box.

## When you change something

- `tests/tunnels.test.js`: no tunnel stands in another one, trains can climb the new stretches, the platforms lie where they were, and no train touches the wall between two tunnels, also not in a bend.
- `tests/track.test.js`: at every mouth it looks from a train that comes, and from a bridge, at 600 spots of the wall, the floor and the tunnel. No look may end in the sky. In every cutting the floor has no gap, and the walls are closed.
- A wall between two tunnels stands in the middle between the tracks, less 10 cm. The narrowest place is on the Kelana Jaya Line: 3.6 m from track to track, for cars that are 2.65 m wide.

## How it was checked

- Pictures from the front window at the twelve places where the faults had been, before and after, and of ten mouths from the air and from the train.
- Whole rides with a moving train: Tun Razak Exchange to Bukit Bintang on "high", Persiaran KLCC to Ampang Park on "medium", Pasar Seni to Masjid Jamek on "lowest".
- The four half-sunken stations (Sri Rampai, Hang Tuah, Sri Petaling, Jalan Ipoh) from the platform along the tracks.
- All 2,919 tests pass, `npm run check:stations` finds nothing new, and `npm run data:stations` changes nothing. The street before Lot 10 is as heavy as before.
- **Not checked:** a real phone, and how smooth it is on a graphics chip.

## Open

All of these are older than this work.

- **KL Sentral, KLIA Transit:** a train to KLIA T2 begins at the platform of the other track. Right behind the station it goes over to its own, from -2850, 2687 to -2886, 2709, and there is no tunnel for that: it drives through
  the wall and for about 40 m through black nothing.
- **Pasar Seni, Kelana Jaya Line:** the paving and the stairs of a footpath lie across the cutting right before the mouth at -1850, 1401, as high as the front window.
- **A blue strip on the walls of the cuttings,** also on the new walls round the mouths. It is seen from above, for example at Taman Equine, Semantan and Kuchai, and it is widest on "lowest". The map files bring the openings over
  the tracks (`trenches()` in [scripts/lib/site.mjs](../../scripts/lib/site.mjs)), but the ground is not cut there: its picture is only see-through, with a soft edge that looks like water, see `makeTile()` in
  [src/world/make.js](../../src/world/make.js). The openings for stairs are cut out of its shape (`world.holes`, `world.cuts`).
- **Where tracks begin to go down,** the opening begins one point of the map too late: about 8 m of grass lie on the tracks, for example at Pasar Seni, UPM and Stadium Shah Alam.
- **A way to mend both, not tried:** give the openings over the tracks to `world.cuts` when the tracks are laid, as pieces without a dent, one for every 10 m, and begin one point earlier. That also cuts flat footpaths, so the one at
  Pasar Seni may go, too. First look which streets cross a cutting without a bridge in the map: they would get a gap.
- **Ampang Park, Kelana Jaya Line:** the sky is black for the last 40 m of the open cutting. The light in a train (`travel.light`) goes by the map, and there the tunnel is longer than the one that is drawn.
- **At the end of underground halls** the round tube stands a little way in the square hall, with black gaps beside it, for example at Bukit Bintang, Tun Razak Exchange, Masjid Jamek and KL Sentral.
