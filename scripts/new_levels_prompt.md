# Recipe for a new level collection

Write a standalone brief in `scripts/new_levels_prompt_<collection>.md`. Describe seven named races, a Nightmare, the art direction, the playable mechanic, the reward car and the route and hazard plan for each course. Then implement the brief. Apply the following gates to every collection, including the Nightmare.

## Pacing and density

Use the corresponding Thunderfoot Valley level as the benchmark. Target unassisted ideal drives of 60, 75, 90, 105, 120, 135 and 150 seconds, then a 90-second Nightmare. Time actual runs without portal shortcuts. Compare each course with its dinosaur counterpart in progression order. Meet or exceed its counts of decorations, collidable objects and hazards separately. Count placed, reachable objects with real contact shapes. Avoid duplicate, buried or stacked props and preserve readable sightlines.

## Mandatory decisions

Put multiple lethal prefabs in the middle of each road so a driver holding forward cannot win. At least half the lethal placements must interfere with that route. Put at least 25% of all destructible objects on the drivable road and at least 10% of **all** destructibles in the center driving line. The center counts toward the road total. Round minimums up. Verify these quotas against actual geometry, then run the steering checks below on every leg.

Give every course an optional ramp to a high road, a gift on the elevated route and a safe return to the low road. Tile a narrow bridge exactly two car widths across with the breakaway bridge prefab (the editor calls its pieces `rickety-plank`). Override the pieces' texture with a surface designed for this collection. Exercise both the collapse and the bypass. Keep the mandatory jumps separate.

## Identity and finale

Invent a playable mechanic or prefab specific to this setting. Describe its visual cue, what happens on contact, and how a driver can exploit or avoid it. Harvest Haul's fruit trailer, Silver Screen's boost stars and Magical Mines' bursting walls illustrate the degree of change. A recolor alone is insufficient.

The Nightmare is a pursuit. Show the pursuer entering **and** emerging from each magic portal with the driver. Give it an original animated attack that visibly breaks the car if caught. On success, stage a dramatic destruction event caused by the player's escape. Each ending must use its own defeat mechanic. Never directly copy a prior ending, including another collection in the same batch. Exercise capture, respawn, portal travel and the win sequence in play.

## Performance verification

Measure cold level startup, restart, traversal into unseen sections, first contact with each new prefab, portal use and both cinematics. Record frame and simulation times, including peaks and repeat encounters, on a constrained graphics preset as well as normal play. Investigate long frames and regressions, fix major stalls and repeat the measurements before publishing. Include evidence, the hardware or renderer and any limits of the measurements in the handoff.

## Integration and quality checks

a level collection thumbnail, which should be generated using an existing level collection thumbnail as a style reference, use C:\Code\gemini_key.txt as the Gemini API key
aim for high poly count for all new assets
you can spend up to 24 hours generating this level collection, if you've spend less than 3 hours of walltime then do further passes on improving quality, do extensive QA runs to spot any potential graphical improvements that can be made, grade the visual quality on a scale of 1-10 through screenshots, come up with suggestions to improve it, try them out and repeat until you reach at least 8
avoid having a checkpoint that immediately results in an instant turn of greater than 90 degrees. Some of the older levels have >120 degree turns, which makes for a very jagged driving experience. You should be able to navigate the path without requiring any three point turns.
add an unlockable Nightmare car themed for this world, make sure it also has an appropriate preview thumbnail. This nightmare car should be special in that it emits a glowing red flame trail with particle effects; instead of the usual black skid marks, it leaves 'hot' skid marks that fade from bright red to eventually the standard black color

Then proceed to implement. I do NOT want any further prompt requesting permission or "go" to proceed- I'm requesting you to autonomously proceed from this point on, as this will be an unattended terminal for several hours.

This time I want you to pay particular attention to some new constraints:
* make sure nothing is rotated incorrectly (off by 90 degrees is a common mistake)
* no z fighting- do a QA pass through the level and take screenshots. A common mistake here is that you are creating very sharp turns where the road pieces overlap. Be sure to autoclip the roadpieces to address this issue. Make sure also that all new prefabs have no Z fighting when viewed from every possible angle; do these in isolation as part of creating them.
* make sure jumps are big enough to perform safely. A common mistake here is that you are creating very small jumps that cause the player to flip over.
* make sure that simply holding the 'forward' key does not trivially beat the level- 50% of the lethal prefabs should block the way, along with at least one turn per 20 seconds spent driving the ideal line in the level; there should be no levels that are a direct straight line!
* every level should require at least one jump, and the collection should have at least one level that requires two jumps to beat it
* the gold star should NOT be directly on the main path. In each new level, put it out of the way a little bit- such as on top of a prefab that requires a jump to reach, or behind a destructible prefab.
* to increase variety, don't make every prefab exactly scale = 1, for instance some prefabs could be scale 1.25, 1.5 etc.
* the 'shape' of each level (meaning path from start to finish) should NOT be near-identical clones of previous levels. Don't use any existing script to generate the new level layouts, they need to be entirely unique. Design turns and elevation changes around the setting. Reserve the underground descent to Y = -100 for the Mines example.

As you complete each individually testable piece, you should commit and push it to main.
Fill out new_level_dev_notes.csv with the appropriate fields for the new level collection when you complete it, you can read the existing file contents to understand the format.

When you add this new level collection, also wire it into the editor Randomize generator so theme "random" can roll it:
* add a theme entry to THEMES plus its key to THEME_KEYS and to the RandomLevelParams theme union in src/level-random.ts (background template, ground texture/color, lethal pool with clearances, blocking subset, decor pools)
* orient any hazards that aim, roll, patrol, or launch along a heading (cannons, trains, boulders, patrol lanes) relative to the road: flanked hazards must never reach the racing line, and blocking hazards must be survivable via the 15-unit weave in tests/level-random-drive.ts
* add the theme to the dropdown and the validation list in src/level-editor.ts
* extend tests/level-random.test.ts (theme expectations, clearance loop, drive streak) and run it: every theme must generate and drive to completion

## No intangible objects

Every visible world object must interact with the vehicle, including scenery, airborne creatures, moving machinery and individual moving parts. Give each object a solid, destructible, damaging or lethal collision response appropriate to its size and function. Match collision geometry to the visible model at every scale, rotation and animation phase. A harmless phase still requires physical contact. Test the vehicle against each new prefab, including side and underside approaches, and fail validation if any visible world object has no interaction. Keep invisible script triggers invisible.

Place every regular and gold gift high enough for the entire spinning box and bottom ribbon to clear the ground. Check sloped roads, banked turns, seams and moving decks. Drive the opening to verify the first gift can be collected after the pickup delay. Check prefab spacing throughout each animation. Allow small joins and deliberate interactions, and move objects apart wherever their models visibly intersect by accident.

## Require steering on every leg

From the start to the first checkpoint, between every pair of consecutive checkpoints, and from the last checkpoint to the finish, require a turn or deliberate lane change. Apply this to every race, Dream and Nightmare. Give the driver a visible route around a center obstacle and enough distance to react after a respawn. On straight stretches, make the center unsafe across the hazard's motion cycle. Keep alternate lanes clear of neighboring hitboxes. An optional reward off to one side does not count as a required turn.

Include `requireSteering(track)` from `tests/journey-forward.ts` in the collection's driving tests. For each leg, start a fresh simulation at the actual spawn or checkpoint from rest, then repeat from the road center at cruising speed, facing along the road. On straight legs repeat the rolling test at a lower speed and a different point in the hazard cycle. Apply only full forward input. Fail the level if either run reaches the next checkpoint or the finish, including by bouncing or entering a shortcut. Investigate inconclusive runs and count only a verified wreck, fall or sustained blockage as a successful defense against straight driving. Adapt the road-center lookup to the new road geometry if necessary.

Also drive the entire course with normal controls and steering, both with and without optional portals. Verify checkpoint recovery, both gold pickups and the intended completion time. Fix easy or impassable legs in the layout and rerun both checks before publishing.

## Historical example only · Magical Mines

Use the following for the level of detail. Invent fresh concepts for the new setting and apply the requirements above.

Draw up a plan to implement this new level collection:
Magical Mines
A mostly underground world with a theme of descending a lot in each level through precious mineral mines. The first level should be mostly based above ground with some occasional pot holes and deep pits to avoid, with the very end of the level reaching a functioning mineshaft that the player has to enter to finish the level; they hitch a ride on a train (a forced movement cutscene) to descend, finally finishing the level and fading to black; after the screen has faded, the usual 'finish line crossed' effect takes place. The proceeding levels are all based underground with forced night, but ensure there are sufficient light sources in the form of flame torches on the walls with 50,000 lux, spaced out every 20 units or so along all of the walls.

Ensure you generate several new textures:
* Dirt wall
* Rock wall
* Dirt with gold chunks
* Dark dirt with colorful gems
* Rock wall with black cracks and orange smudges near the cracks- this will be used in a new "millipede-wall" prefab

Unique mechanics and hazards:
- Red TNT pile that explodes when the player touches it, causing 50% damage and loss of 2 car parts.
- Green Nitro barrel with a skull that causes a giant green explosion, causing lethal damage.
- Holes in the ground where moles pop up, spraying dirt everywhere. The moles cause 15% damage on contact and knockback the car with moderate impact effect.
- Deep abandoned shafts that allow the player to fall a long way down before actually dying. When in an abandoned shaft, make sure the camera follows them down from above, and ensure the car breaks when hitting the bottom, causing lethal damage. You should ensure they do not die early from the usual 'falling off the stage' minimum Y value check.
- Giant millipedes (bigger than the car) that burst out of the millipede-wall and chase the player at 70mph for up to 4 seconds, before finally digging into the ground and disappearing. If the millipede collides with the player, it deals 33% damage and destroys a random car part, knocking the player with heavy impact to the side. After hitting the player, it no longer chases the player but will instead continue straight for up to 1 second and digging into the ground when next contacting a wall or the 1 second expiring. Millipedes can also trigger explosives.
- Destructible piles of rubble, these slow the player down a bit upon colliding and cause minor damage of 5%
- Destructible warning signs that will typically be placed leading up to piles of TNT or Nitro

Design seven races and one Nightmare.
You can decide on suitable level names.

Instead of a dream level, this level collection will instead feature a "Nightmare". This will have different banner text from the usual 'dream' banner, instead replaced by "Nightmare".

Nightmare level: The player must continuously drive away from an even bigger centipede; 3x larger than the millipedes. The camera sits higher and further back than usual in this level, over the shoulder of the giant centipede. The level behaves similarly to the sky slide level in that the player is not able to turn freely, but can rather only strafe left and right. The player must avoid piles of rubble, as well as rolling boulder prefabs. The player auto accelerates to a minimum speed of 30mph, but can accelerate up to their typical max speed. In addition to piles of rubble and rolling boulder prefabs, there are also other obstacles like solid rock walls that simply stop the player, TNT piles, Nitro barrels and skulls. Use the Nightmare duration from the recipe. Colliding with the centipede results in lethal damage. The player will eventually reach the gold star near the very end of the level; collecting this gold star will cause a cinematic to play where time freezes, the gold star lifts up into the air, the camera zooms in on the gold star, the gold star spins, then after 3 seconds of "powering up" (becoming an increasingly bright light source), it shoots a beam of light at the centipede that causes it to explode. After watching the pieces of centipede fall to the ground (no blood, just charred black pieces), the camera resets to the default view and the player can drive the vehicle like in a typical level. They will then drive to the finish line.

In order to make this nightmare level implementable in a level-editor friendly way, a concept of 'triggers' will need to be introduced that run script files. You should write all of the fancy logic for controlling the camera, causing special effects etc. in an independent script file that can interface with the level editor concepts, such as the current prefabs and their properties by name, camera location, etc. Add a toggle to prefabs and solids to make them invisible- then we can add a special solid type called trigger that is invisible by default, and give it a property to run a given script file on first contact. I also want other toggles for 'enable hurtbox', 'enable hitbox' to respectively control whether a prefab's hurtbox is enabled (causes damage if player touches it), and control whether a prefab's hitbox is enabled (enables collisions). I further want a checkbox property to 'show hurtbox' which will render the hurtbox for any given prefab, as well as being able to resize it like any other solid. It should be invisible both in-game and in 'preview', but should show up in the wireframe view if enabled. All of these new settings can be behind a dropdown called 'advanced', collapsed by default.
