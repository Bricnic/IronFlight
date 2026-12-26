# Aurora Relay

Build seven races and a Nightmare for IronFlight. An arctic radio relay station at twilight. Violet ice, glowing dishes and signal towers rise beneath a mint aurora.

## What changes for the driver

Charge the truck at a violet induction coil. Release the throttle to discharge the stored energy into a forward impulse. The charge expires if held too long.

Make `flux-coil` a reusable contact prefab. Give `plasma-rotor` and `ice-drill` distinct silhouettes. A plasma rotor and a vertical diamond ice drill threaten the center. Keep a readable escape lane on each side. Satellite dishes and illuminated beacon masts form solid landmarks. Battery cells and boxed field radios break on impact. Name these editor assets relay-dish, aurora-beacon, battery-cell, relay-pack. Match collisions to motion and anchor scenery at road level.

## Courses

1. **Carrier Wave** (60s) Introduce flux-coil on a broad opening run, then switch to the far side after the first bend.
2. **Blue Static** (75s) Reverse the initial escape lane and put the bridge beyond a bend.
3. **The Long Night** (90s) Alternate inside and outside hazards across successive turns.
4. **Signal Drift** (105s) Split the long approach with two separated airborne crossings.
5. **Frozen Array** (120s) Mix wide sweeps and short corrections with alternating lethal machinery.
6. **Solar Flare** (135s) Use compound bends and staggered runs of battery-cell to tempt late changes of lane.
7. **Polar Reversal** (150s) Build the longest route around multiple jumps, two shortcuts and a final offset star.
8. **Aurora Relay Nightmare** (90s) Compress the driving decisions into a continuous chase. Give the player space to accelerate after each respawn.

## Nightmare

Send a violet mechanical scorpion with luminous claws and a segmented stinger after the player. Frame the pursuit from behind the truck and ease through turns. Animate pursuit through shortcuts, including a visible entrance, sparkle dissolve and staggered return at the exit.

**Capture.** Scissor the claws around the wheels, then drive the arched tail down into the cab. Break the car at the moment of impact and allow a normal retry.

**Victory.** Align a giant relay dish. Its magnetic pulse strips the scorpion into separate components which hang in a glowing field, then scatter as the polarity reverses. Let the driver see the destruction before awarding completion. Unlock the Solstice with a themed silhouette, paintable panels and its own garage preview.

## Materials and delivery

Use dark purple solar panels with thin bright cyan grid lines for the route and raised bridge and deep blue ice fractured by luminous pale cyan veins on the shoulders. Generate a collection cover and real gameplay thumbnails. Include the world in Randomize and write hints for the risky bridge gift and the airborne star.

Follow every integration and verification requirement in [the shared recipe](new_levels_prompt.md). On each course measure scenery, collision and hazard totals against the corresponding dinosaur course. Put at least 25% of destructibles on the road, 10% of the total in the center and multiple lethal blockers on the centerline. Provide a bypassable two-car-wide rickety-plank gift bridge with a `polar_grid` override. Drive every leg from rest and at speed, check both portal settings and profile startup, new sections and first contacts. Publish this collection independently after validation.
