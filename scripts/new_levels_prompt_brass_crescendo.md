# Brass Crescendo

The first chord comes from the front wheels. A brass plate rings, a second one replies higher up the road and the first pair of cymbals pulls apart. Build a concert in which the driver can hear their own line through the orchestra.

## Implementation brief

Build **Brass Crescendo** (`brass-crescendo`) as an official collection of seven races followed by a Dream. Use the game's standard gold medal and star unlocks. Give the eighth course a dedicated banner, preview and paintable reward vehicle.

**Prove the central interaction first.** Place one pair of cymbals and one low note plate on a test straight. A driver with the sound off must see where to cross. Turn audio back on and verify that one pass sounds one note, even if all four wheels cross separately. Reverse and cross again.

## Look and materials

Build a honey maple parquet road and ribbed red velvet shoulders with narrow gold trim. Frame it with ranks of unequal organ pipes, flared gramophone bells, tiered balconies and enormous metronomes. Set the finale at night. Let the repeated brass rings and dark teal enamel carry through to Downbeat, a paintable bandleader’s roadster with twin flared exhaust trumpets and a drum grille.

Create seamless `concert_parquet` and `concert_velvet` surfaces. Vary the scale of props, the elevation of each vista and the shape of the bends. Keep a clear color break at the drivable edge. Generate the collection postcard with the existing gallery as a style reference. Use this art direction for the card.

> A small orange stunt pickup with enormous chunky wheels racing away from the viewer over an undulating polished golden maple concert stage in a lavish theatre, giant golden curved gramophones with flared bells, organ pipes, towering swinging crimson and brass metronomes, and two vast gold cymbals about to clash across the road. Rich red velvet, teal patinated metal, cream, amber footlights, acoustic honey-colored wood. Winding ramp jumps the pit. Make the road clearly driveable.

## Driving and hazards

- **`concert-key`** A low ivory tread in a brass surround plays a pitched note and dips as the truck crosses. Use a short attack and a smooth decay. Keep the trigger independent of frame rate and let different lanes sound different pitches.
- **`clash-cymbals`** Two convex discs close horizontally in a short accented stroke, then ease apart. Their gleaming rims telegraph the gap. A closing crush wrecks the truck. Open discs have solid backs.
- **`baton-sweep`** A striped weighted arm swings on a fixed pivot. Use the weight and shaft as moving colliders. Hitting the sweeping head is lethal. Give the driver room outside the arc.
- **`organ-pipes`** Build a stepped array of pipes with dark openings, collars and a brass plinth. Solid and tall enough to read across a turn.
- **`concert-horn`** A large hollow flared gramophone bell above a carved wooden cabinet. Use it to frame jumps and announce a new phrase.
- **`snare-drum`** A breakable drum with a bright skin, tension rods and a lacquered shell.
- **`score-stand`** A small breakable stand with a tilted score and printed staff lines. Keep stands away from landings.

Stage a readable first encounter, then combine the moving hazards with lane changes and gaps. Give every moving part the same pose for rendering and physics. Use fixed simulation time for phase and recovery. Test harmless and dangerous phases separately.

## Course order

Target times are ideal runs on the full route, excluding cinematics. Place the gift on a narrow, hazardous route before 80% progress. The star calls for a second, off-center line at the jump. Keep both detours possible in a single one-life drive.

| Race | Target | Driving line | Gold gift | Gold star |
| --- | ---: | --- | --- | --- |
| 1. **Sound Check** | 1:00 | Two broad changes of direction lead to the first pit jump. Play the three keys at the opening. | beside the first cymbals | above the far edge of the pit |
| 2. **Velvet Rope** | 1:15 | Cross a long sweep of crimson balconies, fold back around the pipe bank and clear the torn carpet. | below a swinging baton | over the broken carpet |
| 3. **Split Measure** | 1:30 | Drive a question and answer in opposite turns, then make two leaps across the orchestra pit. | at the edge of the percussion section | over the second gap |
| 4. **Horn Section** | 1:45 | Climb between opposing bells and swing back through a long brass arcade. | on a thin outside ledge | past the organ pipes |
| 5. **Counterpoint** | 2:00 | Reverse the direction of each successive turn and change sides between alternating beats. | on the cymbal side of a fork | off the opposite side of the launch |
| 6. **The Conductor** | 2:15 | Take the long way around a row of metronomes. Pass the baton on alternating sides. | behind the conductor’s sweep | partway through a jump between balconies |
| 7. **Standing Ovation** | 2:30 | Race from the stalls into the upper gallery, with two long stage jumps and a sweeping return. | next to the last pair of cymbals before the midpoint | above the final pit jump |
| 8. **Brass Crescendo Dream** | 1:30 | Drive an encore lit by brass footlights. The instrument families trade phrases in quick succession. | on a narrow stage wing | above the encore jump |

## Dream finale

The driver plays the closing phrase on a line of tuned keys. After the last jump, bring the cymbals together behind the truck and let a fanfare answer the player. A short camera move shows the last notes rippling through the instruments before the result. The loudest parts of the performance still need visible warnings.

Award **Downbeat** for the usual finale gold and star. Verify locked and unlocked states, paint coverage, the garage thumbnail and the fit of the car through the first course.

## Editor and Randomize

Expose every listed prefab in the appropriate palette. Provide pose previews, orientation, scale and timing controls where applicable. Use named objects for scripted sequences. Keep timing, contact and visual state coherent after a respawn, a portal or a restart. Test copy, undo, saving, reopening and driving the result.

Make `orchestra` available in Randomize and in the random theme pool. Use the `brass-crescendo` backdrop and `concert_parquet` road. Include `clash-cymbals` and `baton-sweep` in the hazard pool. Align blockers to the road and keep side hazards out of the through lane. Test the standard weave with collision enabled.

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
