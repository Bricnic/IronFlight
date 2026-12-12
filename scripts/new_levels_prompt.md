Draw up a plan to implement these new level collections:
1. Underwater Kingdom
An underwater civilization featuring enormous coral formations, sunken palaces, shipwrecks, bioluminescent plants and giant sea creatures.

Unique mechanics and hazards:
- Underwater currents that push vehicles sideways.
- Giant clams that snap shut.
- Electric eels that temporarily disable acceleration.
- Bubble geysers that launch vehicles upward.
- Glass tunnels that crack and collapse.
Potential levels: Coral Causeway, Electric Eel Alley, Sunken Palace, Abyssal Descent, Leviathan's Lair.

Dream level: Fly through an illuminated underwater metropolis surrounded by enormous whales.

2. Insect Kingdom

The vehicle has been shrunk to the size of an ant. Ordinary garden objects become enormous environmental features, with blades of grass towering above the truck.

Unique mechanics and hazards:
- Giant ants carrying movable obstacles.
- Frogs that attempt to swallow the vehicle.
- Rolling droplets of water.
- Venus flytraps that snap shut.
- Spiderwebs that trap and slow the vehicle.
- Centipedes that travel across the course.
Potential levels: Backyard Blitz, Ant Colony Assault, Lily Pad Leap, Honeycomb Havoc, Mantis Meadow.

Dream level: Fly between enormous flowers, alongside butterflies and dragonflies.

3. Clockwork Kingdom

A brass-and-copper mechanical universe built inside an enormous clock, with interconnected cogs, pendulums, pistons and winding mechanisms.

Unique mechanics and hazards:
- Rotating gears that double as driving surfaces.
- Enormous swinging pendulums.
- Conveyor belts moving in opposing directions.
- Clock hands that sweep vehicles off platforms.
- Moving bridges that periodically align.
- Spring-loaded launchers.
Potential levels: Gearshift, Pendulum Panic, Piston Passage, Against the Clock, Midnight Mechanism.

Dream level: Fly through the inner workings of an enormous astronomical clock as its gears rotate around you.

--

You'll need:
5-6 regular race levels for each; you can invent an extra if there's a shortfall in explicitly specified levels
a level collection thumbnail, which should be generated using an existing level collection thumbnail as a style reference, use C:\Code\gemini_key.txt as the Gemini API key
appropriate new decorations, textures, prefabs- aim for high poly count for each
at least 5 destructible prefabs for each level, of which 1 should be a new unique destructible prefab suitable for that level collection
an increasing number of lethal prefabs for each level (going from 1 to N), of which 3 should be new unique lethal prefabs suitable for that level collection
a dream level and unlockable dream car for each collection; make sure the new dream cars also have appropriate preview thumbnails
an appropriate thumbnail for each new level collection, in the same style as the other level collection thumbnails

Then proceed to implement. I do NOT want any further prompt requesting permission or "go" to proceed- I'm requesting you to autonomously proceed from this point on, as this will be an unattended terminal for several hours.

This time I want you to pay particular attention to some new constraints:
* make sure nothing is rotated incorrectly (off by 90 degrees is a common mistake)
* no z fighting- do a QA pass through the level and take screenshots. A common mistake here is that you are creating very sharp turns where the road pieces overlap. Be sure to autoclip the roadpieces to address this issue.
* make sure jumps are big enough to perform safely. A common mistake here is that you are creating very small jumps that cause the player to flip over.
* make sure that simply holding the 'forward' key does not trivially beat the level- 50% of the lethal prefabs should block the way, along with at least one turn per level; there should be no levels that are a direct straight line
* every level should require at least one jump, and each collection should have at least one level that requires two jumps to beat it
* the gold star should NOT be directly on the main path. In each new level, put it out of the way a little bit- such as on top of a prefab that requires a jump to reach, or behind a destructible prefab.
* to increase variety, don't make every prefab exactly scale = 1, for instance some prefabs could be scale 1.25, 1.5 etc.

As you complete each level collection, you should commit and push it to main.
Fill out new_level_dev_notes.csv with the appropriate fields for each new level collection as you complete it, you can read the existing file contents to understand the format.

When you add a new level collection, also wire it into the editor Randomize generator so theme "random" can roll it:
* add a theme entry to THEMES plus its key to THEME_KEYS and to the RandomLevelParams theme union in src/level-random.ts (background template, ground texture/color, lethal pool with clearances, blocking subset, decor pools)
* orient any hazards that aim, roll, patrol, or launch along a heading (cannons, trains, boulders, patrol lanes) relative to the road: flanked hazards must never reach the racing line, and blocking hazards must be survivable via the 15-unit weave in tests/level-random-drive.ts
* add the theme to the dropdown and the validation list in src/level-editor.ts
* extend tests/level-random.test.ts (theme expectations, clearance loop, drive streak) and run it: every theme must generate and drive to completion
