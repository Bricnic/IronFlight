# Glowcap Hollow

The truck is beetle-sized. Dew on a cap is big enough to reflect the whole sky. Wind through the fungus forest, keeping one eye on which plants are feeding. The water between the islands is deep.

## Implementation brief

Build **Glowcap Hollow** (`glowcap-hollow`) as an official collection of seven races followed by a Nightmare. Use the game's standard gold medal and star unlocks. Give the eighth course a dedicated banner, preview and paintable reward vehicle.

**Prove the central interaction first.** Test a jaw and a spring cap over a short pool. Land on the cap near its rim, then in the center. Check that each landing gives one impulse, a visible squash and a recoverable trajectory. Swim the truck off the edge and verify normal drowning.

## Look and materials

Use a road of tiny jade scales lined by mottled moss. Layer coral and violet caps with pale spots, sculpted radial gills, bottle-green stalks and hanging lights. Place the largest mushrooms beside the road to put the player in their shadow. Use the cool colors and the spotted shell on Dewdrop, a paintable, round-backed beetle racer with luminous antenna bulbs.

Create seamless `cap_mosaic` and `moss_tuft` surfaces. Vary the scale of props, the elevation of each vista and the shape of the bends. Keep a clear color break at the drivable edge. Generate the collection postcard with the existing gallery as a style reference. Use this art direction for the card.

> A tiny bright orange offroad stunt truck leaping from a glowing bouncy mushroom in a cavernous enchanted mushroom swamp at midnight. Massive luminous spotted mushroom canopies with coral orange caps, lavender gills, mint glowing lanterns on curling stalks, carnivorous purple venus flytrap jaws snapping shut, jade mosaic road curving across ink blue reflecting water, phosphorescent moss, beautiful mysterious warm/cool light.

## Driving and hazards

- **`spring-cap`** The yellow landing pad bows under a wheel and kicks the truck upward. Re-arm once clear. Offer a bypass wherever a missed bounce could strand the player.
- **`snap-bloom`** Two toothed lobes open like a book, hold, then close. Teal tips turn inward before the bite. Only a closing bite kills. Keep each leaf physically present.
- **`spore-puff`** A ribbed purple bulb breathes in, then pulses out a short cloud. The cloud slows and damages the truck during the puff. The closed bulb remains solid.
- **`lantern-cap`** Giant freestanding toadstool with a curved dome, raised spots, radial gills and a thick supporting stem. Use the space beneath the cap.
- **`dew-lantern`** A tall curved stem bearing a glassy glowing pod, with leaf guards. Place it beside turns and beside the jump landings.
- **`puffball`** A breakable cluster of round, spotted fungi. A collision sheds fragments.
- **`curl-fern`** A breakable crozier with opposite pairs of newly opened leaves. Use it along the margins.

Stage a readable first encounter, then combine the moving hazards with lane changes and gaps. Give every moving part the same pose for rendering and physics. Use fixed simulation time for phase and recovery. Test harmless and dangerous phases separately.

## Course order

Target times are ideal runs on the full route, excluding cinematics. Place the gift on a narrow, hazardous route before 80% progress. The star calls for a second, off-center line at the jump. Keep both detours possible in a single one-life drive.

| Race | Target | Driving line | Gold gift | Gold star |
| --- | ---: | --- | --- | --- |
| 1. **Little Lanterns** | 1:00 | Follow grounded lanterns around the shallows. Try a spring cap before jumping the first pool. | beside a hungry flower | above the pond lip |
| 2. **Dew Point** | 1:15 | Sweep between violet mushroom stems, then cut back across a narrow strip of moss. | on the outside of the water crossing | above the narrow crossing |
| 3. **Feeding Time** | 1:30 | Drive a crooked channel between alternating jaws. Leap twice to escape the feeding beds. | on a spit between jaws | over the second water jump |
| 4. **Spore Drift** | 1:45 | Choose the dry lane as successive puffs obscure the banks. Bend back into a glowing orchard. | beside the swollen spore bulb | over the island gap |
| 5. **Canopy Run** | 2:00 | Climb toward the umbrella caps, then wind beneath a second stand of much taller mushrooms. | by a snap bloom at the canopy edge | by the high launch |
| 6. **The Drowned Garden** | 2:15 | Cross long wet inlets and jump between isolated green causeways. | on a narrow drowned path | across the last channel |
| 7. **Under the Gills** | 2:30 | Use the mushroom stems as a slalom, then take two big leaps out of the forest. | in the jaw garden | high beside the last landing |
| 8. **Glowcap Hollow Nightmare** | 1:30 | Race through the last flowering of the marsh. Escape a closing avenue of enormous mouths. | between closing jaws | over the dark water |

## Nightmare finale

Place a final row of feeding blooms that close in sequence as the truck passes. Give a clear escape across the water. On reaching safety, turn the camera back to show a wave of hungry plants closing over the path. Use the ordinary drowning and checkpoint rules on a miss. Time the final sequence from arrival so an approaching player always sees it.

Award **Dewdrop** for the usual finale gold and star. Verify locked and unlocked states, paint coverage, the garage thumbnail and the fit of the car through the first course.

## Editor and Randomize

Expose every listed prefab in the appropriate palette. Provide pose previews, orientation, scale and timing controls where applicable. Use named objects for scripted sequences. Keep timing, contact and visual state coherent after a respawn, a portal or a restart. Test copy, undo, saving, reopening and driving the result.

Make `glowcap` available in Randomize and in the random theme pool. Use the `glowcap-hollow` backdrop and `cap_mosaic` road. Include `snap-bloom` and `spore-puff` in the hazard pool. Align blockers to the road and keep side hazards out of the through lane. Test the standard weave with collision enabled.

## Build and acceptance checks

- Author eight distinct routes with their own sequence of turns, climbs and descents. Include a meaningful turn at least every 20 seconds and at least one required jump per level. Use two or more on multiple courses. Give jumps smooth lips and generous landings. Autoclip bends and inspect the ramp sides, undersides and shoulders for flicker.
- Put checkpoints on safe ground facing the next move. Leave room to accelerate and react before the next major obstacle. Add optional magic portals approximately five seconds beyond suitable gates, leading to the next checkpoint. Keep the last stunt compulsory.
- Preserve the original star and gift rules. Place one `gold-star-1` and one extra-life gold gift per course. Write both clues in `secret_hints.txt`. Avoid floating arrows and circles. Reject three safe straight approaches over 15° apart. Only a star at least one car height above ground is exempt.
- Register all levels in `levels/official/order.json` and `src/level-collections.ts`. Capture real in-game previews. Review the opening, turns, jumps, rewards, first hazard cycles and finale. Fix visual and gameplay weaknesses and aim for 8/10 or better on both. Profile first use and restart. Reuse geometry where possible.
- Run the production build, editor checks, track validation, contact checks and driving tests. Record the results in `new_level_dev_notes.csv`. Push this collection to main once verified.

## No intangible objects

Every visible world object must interact with the vehicle, including scenery, airborne creatures, moving machinery and individual moving parts. Give each object a solid, destructible, damaging or lethal collision response appropriate to its size and function. Match collision geometry to the visible model at every scale, rotation and animation phase. A harmless phase still requires physical contact. Test the vehicle against each new prefab, including side and underside approaches, and fail validation if any visible world object has no interaction. Keep invisible script triggers invisible.

Place every regular and gold gift high enough for the entire spinning box and bottom ribbon to clear the ground. Check sloped roads, banked turns, seams and moving decks. Drive the opening to verify the first gift can be collected after the pickup delay. Check prefab spacing throughout each animation. Allow small joins and deliberate interactions, and move objects apart wherever their models visibly intersect by accident.

## Require steering on every leg

From the start to the first checkpoint, between every pair of consecutive checkpoints, and from the last checkpoint to the finish, require a turn or deliberate lane change. Apply this to every race, Dream and Nightmare. Give the driver a visible route around a center obstacle and enough distance to react after a respawn. On straight stretches, make the center unsafe across the hazard's motion cycle. Keep alternate lanes clear of neighboring hitboxes. An optional reward off to one side does not count as a required turn.

Include `requireSteering(track)` from `tests/journey-forward.ts` in the collection's driving tests. For each leg, start a fresh simulation at the actual spawn or checkpoint from rest, then repeat from the road center at cruising speed, facing along the road. On straight legs repeat the rolling test at a lower speed and a different point in the hazard cycle. Apply only full forward input. Fail the level if either run reaches the next checkpoint or the finish, including by bouncing or entering a shortcut. Investigate inconclusive runs and count only a verified wreck, fall or sustained blockage as a successful defense against straight driving. Adapt the road-center lookup to the new road geometry if necessary.

Also drive the entire course with normal controls and steering, both with and without optional portals. Verify checkpoint recovery, both gold pickups and the intended completion time. Fix easy or impassable legs in the layout and rerun both checks before publishing.
