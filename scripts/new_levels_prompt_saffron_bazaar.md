# Saffron Bazaar

Build seven races and a Nightmare for IronFlight. A golden hillside market under striped silk canopies. Spice pots, tassels and patterned carpets crowd the ochre terraces.

## What changes for the driver

Cross a smoking brass spice brazier to vent a cloud of saffron dust across the windscreen. The dust clears gradually. Read the bend before risking the shortcut.

Make `spice-brazier` a reusable contact prefab. Give `saber-disc` and `pestle-press` distinct silhouettes. A spinning curved saber wheel and a giant stamping mortar pestle threaten the center. Keep a readable escape lane on each side. Striped stalls and tiled minarets form solid landmarks. Lidded spice jars and slatted date crates break on impact. Name these editor assets silk-kiosk, minaret, spice-jar, date-box. Match collisions to motion and anchor scenery at road level.

## Courses

1. **Cardamom Lane** (60s) Introduce spice-brazier on a broad opening run, then switch to the far side after the first bend.
2. **Tassel Turn** (75s) Reverse the initial escape lane and put the bridge beyond a bend.
3. **The Copper Kilns** (90s) Alternate inside and outside hazards across successive turns.
4. **Carpet Caravan** (105s) Split the long approach with two separated airborne crossings.
5. **Silk Exchange** (120s) Mix wide sweeps and short corrections with alternating lethal machinery.
6. **Cinnamon Ridge** (135s) Use compound bends and staggered runs of spice-jar to tempt late changes of lane.
7. **The Amber Gate** (150s) Build the longest route around multiple jumps, two shortcuts and a final offset star.
8. **Saffron Bazaar Nightmare** (90s) Compress the driving decisions into a continuous chase. Give the player space to accelerate after each respawn.

## Nightmare

Send a huge crimson cobra with a gold flared hood and ivory fangs after the player. Frame the pursuit from behind the truck and ease through turns. Animate pursuit through shortcuts, including a visible entrance, sparkle dissolve and staggered return at the exit.

**Capture.** Rear up, strike the hood of the truck, then coil tightly around its body. Break the car at the moment of impact and allow a normal retry.

**Victory.** Uncork a giant blue genie bottle. A vortex stretches the cobra into a ribbon, sucks it into the neck and seals it behind a falling stopper. Let the driver see the destruction before awarding completion. Unlock the Caravan with a themed silhouette, paintable panels and its own garage preview.

## Materials and delivery

Use saffron and red geometric woven kilim textile with dark blue diamonds for the route and raised bridge and warm beige sandstone paving with ochre seams on the shoulders. Generate a collection cover and real gameplay thumbnails. Include the world in Randomize and write hints for the risky bridge gift and the airborne star.

Follow every integration and verification requirement in [the shared recipe](new_levels_prompt.md). On each course measure scenery, collision and hazard totals against the corresponding dinosaur course. Put at least 25% of destructibles on the road, 10% of the total in the center and multiple lethal blockers on the centerline. Provide a bypassable two-car-wide rickety-plank gift bridge with a `souk_weave` override. Drive every leg from rest and at speed, check both portal settings and profile startup, new sections and first contacts. Publish this collection independently after validation.
