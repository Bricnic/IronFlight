# Silver Screen Studios

The road runs straight through a film set. As the driver turns the corner, the glamorous street reveals its timber braces. Let players put their own car through a succession of practical movie stunts.

## Implementation brief

Build **Silver Screen Studios** (`silver-screen-studios`) as an official collection of seven races followed by a Dream. Use the game's standard gold medal and star unlocks. Give the eighth course a dedicated banner, preview and paintable reward vehicle.

**Prove the central interaction first.** Stage one hinged wall and aim the camera at its back. Pause the motion at several angles to compare the collider to the panel. Back away from the falling wall. The hinges must stay grounded and the return stroke must leave the driver room to escape.

## Look and materials

Use dark aggregate tarmac set into a honey-colored soundstage floor. Line it with stepped art deco facades, bulb borders, camera cranes and spotlights. Expose the carpentry on the reverse of each set. Shift from a warm afternoon to a night shoot. Give the paintable Matinee coupe a wraparound grille, twin film reels and bright chrome outriggers.

Create seamless `studio_asphalt` and `stage_boards` surfaces. Vary the scale of props, the elevation of each vista and the shape of the bends. Keep a clear color break at the drivable edge. Generate the collection postcard with the existing gallery as a style reference. Use this art direction for the card.

> An orange offroad stunt truck in mid-jump bursting through a striped breakaway panel on a spectacular sprawling golden-age film studio backlot. Forced perspective stylized pastel art deco facades with wood braces, giant black and ivory striped clapperboard coming down, vintage twin reel movie camera on a low dolly, huge film reels, honey wood stages, warm klieg lamps and road of charcoal asphalt winding up to the jump. Dynamic film still in warm California sunshine.

## Driving and hazards

- **`stunt-flat`** A hinged painted facade tips toward the approaching truck, stays low, then rises. Give it a striped back and a solid pivot. A falling panel is lethal.
- **`slate-trap`** A huge black clapper with diagonal ivory stripes. Raise and drop the upper jaw. Keep supports solid and make the downward strike lethal.
- **`camera-dolly`** A vintage camera with paired reels on a low carriage. It crosses a short stretch of the road and knocks the truck aside. Model the moving body and wheels.
- **`marquee-set`** A solid painted cinema front with an illuminated stepped crown, pilasters and wooden rear braces.
- **`klieg-light`** A large studio lamp with shutters, a warm lens and a stand. Keep the pole rooted in the deck.
- **`prop-crate`** A breakable stunt department box with battens and painted corner guards.
- **`film-can`** A destructible pile of metal canisters with dark lid seams. Put them by the loading docks.

Stage a readable first encounter, then combine the moving hazards with lane changes and gaps. Give every moving part the same pose for rendering and physics. Use fixed simulation time for phase and recovery. Test harmless and dangerous phases separately.

## Course order

Target times are ideal runs on the full route, excluding cinematics. Place the gift on a narrow, hazardous route before 80% progress. The star calls for a second, off-center line at the jump. Keep both detours possible in a single one-life drive.

| Race | Target | Driving line | Gold gift | Gold star |
| --- | ---: | --- | --- | --- |
| 1. **First Take** | 1:00 | Leave the prop shed past dolly cameras and jump onto the first set. | under the slate | over the soundstage gap |
| 2. **False Fronts** | 1:15 | Follow the curve of a painted street, then turn behind the facades as they fall. | at the hinge of a tipping flat | off the far end of the painted street |
| 3. **Dolly Zoom** | 1:30 | Swing around the camera lane, then leap twice over tracks cut into the stage. | near the clapper by the dolly lane | across the second track |
| 4. **Cut to Black** | 1:45 | Enter a night shoot and use the spotlights to find the inside of the turns. | on an unprotected side stage | between the klieg lights |
| 5. **Stunt Double** | 2:00 | Pair an outward run of falling walls with a fast return between clappers. | where two sets meet | on the second launch |
| 6. **Backlot Chase** | 2:15 | Drive the service lanes behind the buildings, dodging moving cameras and piles of props. | beside a snapping slate | over the gap behind the marquee |
| 7. **One Long Take** | 2:30 | Link alternating wide curves, a falling street and two leaps between soundstages. | on a narrow prop dock | across the final street gap |
| 8. **Silver Screen Studios Dream** | 1:30 | Take the starring role on a moonlit boulevard with a wall of collapsible scenery. | by the stunt flats | above the premiere jump |

## Dream finale

Finish the night shoot with a continuous stunt through the collapsing street. Stage a last jump between ranks of lights. At the finish, frame the truck through a giant movie slate and close the clapper on the take before showing the result. Keep the normal retry path and score independent of the closing shot.

Award **Matinee** for the usual finale gold and star. Verify locked and unlocked states, paint coverage, the garage thumbnail and the fit of the car through the first course.

## Editor and Randomize

Expose every listed prefab in the appropriate palette. Provide pose previews, orientation, scale and timing controls where applicable. Use named objects for scripted sequences. Keep timing, contact and visual state coherent after a respawn, a portal or a restart. Test copy, undo, saving, reopening and driving the result.

Make `cinema` available in Randomize and in the random theme pool. Use the `silver-screen-studios` backdrop and `studio_asphalt` road. Include `slate-trap` and `camera-dolly` in the hazard pool. Align blockers to the road and keep side hazards out of the through lane. Test the standard weave with collision enabled.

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
