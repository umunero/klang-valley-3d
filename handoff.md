# Handoff: the missing Perodua and Proton cars

28 December 2026. Branch `claude/project-thread-wbuuio`. The work stopped here because the owner asked for it. **No pull request is open for this branch**, and nothing of it is in `main`.
The job: one version of each missing model, made in code, cars on sale first, with moving parts, as real as possible, and light enough for weak devices.

## Done, in `main`

Bezza, Axia, Viva, Savvy, Gen-2, Waja, Inspira, Kenari, Satria Neo, Rusa and Arena. The last two came with pull request 110. Each has a note in `docs/handover/` and a file in `tests/`.

## On this branch, not in `main`

- **Today's Proton Saga** (2025, `newsaga`): body, lamps, grille, wheels, inside, and doors, windows, bonnet, boot and petrol flap that open. Sources, sizes and guesses: [docs/handover/saga-2025.md](docs/handover/saga-2025.md).
- **A repair for every car** in `src/life/carparts.js`: the bar behind the grille and the radiator keep behind a round nose. On the new Saga their ends came out through the grille.
- `plain: false` in the table of a car: the ribbon keeps its surfaces from far away too.

## Half done

The new Saga can be used as it is. What is still simpler than on the real car:

- The grille has slim bars where the real one has many small scales.
- Missing: the line above the sill, the fold on the bonnet, the bars in the lower opening, the sensors for parking, the small lamp in the mirror, and the slots at four spokes.
- From far away the grille and the lamps are only plain dark and bright pieces.
- `docs/STATUS.md` counts sixteen real cars already. That is right only when this branch is merged.

## Open: not started

- **Proton:** X50 (would be next), S70, X70, X90, e.MAS 5, e.MAS 7, Persona, Iriz, Exora, Perdana, Preve, Suprima S, Ertiga, Tiara, Putra, Juara.
- **Perodua:** Alza, Aruz, Ativa, Traz, QV-E, Kembara, Kelisa, Nautica.

All real cars are only on the test pages. Cars in the streets are switched off (`cars` is 0 in `src/core/settings.js`).

## Checked

- `npm test`: 2,518 of 2,518 pass. `npm run build` is good. Both on the code of this branch, before `main` got pull request 113, which is not merged in here.
- The new Saga by day and by night, near and from the middle distance, open and shut, in a hidden Chrome without a graphics chip. It was laid over Proton's pictures from both sides, one front corner and one rear corner.
- Under the open bonnet: the new Saga, Inspira, Bezza and Gen-2 after the repair.

## Not checked

- A real phone or tablet, and how smooth many of these cars run.
- By eye after the repair: Wira, Viva, Savvy and Arena. Their bar moved back a little too. The tests for moving parts pass for them.
- The new Saga from straight in front, straight behind and above, against the real pictures.
- Nobody but the session that built it has reviewed it.

## Sources

| Source | Works? |
| --- | --- |
| [www.proton.com](https://www.proton.com/models) and `cms-assets.proton.com` | Yes. The page `/colours` of the new Saga has 48 pictures all around the car, and the owner's manual has length, overhangs and track. Not tried for the other models, but leaflets were found for S70, X50, X70 and X90. The pictures belong to Proton: only measure, copy nothing |
| [Getoutlines](https://getoutlines.com) | Yes, CC BY 4.0. All its drawings that can be used for a missing model are used |
| `www.perodua.com.my`, `proton.com/en` | The connection was cut. Not tried again |
| Wikimedia | Refuses downloads without contact details. The owner said no to sending the address of the repository. Do not try again |
| Roboflow, Openverse | Refused (403), and limits |

How the pictures all around were measured: picture 6 is the front, 18 the left side, 30 the back, 42 the right side, with 7.5 degrees between two. The camera was worked out from the wheels and the sizes in the manual: 11.58 m from the
middle of the car, 1.23 m high, focal length 2,050 pixels at a width of 1,200. Places seen in two pictures were measured in both. The small programs for it were not kept.

## Questions for the owner

1. May this branch go into `main` as a pull request?
2. Go on with the X50 after that, or leave the cars at sixteen?
3. For Perodua's cars and the old Protons there is no source yet. Can you send photos from the front, the back and the side?

## Next step

Merge the newest `main` into this branch, run `npm test` and `npm run build`, look at Wira, Viva, Savvy and Arena with an open bonnet on `/dev/garage.html`, then open the pull request. For the next car copy the table `NEW_SAGA` and `tests/newsaga.test.js`.
