# Paperbound Seas

The lighthouse is three pages away. Run a wheel over a red pull tab and watch the flat coastline stand up, carrying a new stretch of road with it.

![An orange muscle car leaps across a folding nautical atlas beside a breaching paper whale and a lighthouse.](concept-art/paperbound-seas.png)

## Implementation brief

Draw up a plan to implement **Paperbound Seas** (`paperbound-seas`) as an official collection. Then carry it through implementation, playtesting and polish autonomously. Build seven races and one three-minute **Dream**. Use the existing gold-medals-and-stars unlock rule for the eighth slot. Give the finale its own banner, thumbnail and unlockable car.

Start on a bookbinder’s desk in a shaft of late-afternoon sun. Pass the brass latch of a closed sea atlas and climb onto its cover. The cover swings open as the car clears the hinge. The first red tab lies across the whole lane. Pressing it opens a harmless little fishing village at the roadside. The second tab is optional and raises a shortcut the driver can see before choosing it.

End the first race by jumping the binding. On landing, track the car for two seconds as the next page rises behind it and hundreds of folded roofs snap into place. Return to the chase camera before the finish. The same red-and-cream lighthouse should grow from a thumbnail on the horizon to a tower the player can drive inside by race seven.

**First playable test**

Build the first signature moment before laying out the full atlas. Put a pull tab on a curve, unfold a bridge over ink, then let the driver turn around and cross it again. Test the slowest starter car and the fastest upgraded car. A player who commits as the latch clicks should never hit an invisible step or lose a wheel through the hinge.

## Look and materials

Build the world in visible layers. Mountains have torn, staggered edges. Houses stand on triangular braces. Leave a few pencil construction lines on their backs. Beyond the page boundary, a real inkwell and a brass compass establish scale. Light the folds from the side so their shadows reveal the next turn.

Generate six seamless materials — ivory cotton paper with visible fibres, gilt page edges, vermilion book cloth, blue contour-map stock, dark swirling fountain ink and scuffed brass. Run a fine red stitch along road edges. Use solid vermilion on working tabs and exposed brass pins on hinges. Keep printed map detail faint under the tires. Let the last two races pass from sunset into lamplight.

## Driving and hazards

- **Pull tab.** A tire depresses a cloth tab and pulls a visible string to a named fold. Let the player hear the string tighten. Provide a second tab on the return side wherever the same bridge can be approached twice.
- **Accordion bridge.** A row of scored panels extend in 1.2 seconds. The brass latch clicks home when all three can carry weight. Put the tab at least two seconds upstream at racing speed. Once latched, keep it open until the player leaves. An unlatched deck should look like the pleated bridge in the illustration. A miss leads to a slower continuous road on early courses.
- **Valley fold.** A fork shares one strip of paper. Depressing the left or right tab lifts that side into a banked high road while the other remains a low bypass. Lock the choice as the front axle crosses the seam. Never lift the slab under the rear wheels.
- **Book press.** A brass platen shakes, sheds paper dust and descends after a one-second warning. A descending crush is lethal. The resting platen blocks the lane without damage. Leave a refuge before each press.
- **Compass cutter.** A compass point scores a pale arc for 1.2 seconds before its steel blade follows. The blade is lethal only along the moving cutting edge. The scored strip falls into ink and resets after four seconds once clear. Keep the hinge side safe.
- **Ink and scenery.** Use Liquid solids for every open inkwell and ink channel. Breakable blotter stacks slow the car and spray scraps. A sliding type block knocks off one random panel and costs 20% integrity on impact. The heavy press, lighthouse and compass base stay solid. Give the folded whale a jointed spine, fan tail and a spout of white paper curls.

## Course order

These are clean driving times with portals off. Exclude forced cinematics from medal timing. Each row describes the route, its mandatory jump and two optional detours. Gift percentages measure progress along the main route.

| Course | Ideal | Main route | Gold gift | Gold star |
| --- | --- | --- | --- | --- |
| 1. **First Edition** | 2:00 | Climb the cover clasp, snake through the pop-up town and jump the spine onto the first chart. | 30% · On a one-car-wide ribbon over the inkwell. | Behind the breakable sail loft, up a folded roof. |
| 2. **Sounding Line** | 2:30 | Trace a coastal S around two soundings. Choose an accordion crossing, then jump a missing pier. | 40% · At the short end of the pier under a press. | Launch from a curled corner to the raised survey boat. |
| 3. **The Red Thread** | 3:00 | Follow a loose thread around the spool, cross under your earlier route and jump between overlapping pages. | 35% · Inside the compass sweep by the spool. | Take the upper fold to the brass thimble balcony. |
| 4. **Whale in the Margin** | 3:30 | Descend a scalloped cliff. The whale breaches beside two separate jumps, first to a reef island and then back to shore. | 50% · On a perforated spur above the ink between jumps. | Peel left from the second landing to jump onto the whale-shaped bookmark. |
| 5. **Cut Along the Coast** | 4:00 | Thread three compass arcs in a widening spiral, then jump through a punched hole to the lower chart. | 25% · Beside the outermost cutter, inside its scored arc. | Follow the back of a folded cliff to a lamp above the punch. |
| 6. **Binding Straits** | 4:30 | Braid between the two banks of the spine. Jump a snapped stitch, dive beneath a drawbridge and climb its reverse ramp. | 45% · Between offset press plates in the book gutter. | Use the high bank to clear a wall of brass type. |
| 7. **Lantern Room** | 5:00 | Loop up the lighthouse exterior, jump into the lens housing and jump out again onto a descending paper causeway. | 55% · Across the narrow service flap over the inkwell. | Break through the keeper’s shutters onto a high catwalk. |
| 8. **The Last Page** | 3:00 | Follow the loose bookmark across the closing atlas. Jump from the final unfurling sheet onto the desk. | 35% · On a tab beyond two alternating presses. | Take the high fold through the open lens to the gilt title page. |

## Dream finale · The Last Page

Drive the atlas in reverse order as the book closes, starting at the lamp. Build a new route along the hidden backs of the scenery. The first minute teaches the player to spot a rising page by the shadow of its edge. In the second minute, let each fork choose which hidden road unfolds. A missed tab leaves a narrower, slower route. Both choices reconnect before the next checkpoint.

For the last minute the blue whale dives beneath the paper. Follow the moving ridge it makes to a final runway. The whale rises, catches the collapsing sheet on its back and holds it level for the leap. Keep the player in control of the jump. On a successful landing, the giant book shuts behind the car and the whale becomes a tiny gold foil stamp on the cover. Pan down to the same stamp on the new car’s hood. A miss restarts on the last fixed island with the whale ready to repeat.

**Unlockable car — The Bookworm**

A low coachbuilt speedster with layered fenders, brass binding clips, a folded fan spoiler and a tiny whale hood ornament. Hard cornering sheds a handful of paper curls. Its blue ink tire tracks dry to charcoal. Keep the line ahead clean and let the paint shop recolor the paper, trim and foil.

## Editor and Randomize

Expose `pull-tab`, `accordion-bridge`, `valley-fold`, `book-press` and `compass-cutter`. Let a tab select its target by prefab name. Give folds a hinge edge, opening angle, travel time and latched state. Preview both endpoints and every panel collider. Store the state of completed folds at checkpoints. Test a diagonal entry, backing off halfway, a portal skipping a tab and reloading the same checkpoint twice.

Use named prefabs, invisible triggers and a registered script under `src/level-scripts/` for the camera and scripted sequences. Reuse Advanced controls for visibility, hitboxes, hurtboxes and wireframe inspection. Preserve links through save, reload, duplicate and undo. Show motion limits in the editor. Drive visual animation, damage and physical contact from the same simulation clock.

Register `paper` in `THEMES`, `THEME_KEYS` and `RandomLevelParams` in `src/level-random.ts`. Add the dropdown choice and validation entry in `src/level-editor.ts`. Allow Random to roll it.

Use the `paperbound-seas` atlas backdrop and ivory paper road. Start with compact book presses as blockers. Offer compass cutters on the flanks, with their full swept arcs facing away. Decorate with solid brass spools and breakable folded houses and blotters. Reserve linked folds, whale rides and ink crossings for authored routes.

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
