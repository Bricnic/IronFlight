# Midnight Switchyard

The teal express is turning into a tunnel. The scarlet sleeper is pulling alongside. You have four seconds to jump from one roof to the other before the tracks split over the gorge.

![An orange muscle car jumps between two express trains high above a moonlit gorge, with a brass clock and a glowing glass terminus ahead.](concept-art/midnight-switchyard.png)

## Implementation brief

Draw up a plan to implement **Midnight Switchyard** (`midnight-switchyard`) as an official collection. Then carry it through implementation, playtesting and polish autonomously. Build seven races and one three-minute **Nightmare**. Use the existing gold-medals-and-stars unlock rule for the eighth slot. Give the finale its own banner, thumbnail and unlockable car.

Open inside a vaulted mountain station just before midnight. Cut across the luggage hall, climb a baggage conveyor and jump onto a departing train. As the car lands, match the camera to the train for two seconds. Through the glass wall, a second locomotive is climbing a parallel viaduct. Finish at the next station with a shower of brake sparks and the pocket watch of the stationmaster swinging into view.

Make the train itself the road. Spend the first race teaching how to drive along one broad roof. Teach changing trains in the second race. By the seventh, let the driver look across a valley, see three routes at different heights and pick which train to catch. Keep station concourses, hillside access roads and roofs in rotation so the collection has room for hairpins, climbs and long jumps.

**First playable test**

Prototype a transfer on a gentle curve before building the full railway. Demonstrate driving the length of a moving coach, braking to rest, jumping to the adjacent train and missing it by choice to take the siding. Record a slow-motion side view to check for wheel drift, doubled launch velocity and damage on a clean landing.

## Look and materials

Use a near-black mountain silhouette against a silver moon. Teal baggage coaches have ribbed roofs and one brass edge stripe. Scarlet sleepers have smooth panels and two stripes. Amber station windows and glass arches frame the landings. Snow stays on the distant peaks. Glowing clock faces repeat at each stop, with their hands approaching midnight.

Generate six new textures — riveted teal steel, scarlet enamel with cream pinstripes, rain-dark slate ballast, brass tread plate, sooty cut stone and ribbed station glass. Model real couplings, wheels, side rods and suspension. Keep steam backlit and low enough to see the landing edge. Use a few local lights, emissive carriage windows and pooled sparks so the first engine pass stays smooth.

## Driving and hazards

- **Moving consist.** Build a locomotive with linked coaches following an editable rail spline. Use articulated transforms for the individual decks. Carry the car with the surface under its wheels. Braking to a stop on the roof should leave it moving with the train. At takeoff, inherit world velocity once. At touchdown, calculate impact relative to the receiving roof. No magnetic pull or automatic steering.
- **Transfer ramp.** A folding brass wedge opens toward the neighboring train. Two lamps on its lip come together when the landing is in range and a bell rings once. Match train speeds on the approach and hold a safe window of at least four seconds. Aim the wedge diagonally forward. Give the far roof a flat landing at least three car lengths long.
- **Missed connection.** Staying aboard leads to a siding with a real return ramp and another chance to board. A fall into the gorge is a wreck. Never strand the driver on a departing train or silently count a skipped gate. Route the two tracks together before the next compulsory checkpoint.
- **Signal arm.** The semaphore ticks twice, then sweeps low across part of the roof. A strike during the swing destroys two random parts within a 40% damage budget and throws the car sideways. A resting arm is solid and harmless. Fit its pivot outside the driving lane.
- **Loading crane.** A hanging mail cage swings in from a platform. Chains tighten and the shadow crosses the roof one second before the pass. A moving hit is lethal. At rest, the cage remains solid. An adjacent steam valve hisses for a second, then launches the car two car heights and deals 20% damage. Never fire the valve during the only viable jump window.
- **Station clutter.** Wooden luggage carts break into rolling suitcases. A rooftop vent cover shears off for 5% damage. An iron buffer, water tower or bridge truss stops the vehicle. All machinery survives a ram. Limit rolling debris to nearby active platforms.

## Course order

These are clean driving times with portals off. Exclude forced cinematics from medal timing. Each row describes the route, its mandatory jump and two optional detours. Gift percentages measure progress along the main route.

| Course | Ideal | Main route | Gold gift | Gold star |
| --- | --- | --- | --- | --- |
| 1. **Last Departure** | 2:00 | Slalom through the baggage hall, bank around the roundhouse and jump onto the last coach before the express pulls out. | 30% · In the loading bay during a crane swing. | Break through the stacked trunks and jump onto the station canopy. |
| 2. **Across the Aisle** | 2:30 | Ride the teal line around a lake. Jump right to the scarlet sleeper and leave by a sloping service platform. | 35% · On the crane platform behind the water tower. | Climb the signal cabin roof from the outer siding. |
| 3. **Smoke on the Pass** | 3:00 | Climb three hillside switchbacks, dive through a snow shed and launch from its broken gallery onto the mail train. | 40% · On a narrow retaining wall under the mail crane. | Take the upper gallery jump to the abandoned lookout. |
| 4. **Double Booking** | 3:30 | Follow a pair of winding viaducts. Transfer left to a short freight train, drive its full length and jump right to a sleeper. | 45% · On a narrow outer siding beneath a swinging cage. | Jump off the final coach to the high glass arcade. |
| 5. **Turntable Waltz** | 4:00 | Drive an offset figure eight through two roundhouses. Use a rotating bridge to line up a jump through the opposite doorway. | 25% · At the exposed end of the bridge above the pit. | Take the raised coal chute to the workshop skylight. |
| 6. **Night Mail** | 4:30 | Descend a succession of curved sorting chutes. Jump a broken conveyor and choose a short crane gauntlet or a longer moving freight route. | 55% · Between two alternating cage sweeps in the sorting hall. | Bash through the canvas mailbags and jump the high dispatch hatch. |
| 7. **Three Trains to Twelve** | 5:00 | Spiral down from the observatory, jump to a climbing express and change trains over the waterfall. Cross back over your own line at the summit. | 30% · Across a single maintenance plank over the waterfall. | Take the high train’s exit ramp to the observatory dome. |
| 8. **The Runaway** | 3:00 | Overtake a runaway locomotive on parallel lines. Make two transfers and jump through the clock arch to the emergency siding. | 35% · On the loading dock below a crane at the first transfer. | Jump the outward-facing ramp onto the clock’s service balcony. |

## Nightmare finale · The Runaway

The brass locomotive has lost its brakes. Give the player a continuous view of it gaining on the glass terminus. At the start, pan along the severed brake hose to the clock, then return to normal driving. Start the station clock at 11:56:40 and give the player until midnight to divert the engine. Target three minutes on the ideal line. Freeze the countdown during forced scenes and respawn transitions.

First, use the faster teal express to catch the rear of the runaway. Transfer across, then drive forward through the baggage train. Hit a broad floor lever to uncouple the passenger coaches. The empty engine speeds away. The scarlet sleeper overtakes on the outside of a curve. Leap onto it, pass the engine and jump through the clock arch to a trackside switch. A slower driver can take one recovery siding within the rescue window.

Drive through the brass switch paddle to divert the engine. For four seconds, follow it plunging into a snow-filled arresting bed. A plume of powder settles and its headlamp blinks twice. Return control for the turn into the finish concourse. If time runs out, show the safety buffers deploying and restart from the last station with its saved time and train positions. Never replay a completed uncoupling. The star detour must fit the clock and rejoin before the switch.

**Unlockable car — Night Porter**

Build a chopped streamliner with a black enamel hood, brass pilot, illuminated side vents and a single locomotive headlamp between the normal road lights. Hard braking leaves two short trails of amber sparks and steel-grey tire marks. Tie the decorative side rods to wheel speed. Let the player paint the enamel, trim, vent glow and wheel faces.

## Editor and Randomize

Expose `rail-path`, `express-train`, `transfer-ramp`, `semaphore`, `mail-crane` and `turntable`. Bind each consist to a named path. Give the ramp a target train and coach index. Let the author scrub both paths together and show the swept landing area. Attach roof props and ordinary gifts in coach-local coordinates. Keep both gold pickups on fixed structures. Test stationary braking, curved transfers, two wheels on a coupling and missed connections at several approach speeds.

Save train positions, switch states and remaining time at each station. Respawn on a fixed platform with a repeatable boarding window. A shortcut may only connect two fixed stations within the same rescue phase. Preserve the train schedule at the exit and keep the player in control of every mandatory transfer.

Use named prefabs, invisible triggers and a registered script under `src/level-scripts/` for the camera and scripted sequences. Reuse Advanced controls for visibility, hitboxes, hurtboxes and wireframe inspection. Preserve links through save, reload, duplicate and undo. Show motion limits in the editor. Drive visual animation, damage and physical contact from the same simulation clock.

Register `switchyard` in `THEMES`, `THEME_KEYS` and `RandomLevelParams` in `src/level-random.ts`. Add the dropdown choice and validation entry in `src/level-editor.ts`. Allow Random to roll it.

Use the `midnight-switchyard` viaduct backdrop with brass-edged slate access roads. Use compact mail cages as blockers, with complete swing bounds. Face larger loading cranes and semaphore arms away from the road on the flanks. Add solid signal boxes, water towers and breakable luggage carts. Only place moving trains where an author has supplied paths and recovery sidings.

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
