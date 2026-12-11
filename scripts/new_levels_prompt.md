Draw up a plan to implement these two new level collections:
Sakura Springs — cherry blossoms, torii gates, koi ponds
Farm Frenzy — hay bales, corn maze, mud pits, windmills

You'll need:
6 regular race levels for each
a level collection thumbnail
appropriate new decorations, textures, prefabs- aim for high poly count for each
at least 5 destructible prefabs for each level, of which 1 should be a new unique destructible prefab suitable for that level collection
an increasing number of lethal prefabs for each level (going from 1 to 6), of which 3 should be new unique lethal prefabs suitable for that level collection
a dream level and unlockable dream car for each collection
an appropriate thumbnail for each new level collection, in the same style as the other level collection thumbnails

Then proceed to implement.

This time I want you to pay particular attention to some new constraints:
* make sure nothing is rotated incorrectly (off by 90 degrees is a common mistake)
* no z fighting- do a QA pass through the level and take screenshots
* make sure that simply holding the 'forward' key does not trivially beat the level- 50% of the lethal prefabs should block the way, along with at least one turn per level; there should be no levels that are a direct straight line
* every level should require at least one jump, and each collection should have at least one level that requires two jumps to beat it
* the gold star should NOT be directly on the main path. In each new level, put it out of the way a little bit- such as on top of a hay bale that requires a jump to reach, or behind a destructible prefab.
* to increase variety, don't make every prefab exactly scale = 1, for instance some cherry blossom trees and hay bales could be scale 1.25, 1.5 etc.
* try to come up with a novel interaction for each new level collection. Examples of innovation in the past: tubes that guide the player, a mailbox that transforms the player into a parcel, lights on the path to guide the player, forced night mode. You should do a 'brainstorm' where you list 10 ideas for unique interactions for each new level collection, weigh up the pros and cons for each, then pick your top recommendation and implement it.

As you complete each level collection, you should commit and push it to main.
Fill out new_level_dev_notes.csv with the appropriate fields for each new level collection as you complete it, you can read the existing file contents to understand the format.

When you add a new level collection, also wire it into the editor Randomize generator so theme "random" can roll it:
* add a theme entry to THEMES plus its key to THEME_KEYS and to the RandomLevelParams theme union in src/level-random.ts (background template, ground texture/color, lethal pool with clearances, blocking subset, decor pools)
* orient any hazards that aim, roll, patrol, or launch along a heading (cannons, trains, boulders, patrol lanes) relative to the road: flanked hazards must never reach the racing line, and blocking hazards must be survivable via the 15-unit weave in tests/level-random-drive.ts
* add the theme to the dropdown and the validation list in src/level-editor.ts
* extend tests/level-random.test.ts (theme expectations, clearance loop, drive streak) and run it: every theme must generate and drive to completion
