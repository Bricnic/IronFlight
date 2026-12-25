# Paperbound Seas, Thunderfoot Valley and Midnight Switchyard

## Shorter routes and new finales

All 24 full routes target half their original driving time. The seven races in each collection now run from 60 to 150 seconds, with a 90-second finale. Times below are race seconds and exclude the closing movie. The two-second tolerance applies to full runs. Optional portals change the time saved by different amounts on each course.

The automated driver started on Easy with one life. It used driving inputs to collect the gold gift and star, then finished each course with shortcuts disabled and again with shortcuts enabled. Each full run also collected the first regular gift. Links open the updated in-game previews.

Counts show original → current placements, using the same prefab families in both versions. Each course at least doubled all three categories independently. Across the three collections, scenery grew from 2,118 to 4,274 pieces, breakables from 1,116 to 2,261 and hazards from 304 to 629. The [placement checks](../tests/journey-layout.test.ts) list the families and exclude pickups and moving bridge components. They count trains in scenery and leave the pursuing animals out of the totals.

The [forward-only test](../tests/journey-forward.ts) covered all 169 legs, including the start and finish. The default truck held full throttle from rest at each spawn and from the road center at 31 m/s. On the 16 straight legs it also started at 24 m/s with a 3.75-second shift in hazard timing. None of the 354 attempts reached the next gate. The test allows 16 seconds of sustained blockage before declaring a stop. A timeout or inconclusive run fails the check.

All eight valley courses have a [stomping foot and a tipping column](../tests/herd.test.ts) on the driving line. Stone bases prevent a straight run between raised feet and a fallen column. The first checkpoints in Puddle Jumper, The Long Tail and Last Departure now come after the opening maneuver.

### Finale checks

- Both pursuits start 1.5 seconds behind the spawn point and advance at a minimum of 75 MPH on the speedometer. The shortcut suspends the race clock while the car disappears, the pursuers follow, and both emerge in order. A catch triggers the ramming or disassembly sequence before the normal wreck and respawn.
- **Midnight Switchyard Nightmare** has four crossing freights. The driver takes the catwalks. A separate test waits for a gap at road level, and another hits a moving freight. The finishing plate steers an off-center car onto the switch without requiring the star. The camera follows the diverted locomotive from below the spur to impact on the rocks.
- **Thunderfoot Valley Nightmare** requires wings before leaving the cliff. The pack spans both grass verges, tumbles over the edge and gives way to the flock. The driver steers around five thunderclouds. Separate checks cover 30% damage and one part lost per bolt at intervals of 0.3 to 1 second, plus a struck bird falling and its replacement joining the flock. The escape portal has triple its original radius and works with shortcut portals disabled. Victory waits for the eruption and the fall of the scorched flock.
- The [chase tests](../tests/journey-chase.test.ts) also cover stalled cars, checkpoint recovery, a missed wings pickup, the approach from outside the center lane and victory timing. Driving captures were reviewed for all courses, with additional frames at the cliff, portal, eruption, switch and canyon. These are scripted playtests. They do not measure difficulty for a first-time player or frame times on low-end hardware.

### Paperbound Seas

To add a brush in the editor, place `paintbrush-start` and `paintbrush-end` from the Dangerous palette along the road in driving order. Give both markers names. Choose the partner in either marker’s **Start marker** or **End marker** dropdown to link both ends. The markers are hidden during play.

The eight courses use 23 pairs. The seven regular races have two to four separate brush sections covering two thirds of each route. Dream runs two brushes together from 10% to 90%. The [paintbrush checks](../tests/paintbrush.test.ts) cover placement, links and all six paintings. The timed drives below use repeatable sequences and steer around live slicks and bombs. During play the brushes choose paintings and timing at random. The hazard counts cover static placements and exclude the brush markers and their paintings.

| Course | Target | Full | Shortcut | Scenery | Breakables | Hazards |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [First Edition](../public/tracks/first-edition.png) | 60 | 60.09 | 52.24 | 39 → 80 | 35 → 70 | 8 → 16 |
| [Sounding Line](../public/tracks/sounding-line.png) | 75 | 75.01 | 66.94 | 47 → 94 | 38 → 76 | 12 → 24 |
| [The Red Thread](../public/tracks/the-red-thread.png) | 90 | 89.96 | 81.96 | 52 → 104 | 47 → 94 | 13 → 26 |
| [Whale in the Margin](../public/tracks/whale-in-the-margin.png) | 105 | 104.80 | 96.24 | 66 → 132 | 56 → 112 | 13 → 26 |
| [Cut Along the Coast](../public/tracks/cut-along-the-coast.png) | 120 | 120.09 | 102.54 | 68 → 136 | 64 → 128 | 20 → 40 |
| [Binding Straits](../public/tracks/binding-straits.png) | 135 | 134.58 | 125.95 | 78 → 156 | 74 → 148 | 22 → 44 |
| [Lantern Room](../public/tracks/lantern-room.png) | 150 | 150.02 | 132.07 | 91 → 182 | 83 → 166 | 16 → 32 |
| [Paperbound Seas Dream](../public/tracks/paperbound-seas-dream.png) | 90 | 90.86 | 82.56 | 61 → 122 | 50 → 100 | 10 → 20 |

### Thunderfoot Valley

| Course | Target | Full | Shortcut | Scenery | Breakables | Hazards |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Puddle Jumper](../public/tracks/puddle-jumper.png) | 60 | 60.40 | 52.75 | 92 → 184 | 46 → 92 | 9 → 20 |
| [Right of Way](../public/tracks/right-of-way.png) | 75 | 75.52 | 67.42 | 109 → 218 | 53 → 106 | 13 → 26 |
| [The Long Tail](../public/tracks/the-long-tail.png) | 90 | 90.12 | 81.74 | 131 → 262 | 65 → 130 | 19 → 39 |
| [Floodplain Shuffle](../public/tracks/floodplain-shuffle.png) | 105 | 105.10 | 96.90 | 150 → 300 | 77 → 154 | 18 → 36 |
| [Walking Thunder](../public/tracks/walking-thunder.png) | 120 | 119.97 | 111.31 | 173 → 346 | 85 → 170 | 18 → 36 |
| [The Falling Forest](../public/tracks/the-falling-forest.png) | 135 | 134.93 | 126.17 | 191 → 382 | 97 → 194 | 26 → 53 |
| [Crown of the Mesa](../public/tracks/crown-of-the-mesa.png) | 150 | 149.70 | 131.98 | 217 → 434 | 101 → 202 | 21 → 42 |
| [Thunderfoot Valley Nightmare](../public/tracks/thunderfoot-valley-nightmare.png) | 90 | 91.70 | 82.24 | 132 → 300 | 63 → 126 | 18 → 45 |

### Midnight Switchyard

| Course | Target | Full | Shortcut | Scenery | Breakables | Hazards |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Last Departure](../public/tracks/last-departure.png) | 60 | 60.17 | 51.12 | 29 → 58 | 9 → 18 | 5 → 11 |
| [Across the Aisle](../public/tracks/across-the-aisle.png) | 75 | 75.34 | 67.72 | 36 → 72 | 8 → 16 | 4 → 8 |
| [Smoke on the Pass](../public/tracks/smoke-on-the-pass.png) | 90 | 89.99 | 82.26 | 39 → 78 | 9 → 18 | 7 → 14 |
| [Double Booking](../public/tracks/double-booking.png) | 105 | 104.97 | 96.43 | 61 → 122 | 11 → 22 | 6 → 12 |
| [Turntable Waltz](../public/tracks/turntable-waltz.png) | 120 | 119.93 | 113.90 | 53 → 106 | 15 → 30 | 7 → 14 |
| [Night Mail](../public/tracks/night-mail.png) | 135 | 134.98 | 127.26 | 62 → 124 | 14 → 28 | 9 → 18 |
| [Three Trains to Twelve](../public/tracks/three-trains-to-twelve.png) | 150 | 148.63 | 140.62 | 80 → 160 | 9 → 18 | 6 → 12 |
| [Midnight Switchyard Nightmare](../public/tracks/midnight-switchyard-nightmare.png) | 90 | 90.75 | 80.33 | 61 → 122 | 7 → 43 | 4 → 15 |

## Archive of the original courses

The following timings, grades and notes describe the original longer layouts before the changes above. Preview links now show the current courses.

### Release checks

Each collection has seven races and an unlockable finale. The rewards are The Bookworm, the Ridgeback and the Night Porter. The course links below open the in-game previews.

For each course, the automated driver started with one life on Easy, steered and applied throttle through both gold pickups and reached the finish. Full runs used no portals. Shortcut runs enabled portals. Times are elapsed race seconds. The target tolerance on a full run is two seconds. The first course of each world also has full runs with the school bus and the reward vehicle.

The visual grades are subjective and use the driving captures around launch, 10, 20 and 30 seconds. Gameplay grades consider the timing, line choice and recovery space in the simulated drives. These are engineering playtests, with no independent player study or low-end hardware benchmark.

### Paperbound Seas

Average grades are 8.3/10 for visuals and 8.3/10 for gameplay.

| Course | Target | Full | Shortcut | Visuals /10 | Gameplay /10 | Review |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [First Edition](../public/tracks/first-edition.png) | 120 | 120.04 | 99.48 | 8.5 | 8 | Red cloth and rooflines frame the first pull tab. The opening gift now sits past the slope. |
| [Sounding Line](../public/tracks/sounding-line.png) | 150 | 150.02 | 107.27 | 8 | 8 | The sloop gives a clear heading into the coastal bends. The bridge is easier to read from the near bank. |
| [The Red Thread](../public/tracks/the-red-thread.png) | 180 | 180.01 | 136.32 | 8.5 | 8.5 | The whale and spool are distinct landmarks. The swinging cutter now passes beyond the gift box. |
| [Whale in the Margin](../public/tracks/whale-in-the-margin.png) | 210 | 210.00 | 165.40 | 9 | 8.5 | The segmented whale reads well in silhouette. Its fins and underside have physical contact. |
| [Cut Along the Coast](../public/tracks/cut-along-the-coast.png) | 240 | 240.03 | 149.94 | 8 | 8.5 | The compass pivot marks the dangerous side of the route. The gift remains on the exposed ribbon. |
| [Binding Straits](../public/tracks/binding-straits.png) | 270 | 269.90 | 201.47 | 8 | 8 | The red edges help follow the light paper through the folds. The long straight sections reuse several cliff shapes. |
| [Lantern Room](../public/tracks/lantern-room.png) | 300 | 299.98 | 231.21 | 8.5 | 8 | The lighthouse is the clearest landmark. Smaller nearby peaks give its legs more room. |
| [Paperbound Seas Dream](../public/tracks/paperbound-seas-dream.png) | 180 | 179.99 | 158.13 | 8 | 8.5 | The lamps and headlights put the emphasis on the book mechanism. The night sections give less peripheral visibility. |

### Thunderfoot Valley

Average grades are 8.2/10 for visuals and 8.4/10 for gameplay.

| Course | Target | Full | Shortcut | Visuals /10 | Gameplay /10 | Review |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Puddle Jumper](../public/tracks/puddle-jumper.png) | 120 | 120.02 | 112.38 | 8 | 8 | The crackled surface and footprints help teach the crossing. The first fossil arch now clears both ferns. |
| [Right of Way](../public/tracks/right-of-way.png) | 150 | 150.02 | 128.70 | 8.5 | 8.5 | The space between the feet gives a strong sense of scale. Ferns no longer reach into the animal's path. |
| [The Long Tail](../public/tracks/the-long-tail.png) | 180 | 180.02 | 171.67 | 8 | 8.5 | The amber club is readable against the dirt. The outer detour rewards a deliberate line. |
| [Floodplain Shuffle](../public/tracks/floodplain-shuffle.png) | 210 | 210.00 | 187.79 | 8 | 8 | Flock movement draws attention to the crossing. The banks could use more distinct silhouettes. |
| [Walking Thunder](../public/tracks/walking-thunder.png) | 240 | 240.00 | 194.87 | 8.5 | 8.5 | The fossil arch frames the giant. Timing the rising clay makes a good change from steering around a foot. |
| [The Falling Forest](../public/tracks/the-falling-forest.png) | 270 | 270.01 | 224.52 | 8 | 8.5 | The falling trunk and basalt create distinct obstacles. The repeated tall banks make the forest less varied. |
| [Crown of the Mesa](../public/tracks/crown-of-the-mesa.png) | 300 | 299.52 | 207.70 | 8 | 8.5 | The sequence of pale arches gives a clear heading on the climb. The longer drive benefits from the shortcut. |
| [Thunderfoot Valley Nightmare](../public/tracks/thunderfoot-valley-nightmare.png) | 180 | 180.18 | 158.18 | 8.5 | 9 | The close herd and calf give the crossing a clear objective. The last fern now clears the moving adult. |

### Midnight Switchyard

Average grades are 8.3/10 for visuals and 8.6/10 for gameplay.

| Course | Target | Full | Shortcut | Visuals /10 | Gameplay /10 | Review |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Last Departure](../public/tracks/last-departure.png) | 120 | 119.68 | 98.83 | 8.5 | 8 | The station clock frames the exit. A hanging cage above the narrow siding introduces the risk of leaving the main line. |
| [Across the Aisle](../public/tracks/across-the-aisle.png) | 150 | 149.98 | 86.47 | 8 | 8.5 | Two roof colors help read the transfer. The flat exit gives room to recover after landing. |
| [Smoke on the Pass](../public/tracks/smoke-on-the-pass.png) | 180 | 180.03 | 135.79 | 8 | 8 | Light and dark paving differentiate the approach. The crane is easier to see from the lit side. |
| [Double Booking](../public/tracks/double-booking.png) | 210 | 209.99 | 188.30 | 8.5 | 9 | The paired roofs are easy to distinguish at speed. The diagonal change of train rewards early alignment. |
| [Turntable Waltz](../public/tracks/turntable-waltz.png) | 240 | 239.99 | 150.33 | 8 | 8.5 | The clock and moving deck give the player a visual reference for the rotation. |
| [Night Mail](../public/tracks/night-mail.png) | 270 | 270.38 | 177.89 | 8 | 8.5 | The lit station breaks up the long night drive. Repeated viaduct surfaces can make the approaches look similar. |
| [Three Trains to Twelve](../public/tracks/three-trains-to-twelve.png) | 300 | 299.89 | 254.41 | 8.5 | 9 | Changing roof colors and the moving transfer ramps distinguish the longer train sequences. |
| [Midnight Switchyard Nightmare](../public/tracks/midnight-switchyard-nightmare.png) | 180 | 179.96 | 158.37 | 8.5 | 9 | The launch wedge and the rescue train read clearly against the gorge. The clock adds pressure to the final approach. |

### What changed during review

- Early gifts could be reached before the five-second pickup delay. All 24 first gifts are now reachable on the timed route. The ground check samples the center and the swept footprint against sloped and banked surfaces. It also found 17 low gifts in 14 older levels.
- Physical contact on the whale follows its animated segments. The spacing test compares nearby models at half-second intervals over 28 seconds. It allows small joins, ramps seated on train roofs and the intended destruction of plants by the flock. It samples the authored motion and cannot cover every possible interaction after a player triggers a mechanism.
- The valley now uses a blue horizon to separate the crowns of the ferns from the sky. The switchyard has a lower, darker ridge line to distinguish the road from distant terrain. The atlas uses softer light on the ivory surface.
- The editor browser checks open the first course of each collection, enter playtest and send a driving input. They do not replay the entire course in the editor.

### Adaptations from the design sketches

The finished routes reuse some narrow gift spurs and raised star jumps. The finale sequences condense the proposed storyboards, including the book closing and the herd rescue. Trains shuttle on finite splines with fixed approaches. The editor exposes motion settings and sampled pose previews. It does not include a separate timeline editor.
