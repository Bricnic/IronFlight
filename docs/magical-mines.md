# Magical Mines

## Build plan

1. Generate the postcard from Egyptian Empire's art direction and derive normal and roughness maps for five new mineral surfaces.
2. Extend editor data, validation, wireframes and contact controls. Bind trigger volumes to bundled scripts by filename. Never evaluate code from level JSON.
3. Integrate the mine hazards, train and pursuit with fixed-step physics, camera and effects. Use game mph (3.6 per unit/s). Calibrate torches at one unit.
4. Author independent paths as headings and elevation profiles with mitered road seams, full-width gaps and off-line stars. Measure times with a simulated driver and tune them.
5. Connect the Nightmare and its reward to existing gold and star progression. Add the Randomize theme and replay the theme suite.
6. Inspect isolated assets and course screenshots, review seams, turns and landings, iterate on lighting and framing, and record results.

| Course | Clean target | Design |
| --- | --- | --- |
| Claim Jumper | 2:00 | Daylight quarry and a train into the depths |
| Gilded Fault | 2:30 | Gold terraces and mole beds |
| Burrow Bend | 3:00 | Twin jumps in a winding burrow |
| Amethyst Drift | 3:30 | Violet galleries and a series of switchbacks |
| Powder Keg | 4:00 | Alternating blast gates |
| The Long Drop | 4:30 | Long declines broken by rising shelves |
| Heart of the Mountain | 5:00 | Deepest ore seam and multiple breaches |
| Magical Mines Nightmare | 3:00 | Strafe chase ending at an off-axis star and free-drive exit |

## Driving results

The fixed-step driver uses the stock monster truck with full throttle and steering. It weaves for hazards, clears each 12-unit gap and detours nine units off the centerline for the star. Every timed run passed all gates with one star and full health. The times below include the six-second train ride. The Nightmare race clock pauses for its 5.5-second cinematic.

| Course | Race clock | Finish Y | Turns | Jumps | Star side |
| --- | ---: | ---: | ---: | ---: | --- |
| Claim Jumper | 1:59.99 | −107.80 | 10 | 1 | Left |
| Gilded Fault | 2:30.03 | −161.49 | 13 | 1 | Right |
| Burrow Bend | 3:00.04 | −160.09 | 16 | 2 | Left |
| Amethyst Drift | 3:30.00 | −175.81 | 19 | 1 | Right |
| Powder Keg | 4:00.07 | −197.66 | 22 | 2 | Left |
| The Long Drop | 4:30.02 | −226.56 | 25 | 3 | Right |
| Heart of the Mountain | 5:00.04 | −262.59 | 28 | 3 | Right |
| Magical Mines Nightmare | 2:59.96 | −178.71 | 16 | 2 | Left |

With steering disabled, five trucks wrecked. Three were still at the first checkpoint after 320 seconds. Half of each course’s Nitro barrels sit 1.2 units from the centerline, the other half sit 12 units out. The maximum heading change at a road seam is under 9.34°. The paired wall lights are 20 units apart along the route. Torch intensity is calibrated to 50,000 lux at one game unit. The nearest 16 lights are active at a time.

## Editor guide

Add a trigger solid and expand **Advanced**. Pick a bundled script in **On first contact**. Triggers start invisible and nonblocking. The engine sweeps between physics positions to catch thin volumes. Level files store script names only.

| Script | Setup | Result |
| --- | --- | --- |
| `mine-train.ts` | Name a mine train **Lift** and place the finish gate at the bottom of the rail bed. | Mount the car, descend, fade fully to black and cross the finish. |
| `shaft.ts` | Put the trigger below the lip, align its bottom with the shaft floor and put **Fall threshold** lower than the floor. | Follow the fall from overhead and wreck on impact. A new life rearms the shaft. |
| `nightmare.ts` | Order road and ramp solids along the course. Name the 3× centipede **Pursuer** and the off-line gold star **Sunstone**. | Steer by strafing, maintain at least 30 displayed mph on open road, then collect the star to destroy the pursuer and restore free steering. |

**Enable hitbox** controls collision response. **Enable hurtbox** controls damage from damaging prefabs. Check **Show hurtbox** in wireframe, select Resize and drag a face or corner. Uncheck it to resize the model. The volume is absent from Preview and gameplay. Changing **Gem and light color** tints a crystal vein. Its material glows even with the point light set to zero.

Earn gold and collect the star on every standard race to unlock Nightmare. Do both in Nightmare for **Brimstone**. Its exhaust leaves four red plumes and sparks. Skid marks cool to regular rubber over four seconds.

## Visual review

These are subjective screenshot scores from the browser renderer.

| Pass | Score | Observation and revision |
| --- | ---: | --- |
| First drive | 6/10 | The pursuer obscured the truck and gaps showed between walls. Raised the camera, mitered bend seams and closed the galleries. |
| Lighting and staging | 7/10 | Timbers clipped the chase shot, the rail bed looked unsupported and the truck was hard to read. Added camera clearance, sleepers, fill lighting and marked takeoffs. |
| Quarry and hazards | 8/10 | Replaced floating background hills with a quarry skyline, seated crystals on the vault and corrected mirrored dynamite lettering. Separated overlapping bands on the TNT sticks. |
| Final review | 8.5/10 | Kept the star silhouette legible throughout the charge, separated green Nitro from orange TNT blasts, softened the exhaust and gave each gallery its own mineral colors. |

The isolated review covers 13 models from eight angles each, including high and low views. Model counts range from 4,464 to 77,824 triangles. Static checks found no overlapping coplanar triangle interiors in those models and no road overlap suspects. The checks sample the animated poses and cannot guarantee every possible camera angle or rendering device.

## Verification results

The production build succeeded. Vite warned that the main JavaScript chunk is 12.98 MB minified, 2.74 MB gzipped. All 102 tests in the 15 focused suites passed, including the Randomize drive checks for every theme. The browser editor test and all eight Brimstone course checks passed separately.

The wider suite still has known failures. After fixes, the rerun outside the two vehicle matrices recorded 3,387 passes, 35 failures and one skip. The earlier full run also recorded 40 failures in the generated vehicle matrix. All 75 remaining failure names reproduced on a separate snapshot of the original commit `fd4c5ab`. The two long matrices were not repeated in full after the final fixes.

## Reproduction

- Run `node scripts/magical-mines.mjs` to rebuild the eight level files and their order entries from the authored heading and elevation profiles.
- Run `npx vitest run tests/prefab-embed.test.ts tests/mine-hazards.test.ts tests/prefab-yaw-honored.test.ts tests/respawn-reset.test.ts tests/mines-drive.test.ts tests/mines-qa.test.ts tests/level-random.test.ts tests/mine-scripts.test.ts tests/boulder.test.ts tests/prefab-light.test.ts tests/level-collections.test.ts tests/dream-cars.test.ts tests/mine-models.test.ts tests/secret-hints.test.ts tests/contacts.test.ts --testTimeout=150000` for driving, geometry, hazards, scripts and generated tracks.
- Run `npx playwright test e2e/mines-editor.spec.ts --project swiftshader` for the editor controls, drag, undo and Preview.
- Start Vite on port 5193. Run `node scripts/inspect-mine-models.mjs` and `node scripts/inspect-mines.mjs 0:lane-78 0:train3 1:fall 1:impact-nitro-barrel 2:bug 3:lane-76 4:brim 5:jump 6:lane-65 7 7:star 7:star2.4 7:star3.16 7:star4.8` for captures under `artifacts/mines`.
