# Windward Festival

Build seven races and a Nightmare for IronFlight. A windy mountaintop kite festival. Vermilion towers, diamond tails and billowing streamers mark the skyline.

## What changes for the driver

Watch the windsock. Its angle indicates the direction of a sudden crosswind that shoves the vehicle sideways. Ride the gust into a free lane.

Make `wind-sock` a reusable contact prefab. Give `pinwheel-cutter` and `drum-beater` distinct silhouettes. A razor pinwheel and a plunging festival drum mallet threaten the center. Keep a readable escape lane on each side. Diamond kites on trestles and lantern poles form solid landmarks. Paper lanterns and boxes of string reels break on impact. Name these editor assets kite-tower, festival-pole, paper-lantern, reel-box. Match collisions to motion and anchor scenery at road level.

## Courses

1. **Opening Parade** (60s) Introduce wind-sock on a broad opening run, then switch to the far side after the first bend.
2. **String Theory** (75s) Reverse the initial escape lane and put the bridge beyond a bend.
3. **Dancing Tails** (90s) Alternate inside and outside hazards across successive turns.
4. **The Red Spool** (105s) Split the long approach with two separated airborne crossings.
5. **Bamboo Bluff** (120s) Mix wide sweeps and short corrections with alternating lethal machinery.
6. **Wind Ladder** (135s) Use compound bends and staggered runs of paper-lantern to tempt late changes of lane.
7. **Cloud Pavilion** (150s) Build the longest route around multiple jumps, two shortcuts and a final offset star.
8. **Windward Festival Nightmare** (90s) Compress the driving decisions into a continuous chase. Give the player space to accelerate after each respawn.

## Nightmare

Send a gigantic red and green festival dragon kite with gold whiskers after the player. Frame the pursuit from behind the truck and ease through turns. Animate pursuit through shortcuts, including a visible entrance, sparkle dissolve and staggered return at the exit.

**Capture.** Bank to one side, whip the tail across the bed and dive nose-first through the chassis. Break the car at the moment of impact and allow a normal retry.

**Victory.** Catch the dragon line on a powered spool. The body spins faster and faster, winds around the spindle, then shreds into strips of silk. Let the driver see the destruction before awarding completion. Unlock the Tailwind with a themed silhouette, paintable panels and its own garage preview.

## Materials and delivery

Use vermilion and jade silk with gold diamond seams for the route and raised bridge and pale bamboo strips bound with knotted brown cords on the shoulders. Generate a collection cover and real gameplay thumbnails. Include the world in Randomize and write hints for the risky bridge gift and the airborne star.

Follow every integration and verification requirement in [the shared recipe](new_levels_prompt.md). On each course measure scenery, collision and hazard totals against the corresponding dinosaur course. Put at least 25% of destructibles on the road, 10% of the total in the center and multiple lethal blockers on the centerline. Provide a bypassable two-car-wide rickety-plank gift bridge with a `kite_silk` override. Drive every leg from rest and at speed, check both portal settings and profile startup, new sections and first contacts. Publish this collection independently after validation.
