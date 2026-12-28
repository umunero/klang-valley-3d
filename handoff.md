# Handoff: the review of the real cars, 28 December 2026

Work stopped here because the owner said so. This is the state of the **review** of the cars from Perodua and Proton. How each car was built stands in `docs/handover/`, one page for each.

This page lies only on the branch `claude/project-thread-md02f2`. The branch is `main` at 1af3002 and this page, with no code of its own. No pull request was opened for it.

## Done

Everything below was reviewed and is in `main`. The site online was updated and opened without errors after each of the two rounds.

| Pull request | What | How it came into `main` |
| --- | --- | --- |
| 89 | The shapes of the cars load only when there are cars | merged |
| 91 | The thin door lines of the Kancil, Saga and Wira | merged |
| 92 | Metallic paint, clear lamps, tinted glass, real tyres | with 103, so GitHub shows it as closed |
| 95 | Moving parts: doors, windows, bonnet, boot, driving | with 103, so GitHub shows it as closed |
| 101 | Bezza, Axia | with 103 |
| 103 | Viva, Savvy, Gen-2, Waja, Inspira, Kenari, Satria Neo | merged, e02e8b4 |
| 110 | Rusa, Arena | merged, 4797396 |

With the first Kancil, Saga, Wira and Myvi that makes 15 cars. Travellers do not see them: `cars` is 0 in `src/core/settings.js`.

Faults that the review found, all repaired by the sessions that built the cars:

- The dark lines around the shut doors of the moving cars were broken into dashes.
- `dev/fleet.html` gave 42 errors after pull request 89.
- Bezza and Axia had streaks of light above the rear wheel, from some metres away.
- The strip on the doors of the Waja looked like a dashed line from 6 m.
- A band of light on the rear bumper of the Inspira stopped with a hard edge.
- `dev/garage.html` did not open any more, because `src/life/movingcar.js` imported something that was gone. A test loads that file now.
- On the moving Rusa a black plank stood out below the windscreen, and dashed lines ran over the front lid.

## Half done

Nothing in this review. Today's Saga was being built in another session when the work stopped. It was **not** reviewed and is not in `main`. Its state stands in the handoff of that session, if there is one.

## Checked

- On 4bae682, the content that went into `main` with 110: all 2,492 tests and the build pass. Pull request 113 came after that and is not part of this review.
- For each new car: pictures near and from the middle distance, from several sides, by day and night, and with everything open.
- All 15 moving cars in the garage, shut and open, after the last repairs.
- The normal shapes of the older cars were compared number by number before and after each new car. They changed only where a repair was meant.

## Not checked

- **A real phone, or any device with a graphics chip.** All pictures were drawn by the processor. How smooth many cars run was not measured.
- **Cars driving in the streets.** With cars switched on in a copy the city loaded without errors, but in 200 seconds no car came into the picture.
- **Photos.** The cars were compared with drawings by those who built them. The review did not compare them with photos. What is a guess stands under "Guessed" on the page of each car.
- The long tables of coordinates and the test files of the single cars were not read line by line.
- Safari and Firefox.

## Open

- The moving shapes have little room left below the limit of 10,000 triangles: the Inspira has 9,998, the first Saga 9,964.
- The branches of 92 and 95 (`claude/project-thread-aiaf5d`, `claude/project-thread-0jkp3b`) hold nothing that is not in `main`.
- There is no GitHub issue for the cars, so no pointer was put anywhere.

## Questions for the owner

1. Shall today's Saga still be finished, reviewed and merged, or rest on its branch?
2. When shall travellers see the cars? Before that somebody has to look at them in the streets and on a real phone.
3. Are there photos of the cars, above all from close to the lamps? They would settle most of the guesses.

## Next step

When the owner says go on: review today's Saga like the others. The way that found the faults:

1. Merge today's `main` into a copy of the branch, then `npm test` and `npm run build`.
2. Compare the shapes of all older cars, normal and moving, before and after.
3. `/dev/fleet.html?level=medium` for near, and `?level=lowest` in silver for the middle distance. Look above the rear wheel for streaks (`calm: true` cures them).
4. `/dev/garage.html?car=...` shut, open, and from the side at 6 m. Look for dashed light lines on thin strips (`lump(..., true)` cures them), and for anything black that stands out of the body.
5. From behind: a band of light on the bumper with a hard end (`fade: true` beside `ledge` cures it).

When branches are stacked on each other and `main` is merged into each, GitHub can report a conflict that git itself does not have. Then merge `main` into the last branch once more and merge only that one.
