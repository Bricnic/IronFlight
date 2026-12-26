# Porcelain Court

Build seven races and a Nightmare for IronFlight. Run past stacked blue china and pagoda kilns in the peach light of a giant ceramics workshop.

## What changes for the driver

A potter’s wheel spins the truck about its vertical axis. Match the rotation to your turn or leave room to straighten out.

Make `potter-wheel` a reusable contact prefab. Give `shard-blade` and `kiln-pounder` distinct silhouettes. A circular fan of sharp glaze shards and a descending kiln ram threaten the center. Keep a readable escape lane on each side. Stepped kiln roofs and giant willow vases form solid landmarks. Tea cups and stacked cobalt plates break on impact. Name these editor assets tea-pagoda, willow-vase, tea-cup, plate-stack. Match collisions to motion and anchor scenery at road level.

## Courses

1. **Biscuit Fire** (60s) Introduce potter-wheel on a broad opening run, then switch to the far side after the first bend.
2. **Slipstream Court** (75s) Reverse the initial escape lane and put the bridge beyond a bend.
3. **Celadon Steps** (90s) Alternate inside and outside hazards across successive turns.
4. **Teacup Terrace** (105s) Split the long approach with two separated airborne crossings.
5. **Willow Pattern** (120s) Mix wide sweeps and short corrections with alternating lethal machinery.
6. **Cobalt Cascade** (135s) Use compound bends and staggered runs of tea-cup to tempt late changes of lane.
7. **Grand Exhibition** (150s) Build the longest route around multiple jumps, two shortcuts and a final offset star.
8. **Porcelain Court Nightmare** (90s) Compress the driving decisions into a continuous chase. Give the player space to accelerate after each respawn.

## Nightmare

Send a muscular white porcelain bull with cobalt scrollwork and two curled gold horns after the player. Frame the pursuit from behind the truck and ease through turns. Animate pursuit through shortcuts, including a visible entrance, sparkle dissolve and staggered return at the exit.

**Capture.** Lower the horns, scoop the truck into the air and toss it back onto the paving. Break the car at the moment of impact and allow a normal retry.

**Victory.** Open the quench sluice. Cold blue water strikes the red-hot bull, cracks its glaze and shatters the statue into a fan of white porcelain chips. Let the driver see the destruction before awarding completion. Unlock the Crazing with a themed silhouette, paintable panels and its own garage preview.

## Materials and delivery

Use cobalt blue flowers on ivory porcelain with delicate crackle glaze for the route and raised bridge and deep terracotta fired clay brick paving on the shoulders. Generate a collection cover and real gameplay thumbnails. Include the world in Randomize and write hints for the risky bridge gift and the airborne star.

Follow every integration and verification requirement in [the shared recipe](new_levels_prompt.md). On each course measure scenery, collision and hazard totals against the corresponding dinosaur course. Put at least 25% of destructibles on the road, 10% of the total in the center and multiple lethal blockers on the centerline. Provide a bypassable two-car-wide rickety-plank gift bridge with a `kiln_glaze` override. Drive every leg from rest and at speed, check both portal settings and profile startup, new sections and first contacts. Publish this collection independently after validation.
