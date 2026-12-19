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

| Course | Race clock | With portals | Finish Y | Turns | Jumps | Star side |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Claim Jumper | 1:59.99 | 1:09.18 | −107.80 | 10 | 1 | Left |
| Gilded Fault | 2:29.98 | 1:40.43 | −161.49 | 13 | 1 | Right |
| Burrow Bend | 2:59.96 | 2:10.06 | −160.09 | 16 | 2 | Left |
| Amethyst Drift | 3:29.95 | 2:47.52 | −175.81 | 19 | 1 | Right |
| Powder Keg | 3:59.99 | 2:52.95 | −197.66 | 22 | 2 | Left |
| The Long Drop | 4:29.89 | 3:25.12 | −226.56 | 25 | 3 | Right |
| Heart of the Mountain | 4:59.91 | 3:55.19 | −262.59 | 28 | 3 | Right |
| Magical Mines Nightmare | 2:59.95 | 2:08.08 | −178.71 | 16 | 2 | Left |

With steering disabled, three trucks wrecked. Five were still at the first checkpoint after 320 seconds. Half of each course’s Nitro barrels sit 1.2 units from the centerline, the other half sit 12 units out. The maximum heading change at a road seam is under 9.34°. The paired wall lights are 20 units apart along the route. Torch intensity is calibrated to 15,000 lux at one game unit. During gameplay, torch courses use a stable pool of 6 local lights on Low and in VR, 8 on Medium and 12 on High. The pool favors fixtures ahead of the driver. Distant lights fade before their slots move, and flashes borrow slots. The editor's preview still uses up to 16 sources.

## Magic portals

Press the backquote key and check **Magic portals**. It starts off, saves in this browser and turns off with **Reset tuning**. Both kinds of portal are hidden and inactive during normal gameplay. The editor shows the models so you can place them.

Drive through a turquoise ring to emerge at the gold ring facing down the next stretch of track. Driving around a ring leaves you on the normal route. The 27 entrances sit five seconds after selected checkpoints on the stock truck's clean line. Other vehicles and driving speeds change that interval. Each shortcut crosses only the next gate. The last stretch of each race stays intact.

To add one, place a `magic-portal-exit` on the road, give it a unique **Name** and set **Yaw** in the direction of travel. Put a `magic-portal` at the start of the shortcut and choose the exit in **Destination**. The default `random` picks from all exits in this level on each traversal. An unnamed exit uses its ID. Renaming an exit updates linked entrances. Avoid naming an exit `random`, which is reserved.

## Hazards and pursuit

TNT launches the car three vehicle heights and still removes two parts and half its health. Nitro launches the wreck six vehicle heights. Heights use intact vehicle part bounds and the current gravity. Tall chambers allow the debris to clear the vaults. Moles and millipedes both knock the car about one vehicle height into the air. A mole removes 15% integrity and tears off one random part. A millipede bursts through the wall with six rocks, hits harder sideways, removes 33% integrity and tears off two distinct random parts.

Below 40 mph of forward progress the centipede closes at 10 mph. Accelerating can reopen the gap to 26 units. The last gallery guides the truck to the Sunstone even at full opposite strafe. A pickup across the width of the lane covers late approaches. After the beam cinematic, drive freely to the finish.

## Editor guide

Select a solid and open **Advanced → Camera collision** to keep the camera on the player's side of it. This works independently of **Enable hitbox**. New solids default to off. Magical Mines enables it for the cave walls, floors, shaft linings and ceilings.

Add a trigger solid and expand **Advanced**. Pick a bundled script in **On first contact**. Triggers start invisible and nonblocking. The engine sweeps between physics positions to catch thin volumes. Level files store script names only.

| Script | Setup | Result |
| --- | --- | --- |
| `mine-train.ts` | Name a mine train **Lift** and place the finish gate at the bottom of the rail bed. | Mount the car, descend, fade fully to black and cross the finish. |
| `shaft.ts` | Put the trigger below the lip, align its bottom with the shaft floor and put **Fall threshold** lower than the floor. | Controls stay live until the car center is 5 units below the trigger top (halfway down for triggers shorter than 10 units). The car tumbles away from walls during the overhead shot. Any attached part or wheel hitting the floor wrecks the car. A new life rearms the shaft. |
| `nightmare.ts` | Order road and ramp solids along the course. Name the 3× centipede **Pursuer** and the off-line gold star **Sunstone**. | Steer by strafing, maintain at least 30 displayed mph on open road, then guide the car into the mandatory star pickup to destroy the pursuer and restore free steering. |

**Enable hitbox** controls collision response. **Enable hurtbox** controls damage from damaging prefabs. Check **Show hurtbox** in wireframe, select Resize and drag a face or corner. Uncheck it to resize the model. The volume is absent from Preview and gameplay. Floor crystals are solid unless **Enable hitbox** is off. Inverted ceiling crystals stay decorative. Changing **Gem and light color** tints a crystal vein. Its material glows even with the point light set to zero.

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

## Portal and hazard update checks

All 81 focused tests passed across nine suites. The driver finished all 16 runs with every checkpoint, the star and full health. The 27 shortcuts activated 5.00 to 5.01 seconds after the preceding checkpoint. The separate browser test verified the default, persistence, reset and both destination options. The production build succeeded with a warning about the main JavaScript chunk at 13.02 MB minified and 2.75 MB gzipped.

The shaft lining now meets the underside of the road and extends into the floor. Browser captures show the repaired quarry edge, the recessed breach, both rings and the revised torchlight. A physical launch test inside Gilded Fault verifies that the Nitro wreck can reach its intended height.

## Original release checks

The production build succeeded. Vite warned that the main JavaScript chunk is 12.98 MB minified, 2.74 MB gzipped. All 102 tests in the 15 focused suites passed, including the Randomize drive checks for every theme. The browser editor test and all eight Brimstone course checks passed separately.

The wider suite still has known failures. After fixes, the rerun outside the two vehicle matrices recorded 3,387 passes, 35 failures and one skip. The earlier full run also recorded 40 failures in the generated vehicle matrix. All 75 remaining failure names reproduced on a separate snapshot of the original commit `fd4c5ab`. The two long matrices were not repeated in full after the final fixes.

## Torch rendering benchmark

Start Vite on port 5193 and run `node scripts/perf/mine-torches.mjs low current`. Substitute `medium` or `high` to compare tiers. The script uses Chromium with hardware acceleration and records the GPU, timings, shader links and a screenshot under `artifacts/mines`.

The following measurements use Intel UHD graphics at a 1280×720 viewport. Each first pass samples 144 camera positions through Gilded Fault after the initial scene render. A one-pixel readback forces GPU completion on each sample. These synchronized timings include driver stalls and are specific to this test setup.

| Quality | Shader links before → after | Median frame before → after | 95th percentile before → after |
| --- | --- | --- | --- |
| Low | 17 → 0 | 16.1 → 10.5 ms | 19.8 → 14.4 ms |
| High | 21 → 0 | 26.4 → 21.8 ms | 34.4 → 30.1 ms |

Medium recorded zero links with the fix. The worst Low frame on the first pass went from 5,902 ms to 21.7 ms. The return to the start for the second pass still caused an isolated 153 ms frame with no shader links. The benchmark excludes initial level loading.

## Reproduction

- Run `node scripts/magical-mines.mjs` to rebuild the eight level files and their order entries from the authored heading and elevation profiles.
- Run `npx vitest run tests/magic-portals.test.ts tests/prefab-embed.test.ts tests/mine-hazards.test.ts tests/prefab-yaw-honored.test.ts tests/respawn-reset.test.ts tests/mines-drive.test.ts tests/mines-qa.test.ts tests/level-random.test.ts tests/mine-scripts.test.ts tests/boulder.test.ts tests/prefab-light.test.ts tests/level-collections.test.ts tests/dream-cars.test.ts tests/mine-models.test.ts tests/secret-hints.test.ts tests/contacts.test.ts --testTimeout=150000` for driving, geometry, hazards, scripts and generated tracks.
- Run `npx playwright test e2e/mines-editor.spec.ts --project swiftshader` for the editor controls, drag, undo and Preview.
- Start Vite on port 5193. Run `node scripts/inspect-mine-models.mjs` and `node scripts/inspect-mines.mjs 0:rim 0:portal 1:portal-exit 2:wall 2:breach 0:lane-78 0:train3 1:fall 1:impact-nitro-barrel 2:bug 3:lane-76 4:brim 5:jump 6:lane-65 7 7:star 7:star2.4 7:star3.16 7:star4.8` for captures under `artifacts/mines`.
