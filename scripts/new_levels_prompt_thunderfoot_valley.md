# Thunderfoot Valley

A footprint fills with rainwater. Ripples race across it. The next foot is already on its way down. Drive beside a migrating herd and use the paths it makes.

![An orange muscle car bounds over red clay beneath a giant sauropod as feathered dinosaurs cross a fern-lined road.](concept-art/thunderfoot-valley.png)

## Implementation brief

Draw up a plan to implement **Thunderfoot Valley** (`thunderfoot-valley`) as an official collection. Then carry it through implementation, playtesting and polish autonomously. Build seven races and one three-minute **Nightmare**. Use the existing gold-medals-and-stars unlock rule for the eighth slot. Give the finale its own banner, thumbnail and unlockable car.

Start alone in a fern forest at first light. The opening bends are lined with round ponds. Only when the player jumps onto the ridge does the camera tilt up for two seconds and reveal that the ponds form a trail of footprints. An enormous blue-green sauropod steps over the finish arch. Its foot lands well beyond the road, opening the pass to the next valley.

Keep the animals at full scale. A front foot is about two car lengths across. Give the lead animal a pale crescent over its left eye so the driver can recognize it in the valley, above the canopy and finally in the storm. Build the route around the migration. Sometimes the fastest move is to duck in just behind a lifting foot.

**First playable test**

Prototype one crossing with two adults before building the whole herd. From the chase camera at full speed, a new driver should be able to tell which foot will land next and where to go. Run this test with sound muted and shadows disabled. Keep the leaf movement and puddle ripples visible on the lowest graphics setting.

## Look and materials

Copper-red clay should cut a clear line across deep emerald tree ferns and pale basalt terraces. The cliffs carry several tiers of narrow white waterfalls. Use long dawn shadows, an afternoon dust front, then indigo rain with warm light breaking through at the finale. Give animals convincing shoulder movement, folds behind the knees, counterbalancing tails and feet that plant without sliding.

Generate six tileable surfaces — damp red clay with tire grooves, cracked sun-baked mud, fern leaf litter, columnar basalt, amber-veined petrified wood and mottled blue-green hide. Use amber around weak ledges so a player can distinguish them from permanent basalt. Show distant herds as lower-detail moving silhouettes.

## Driving and hazards

- **Crossing herd.** Author individual foot plants on a shared walking path. Dust shakes off the ferns and puddles ripple at least 1.4 seconds before impact. The lifted foot casts a moving shadow even on low settings. A descending crush is lethal. A planted foot is solid. Walkers cannot be toppled or damaged by the car.
- **Changing trail.** A heavy step pushes up a bank of clay at its leading edge. Once the foot lifts, that ridge makes a jump ramp for eight seconds. Let the clay gradually slump after the last axle leaves it. A missed cycle must leave a second chance or a bypass. Keep the visible mud and driving surface aligned.
- **Pools and tracks.** Shallow ochre prints drag the tires and fling mud at the fenders. Deep blue sinkholes have steep broken rims and use Liquid. Shallow splashes must never drown or burn the driver.
- **Club tail.** An armored herbivore draws its tail back for one second before sweeping one side of the trail. A live strike deals 40% total damage, knocks off two random parts and tumbles the car sideways about one car height. Only the club and moving tail deal damage. Give the other side a full car width of clearance plus steering room.
- **Crossing flock.** A whistle and a burst of moving foliage precede a line of small feathered runners. They dodge the vehicle and burst through breakable cycads, knocking seed pods across the road. Pods roll, can be pushed, and deal 5% damage on a hard hit. Keep the runners out of the wheels.
- **Stone falls.** A cracked basalt column leans, sheds chips and falls across one lane after 1.5 seconds. Getting pinned is lethal. The fallen column becomes a solid obstacle with a rounded ramp on one end. Split logs and fern trunks are destructible. Living trees, cliff faces and fossil ribs are solid.

## Course order

These are clean driving times with portals off. Exclude forced cinematics from medal timing. Each row describes the route, its mandatory jump and two optional detours. Gift percentages measure progress along the main route.

| Course | Ideal | Main route | Gold gift | Gold star |
| --- | --- | --- | --- | --- |
| 1. **Puddle Jumper** | 2:00 | Weave among the first prints, climb a horseshoe ridge and jump a split log to see the herd. | 25% · On the narrow lip between two deep prints. | Break through a fern screen and jump onto the petrified stump. |
| 2. **Right of Way** | 2:30 | Cross the herd twice on a slant. Turn beneath its raised necks and use the first fresh clay ramp to clear a creek. | 35% · On the inside of the second footfall beside the creek. | Climb a side trail of older prints to a fossil arch. |
| 3. **The Long Tail** | 3:00 | Descend a banked corkscrew through the cycads. Clear a fallen trunk, then pass two alternating tail sweeps. | 50% · Under the second club on a narrow outside shelf. | Jump the hollow trunk exit onto the amber outcrop. |
| 4. **Floodplain Shuffle** | 3:30 | Cross three braided channels. Jump to a long gravel island, dodge the flock and jump back to the far bank. | 40% · On the island’s submerged-looking stone tip between two sinkholes. | Take the uphill root ramp to a nest above the floodline. |
| 5. **Walking Thunder** | 4:00 | Climb alongside the herd. Chain two fresh clay ramps over successive ravines, with a permanent rest terrace between them. | 30% · On a raised ridge between successive foot plants. | Take the first ridge at an angle to reach a fossil ledge. |
| 6. **The Falling Forest** | 4:30 | Dive beneath an overhang, turn onto the forest floor and jump a shattered column. Retrace the valley high on the opposite wall. | 45% · At the pivot of two falling columns. | Break a logjam to expose the climb to the hollow redwood crown. |
| 7. **Crown of the Mesa** | 5:00 | Wind behind a waterfall, jump across its roar to a shelf and loop up a second terrace. Leap through a broken stone rib onto the summit. | 60% · At the base of an active rockfall above a deep pool. | Launch from the outer rib onto the high plateau behind the falls. |
| 8. **The Great Crossing** | 3:00 | Run inside the herd during a cloudburst. Switch between two moving gaps, then jump a breached riverbank to the nursery ridge. | 35% · In the briefly empty track between two adults. | Jump to the narrow root arch beside the sheltered calf. |

## Nightmare finale · The Great Crossing

The flood has cut off a calf. The player must get across the valley with the herd to open a dry crossing. Keep normal steering, throttle and brakes. Raise the chase camera enough to see the next two pairs of feet. A drumbeat in the ground, a shifting shoulder and a leaf shower all warn of the same step. Never rely on audio alone.

In the first minute follow the lead animal. Its feet leave firm strips through the mud. In the second minute, the herd splits around a rock island. One line has club tails and a short jump. The other crosses two thin levees above deep water. Each branch leads to a permanent refuge before the last ford. At least one car-width corridor with steering margin must remain open through every step sequence.

In the last minute the flood overtakes the lower trail. The lead animal braces against a dead tree, forming a ramp to the far bank. Jump the breach and smash through the brittle roots holding a second trunk. Play a short wide shot of the trunk falling across the side channel. The calf trots over it to join the herd. Return control for the final bend beneath two arched necks. The optional star never gates the rescue. After a wreck, reset the water and gait to the saved checkpoint phase and give the driver three safe seconds to move.

**Unlockable car — Ridgeback**

A wide off-road coupe with articulated bronze tail fins, an armored hood and amber headlights. Its suspension compresses visibly on hard landings. A pair of translucent three-toed prints blooms in the dust behind it and fades into the tire tracks. Keep every body panel paintable and the fins clear of the camera.

## Editor and Randomize

Expose `herd-crossing`, `footprint-ramp`, `club-tail`, `runner-flock` and `falling-basalt`. Link footprints to an animal by name and foot index. Let the author drag plant positions, mirror the gait, change stride time and scrub a preview. Show each swept volume separately. Test a stalled car beneath a lifting foot, a sideways landing during a bank collapse and a checkpoint restart during the flood. Keep distant herd animation independent of gameplay collision counts.

Use named prefabs, invisible triggers and a registered script under `src/level-scripts/` for the camera and scripted sequences. Reuse Advanced controls for visibility, hitboxes, hurtboxes and wireframe inspection. Preserve links through save, reload, duplicate and undo. Show motion limits in the editor. Drive visual animation, damage and physical contact from the same simulation clock.

Register `thunderfoot` in `THEMES`, `THEME_KEYS` and `RandomLevelParams` in `src/level-random.ts`. Add the dropdown choice and validation entry in `src/level-editor.ts`. Allow Random to roll it.

Use the `thunderfoot-valley` mesa backdrop with red-clay ground. Single falling columns can block a lane if their entire landing zone fits the weave allowance. Place tail sweeps facing out on the flanks. Use solid fossil arches and tree ferns, plus breakable cycads, split logs and seed pods. Reserve herd paths and deforming terrain for hand-authored levels.

Measure clearances at maximum scale and extension, including loose debris. Orient directional prefabs along the local road. Keep flanking hazards clear of the racing line and every blocker avoidable by the 15-unit weave in `tests/level-random-drive.ts`. Extend theme, clearance and completion checks in `tests/level-random.test.ts` and run them for every theme.

## Build and acceptance checks

- Hand-author all eight layouts. Do not use an existing layout generator. Compare overhead traces to catch copies or mirrors. Give the player a meaningful turn at least every 20 seconds. Half the lethal placements should interrupt the obvious line. A forward-only run must fail.
- Avoid turns sharper than 90° immediately after gates. Give each jump a straight approach, a smooth lip, a generous landing and room to brake. Prove the required jumps cannot be bypassed. Test a stock car, a long car and the unlockable car without upgrades.
- Place checkpoints on stable ground facing the next move. Respawn at every gate at several hazard phases. Test braking, reversing and falling off either edge. Where a leg permits a shortcut, place an optional `magic-portal` off-line about five seconds after the gate, targeting a named exit at the next checkpoint. Test both portal settings. Preserve essential events and never drop a car onto a live hazard.
- Give each course one off-route gold star with ID `gold-star-1` and one risky gold gift before 80% progress. Keep the existing extra-life effect and all other gifts non-gold. No pickup circles or arrows. Write both clues in `secret_hints.txt`.
- Drive both detours from spawn. Extend `tests/pickup-approaches.test.ts` to account for the new hazards. Reject three safe straight approaches more than 15° apart. Only the star gets the one-car-height exemption. Check that timing a real opening still allows a safe return to the race.
- Model detailed high-poly hero assets. Vary scale where safe, including 1.25× and 1.5×. Check all sides in isolation for rotated models, loose parts, misleading contacts and flicker. Autoclip road joints, check ramp sides and undersides, and run the overlap and embedded-prefab scans. Enable camera collision on obstructing solids. Test first encounters on low settings for stalls.
- Register the collection and its levels in `src/level-collections.ts` and `levels/official/order.json`. Generate the final collection card in the style of the existing gallery using Gemini with the locally configured key at `C:\Code\gemini_key.txt`. Use the illustration above for art direction. Capture each course preview and the paintable reward car thumbnail, then verify them in the menus.
- Budget up to 24 hours. If the first pass takes under three hours, spend additional time on refinement. Drive every course on one life with normal inputs. Inspect captures at 0, 10, 20 and 30 seconds, each major hazard and the finale. Grade visuals and gameplay separately, list weaknesses, fix them and repeat until each course earns at least 8/10 in both.
- Run the production build, relevant regression suites and editor playtest. Commit and push each independently verified change to `main`. Record the actual timing, level count and QA results in `new_level_dev_notes.csv`.

## No intangible objects

Every visible world object must interact with the vehicle, including scenery, airborne creatures, moving machinery and individual moving parts. Give each object a solid, destructible, damaging or lethal collision response appropriate to its size and function. Match collision geometry to the visible model at every scale, rotation and animation phase. A harmless phase still requires physical contact. Test the vehicle against each new prefab, including side and underside approaches, and fail validation if any visible world object has no interaction. Keep invisible script triggers invisible.

Place every regular and gold gift high enough for the entire spinning box and bottom ribbon to clear the ground. Check sloped roads, banked turns, seams and moving decks. Drive the opening to verify the first gift can be collected after the pickup delay. Check prefab spacing throughout each animation. Allow small joins and deliberate interactions, and move objects apart wherever their models visibly intersect by accident.

## Require steering on every leg

From the start to the first checkpoint, between every pair of consecutive checkpoints, and from the last checkpoint to the finish, require a turn or deliberate lane change. Apply this to every race, Dream and Nightmare. Give the driver a visible route around a center obstacle and enough distance to react after a respawn. On straight stretches, make the center unsafe across the hazard's motion cycle. Keep alternate lanes clear of neighboring hitboxes. An optional reward off to one side does not count as a required turn.

Include `requireSteering(track)` from `tests/journey-forward.ts` in the collection's driving tests. For each leg, start a fresh simulation at the actual spawn or checkpoint from rest, then repeat from the road center at cruising speed, facing along the road. On straight legs repeat the rolling test at a lower speed and a different point in the hazard cycle. Apply only full forward input. Fail the level if either run reaches the next checkpoint or the finish, including by bouncing or entering a shortcut. Investigate inconclusive runs and count only a verified wreck, fall or sustained blockage as a successful defense against straight driving. Adapt the road-center lookup to the new road geometry if necessary.

Also drive the entire course with normal controls and steering, both with and without optional portals. Verify checkpoint recovery, both gold pickups and the intended completion time. Fix easy or impassable legs in the layout and rerun both checks before publishing.
