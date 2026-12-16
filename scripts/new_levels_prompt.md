Draw up a plan to implement these new level collections:
1. Kitchen Catastrophe
A chaotic oversized kitchen where everyday appliances become industrial-scale hazards. Similar in spirit to Toybox Adventures, but with a completely different prop and hazard library.

Unique mechanics and hazards:
- Giant rolling pins.
- Spinning mixer blades.
- Toasters that launch the vehicle.
- Boiling pots with damaging steam.
- Slippery spilled oil.
- Opening and closing waffle irons.
- Giant bouncing meatballs.
Potential levels: Countertop Chaos, Blender Bend, Sink or Swim, Toaster Takeoff, The Final Course.

Dream level: Fly between countertops, kitchen shelves and enormous floating ingredients.

2. Digital Dimension

A world inside a malfunctioning computer, populated by electronic components, corrupted software and digital creatures. More abstract than Neon City.

Unique mechanics and hazards:
- Glitch zones that reverse steering controls.
- Teleportation portals.
- Roads that periodically disappear.
- Electricity traveling along circuit traces.
- Antivirus programs that pursue the vehicle.
- Pixelated objects that disintegrate on impact.
Potential levels: Circuit Breaker, Memory Leak, Firewall Frenzy, Corrupted Sector, Fatal Exception.

Dream level: Fly through a surreal digital landscape that gradually transforms from a circuit board into abstract cyberspace.

3. Egyptian Empire

A golden desert civilization with pyramids, enormous statues, underground tombs, obelisks and the Nile. More monumental and architectural than Lost Temple Expedition.

Unique mechanics and hazards:
- Scarab swarms that pursue the vehicle.
- Giant Anubis statues that swing their weapons.
- Rising and falling sandstone walls.
- Sandstorms that obscure visibility.
- Collapsing pyramid chambers.
- Sarcophagi that release pursuing mummies.
Potential levels: Pharaoh's Freeway, Scarab Sprint, Pyramid Panic, Curse of Anubis, Tomb of the Sun.

Dream level: Fly between pyramids at sunset, through colossal golden rings suspended above the Nile.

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
* the 'shape' of each level (meaning path from start to finish) should NOT be near-identical clones of previous levels. If you've relied on a script that results in very similar levels, add some variety such as going underground, going up a mountain, taking a spiral downwards etc. Aim to have quite unique and varied level design throughout.

As you complete each level collection, you should commit and push it to main.
Fill out new_level_dev_notes.csv with the appropriate fields for each new level collection as you complete it, you can read the existing file contents to understand the format.

When you add a new level collection, also wire it into the editor Randomize generator so theme "random" can roll it:
* add a theme entry to THEMES plus its key to THEME_KEYS and to the RandomLevelParams theme union in src/level-random.ts (background template, ground texture/color, lethal pool with clearances, blocking subset, decor pools)
* orient any hazards that aim, roll, patrol, or launch along a heading (cannons, trains, boulders, patrol lanes) relative to the road: flanked hazards must never reach the racing line, and blocking hazards must be survivable via the 15-unit weave in tests/level-random-drive.ts
* add the theme to the dropdown and the validation list in src/level-editor.ts
* extend tests/level-random.test.ts (theme expectations, clearance loop, drive streak) and run it: every theme must generate and drive to completion
