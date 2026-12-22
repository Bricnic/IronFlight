# Moving prefab audit

A direct hit from any of the 210 listed hazards now wrecks the vehicle. These hazards appear in 133 official levels and 48 saved custom levels. The two explosion effects at the end changed only in how they render.

## Circuit Breaker

The overhead beam is `board-beam-press`. It can crush a stopped car as it comes down. The empty space below a raised press is safe. A strike leaves the press available for the next attempt.

## Scope

The placement list covers all 155 official level files, the eight original tracks and 75 saved level files in the top-level levels directory. The last column uses filenames without the extension. Each name appears once per prefab, regardless of the number of placements. A dash means no placement in that group. Procedurally generated tracks have no fixed placement list.

I checked all 229 scenery actors, moving traffic and the separate vehicle, creature and machinery systems. I kept stationary props, moving road surfaces, warning lights, collectible animations, wind and slippery terrain outside the new lethal contact rules. Existing partial-damage mechanics such as the mine moles, millipedes, piston launches and tomb arrows retain their specific effects. The carousel’s DANGER bays keep their original upward blast and hood damage. Its ordinary bays remain safe to ride. I kept bumper arenas playable and preserved timed or automatically targeted effects such as the robot’s laser, storm clouds, UFO zaps, poison and ghost drain. The swinging anchor and yellow cannonball were already lethal.

I adjusted obstacle timing in 64 official level files so the new lethal contacts leave a route through. That includes synchronizing the opposing weights in Pendulum Panic and delaying the tractor in Harvest Haul. Pursuing scenery actors now cross the roadway and clear the center lane.

## Machinery and creatures

| Prefab ID | Contact or effect | Official levels | Saved custom levels |
| --- | --- | --- | --- |
| `axe` | Swinging blade | Canyon Plunge, Dungeon, Fairground | Big2, Clone Dungeon, Dragon, Fairground-Clone, Frog, New-Level-027, New-Level-035, New-Level-037, New-Level-041, New-Level-043, Pumpkin Pass |
| `centipede-patrol` | Patrolling centipede | Firefly Hollow, Honeycomb Havoc, Insect Kingdom Dream, Lily Pad Leap, Mantis Meadow | New-Level-044 |
| `crusher-claw` | Closing claw | Machine Gauntlet | Machine Gauntlet, New-Level-002, New-Level-003, New-Level-022, New-Level-023, New-Level-025, New-Level-026, Sparkle Ice |
| `drill-tank` | Drill contact | Machine Gauntlet | Machine Gauntlet, New-Level-022, New-Level-026, New-Level-034, New-Level-035, New-Level-044, New-Level-049, Poona, Slime Jumps, Sparkle Ice |
| `ember-wyvern` | Bite | Block Party, Emberfall Causeway | New-Level-004, New-Level-023, New-Level-027, New-Level-028, New-Level-033, New-Level-048 |
| `farm-tractor` | Tractor body | Harvest Haul, Silo Summit Sprint | New-Level-001, New-Level-044, New-Level-045 |
| `hammer` | Rotating hammer | Dungeon, Fairground, Foundry Run, Hot Heels, Inferno Vault, Triple Loop | Big2, Clone Dungeon, Dragon, Fairground-Clone, Hot Heels 2, Lava Bridges, New-Level-002, New-Level-019, New-Level-022, New-Level-023, New-Level-024, New-Level-027, New-Level-028, New-Level-029, New-Level-031, New-Level-035, New-Level-045, Sharkbite Run, Sparkle Ice |
| `pterosaur` | Bite | Emberfall Causeway, Jurassic Junction | New-Level-004, New-Level-023, New-Level-027, New-Level-030, New-Level-034, New-Level-048, New-Level-050, Poona |
| `raptor` | Bite | Block Party, Emberfall Causeway, Jurassic Junction, Rock and Roll, Sharkbite Run, Spider Hollow, Tabletop Brawl, Toybox Road | New-Level-002, New-Level-004, New-Level-023, New-Level-024, New-Level-027, New-Level-028, New-Level-032, New-Level-033, New-Level-037, New-Level-043, New-Level-048, Sharkbite Run, Space carnival |
| `robot` | Stomp | Toybox Road | New-Level-004, New-Level-023, New-Level-027, New-Level-031, New-Level-037, New-Level-039, New-Level-042, New-Level-043, New-Level-044 |
| `screw-field` | Rising screw | Bogglegook, Evil Tube Run, Machine Gauntlet, Rock and Roll, Screwball Run | Machine Gauntlet, New-Level-004, New-Level-022, New-Level-023, New-Level-037, New-Level-040, Screwball Run 2, Slime Jumps |
| `spinosaurus` | Bite | Bogglegook, Chompworks, Emberfall Causeway, Jurassic Junction, Toybox Road | Chompworks, Chompworks2, Clone Chompworks, New-Level-004, New-Level-023, New-Level-026, New-Level-027, New-Level-031, New-Level-034, New-Level-037, New-Level-040, New-Level-048 |
| `window-gate` | Gate impact | Slime Surge | New-Level-026, New-Level-033, New-Level-043, New-Level-045, Sparkle Ice |

## Animated scenery and traffic

| Prefab ID | Contact or effect | Official levels | Saved custom levels |
| --- | --- | --- | --- |
| `board-beam-press` | Press | Circuit Breaker, Firewall Frenzy, Kernel Panic | — |
| `board-bit-drop-fall` | Drop | Memory Leak | — |
| `board-bit-sweep-fall` | Sweep | Memory Leak | — |
| `board-car` | Moving car | Circuit Breaker, Corrupted Sector, Digital Dimension Dream, Fatal Exception, Firewall Frenzy, Kernel Panic, Memory Leak | — |
| `board-glitch-chase` | Pursuit | Fatal Exception | — |
| `board-glitch-rise-fault` | Rising hazard | Firewall Frenzy | — |
| `board-glitch-tide-fault` | Moving wave | Firewall Frenzy | — |
| `board-spark-chase-climb` | Pursuit | Kernel Panic | — |
| `board-tile-drop-fall` | Drop | Fatal Exception | — |
| `castle-bridge-press-bypass` | Press | Drawbridge Keep | — |
| `castle-cart-sweep` | Sweep | Castle Gate Sprint | — |
| `castle-chain-pendulum` | Swing | Drawbridge Keep | — |
| `castle-dragon-chase` | Pursuit | Dragon Pass | — |
| `castle-dragon-dive` | Dive | Dragon Pass, Medieval Kingdom Dream | — |
| `castle-ember-tide-forge` | Moving wave | Dragon Pass | — |
| `castle-rock-drop` | Drop | Catapult Field | — |
| `castle-sling-pendulum-chute` | Swing | Catapult Field | — |
| `city-beam-chase` | Pursuit | Midnight Overdrive | — |
| `city-beam-press` | Press | Midnight Overdrive | — |
| `city-beam-press-signals` | Press | Laser Grid Lockdown | — |
| `city-car` | Moving car | Laser Grid Lockdown, Midnight Overdrive, Neon City Dream, Rooftop Run, Synthwave Strip | — |
| `city-sign-dive-cable` | Dive | Neon City Dream | — |
| `city-sign-pendulum-tunnel` | Swing | Synthwave Strip | — |
| `city-steam-rise` | Rising hazard | Rooftop Run | — |
| `cloud-bolt-drop` | Drop | Cloud Kingdom Dream | — |
| `cloud-bolt-impact-impact` | Impact | Thunderhead Alley | — |
| `cloud-press` | Press | Thunderhead Alley | — |
| `cloud-vortex-sweep-gust` | Sweep | Tempest Spire | — |
| `crypt-axe-pendulum` | Swing | Dungeon | — |
| `crypt-eyes-sweep-tunnel` | Sweep | Mystic Caverns | — |
| `crypt-moth-dive-arch` | Dive | Lavabridge Abyss | — |
| `crypt-moth-pendulum-arch` | Swing | Lavabridge Abyss | — |
| `crypt-spider-drop` | Drop | Spider Hollow | — |
| `crypt-spirit-sweep` | Sweep | Spooky Places Dream | — |
| `desert-beetle-chase-parade` | Pursuit | Scarab Sprint | — |
| `desert-beetle-sweep-parade` | Sweep | Scarab Sprint | — |
| `desert-beetle-tide-parade` | Moving wave | Scarab Sprint | — |
| `desert-mirror-pendulum-tunnel` | Swing | Tomb of the Sun | — |
| `desert-paw-drop-arch` | Drop | Sphinx Sprint | — |
| `desert-paw-press-arch` | Press | Sphinx Sprint | — |
| `desert-slab-press-signals` | Press | Pharaohs Freeway | — |
| `desert-step-rise` | Rising hazard | Egyptian Empire Dream | — |
| `fields-fork-press` | Press | Barnyard Dash, Silo Summit Sprint, Windmill Way | — |
| `fields-hay-sweep` | Sweep | Barnyard Dash | — |
| `fields-mill-dive` | Dive | Farm Frenzy Dream | — |
| `fields-mill-pendulum` | Swing | Farm Frenzy Dream | — |
| `fields-mill-pendulum-signals` | Swing | Windmill Way | — |
| `fields-mill-sweep-signals` | Sweep | Windmill Way | — |
| `garden-ant-chase-parade` | Pursuit | Ant Colony Assault | — |
| `garden-ant-sweep-parade` | Sweep | Ant Colony Assault | — |
| `garden-bee-chase` | Pursuit | Honeycomb Havoc | — |
| `garden-bee-dive` | Dive | Insect Kingdom Dream | — |
| `garden-claw-drop` | Drop | Mantis Meadow | — |
| `garden-claw-pendulum` | Swing | Mantis Meadow | — |
| `garden-flower-pendulum` | Swing | Insect Kingdom Dream | — |
| `garden-hose-sweep-wake` | Sweep | Backyard Blitz | — |
| `garden-mantis-sweep-chase` | Sweep | Mantis Meadow | — |
| `garden-worm-chase` | Pursuit | Firefly Hollow | — |
| `gorge-boulder-drop` | Drop | Canyon Plunge | — |
| `gorge-boulder-sweep` | Sweep | Canyon Plunge | — |
| `gorge-fin-sweep-wake` | Sweep | Sharkbite Run | — |
| `gorge-ice-rise` | Rising hazard | Sky Slide | — |
| `gorge-rock-drop` | Drop | Canyon Plunge | — |
| `gorge-rock-sweep` | Sweep | Canyon Plunge | — |
| `gorge-shark-chase` | Pursuit | Sharkbite Run | — |
| `gorge-wave-dive` | Dive | Outdoor Adventures Dream | — |
| `gorge-wave-tide` | Moving wave | Sky Slide | — |
| `jungle-rock-sweep` | Sweep | Boulder Alley | — |
| `jungle-rubble-drop-chute` | Drop | Boulder Alley | — |
| `jungle-spirit-chase` | Pursuit | Jungle Gate Run | — |
| `jungle-sun-pendulum-mirror` | Swing | Sunken Shrine | — |
| `jungle-wave-tide` | Moving wave | Sunken Shrine | — |
| `kitchen-apple-dive` | Dive | Kitchen Catastrophe Dream | — |
| `kitchen-berry-sweep` | Sweep | Blender Bend | — |
| `kitchen-door-pendulum-arch` | Swing | Kitchen Catastrophe Dream | — |
| `kitchen-faucet-press-wake` | Press | Sink or Swim | — |
| `kitchen-fire-rise-forge` | Rising hazard | Stovetop Sprint | — |
| `kitchen-fruit-drop-chute` | Drop | Blender Bend | — |
| `kitchen-pan-pendulum` | Swing | Stovetop Sprint | — |
| `kitchen-pin-sweep-jam` | Sweep | Countertop Chaos | — |
| `kitchen-plate-sweep-spiral` | Sweep | The Final Course | — |
| `kitchen-slice-tide` | Moving wave | Blender Bend | — |
| `kitchen-toast-rise-launch` | Rising hazard | Toaster Takeoff | — |
| `ocean-arm-rise` | Rising hazard | Dead Mans Cay, Kraken Wharf | — |
| `ocean-arm-sweep` | Sweep | Kraken Wharf | — |
| `ocean-fin-chase-wake` | Pursuit | Buccaneer Bay Dream | — |
| `ocean-shot-drop-impact` | Drop | Cannon Cove | — |
| `ocean-wave-tide` | Moving wave | Palm Shore Sprint | — |
| `orbit-airlock-press-tunnel` | Press | Airlock Approach | — |
| `orbit-beam-press` | Press | Reactor Core | — |
| `orbit-dish-pendulum-cable` | Swing | Space Dream | — |
| `orbit-mast-sweep` | Sweep | Space Dream | — |
| `orbit-meteor-dive` | Dive | Crater Field | — |
| `orbit-meteor-drop` | Drop | Crater Field | — |
| `orbit-meteor-impact-impact` | Impact | Meteor Storm | — |
| `orbit-meteor-rise-impact` | Rising hazard | Meteor Storm | — |
| `orbit-panel-pendulum` | Swing | Station Ring | — |
| `orbit-panel-sweep` | Sweep | Solar Array | — |
| `orbit-rocket-drop` | Drop | Docking Bay | — |
| `orbit-satellite-sweep-orbit` | Sweep | Station Ring | — |
| `orbit-shuttle-dive-landing` | Dive | Docking Bay | — |
| `orbit-ufo-chase` | Pursuit | Station Ring | — |
| `park-chair-dive-cable` | Dive | Stunt Parks Dream | — |
| `park-chair-pendulum-cable` | Swing | Stunt Parks Dream | — |
| `party-mint-press-climb` | Press | Sugar Rush Summit | — |
| `party-mint-press-signals` | Press | Peppermint Pass | — |
| `party-mint-sweep-signals` | Sweep | Peppermint Pass | — |
| `party-pop-pendulum-orbit` | Swing | Lollipop Loop | — |
| `party-pop-sweep-orbit` | Sweep | Lollipop Loop | — |
| `plant-crane-pendulum-cable` | Swing | Industrial Mayhem Dream | — |
| `plant-crate-drop` | Drop | Industrial Mayhem Dream | — |
| `plant-drill-chase-signals` | Pursuit | Machine Gauntlet | — |
| `plant-fire-rise` | Rising hazard | Volcano Loop | — |
| `plant-hammer-drop-forge` | Drop | Foundry Run | — |
| `plant-hammer-press-forge` | Press | Foundry Run | — |
| `plant-jet-dive` | Dive | Skyline Circuit | — |
| `plant-lava-tide-climb` | Moving wave | Volcano Loop | — |
| `plant-magnet-drop-yard` | Drop | Scrapyard Sweep | — |
| `plant-magnet-pendulum-yard` | Swing | Scrapyard Sweep | — |
| `plant-pour-tide` | Moving wave | Foundry Run | — |
| `plant-rope-press-dock` | Press | Shipyard | — |
| `plant-rubble-drop-chute` | Drop | Evil Tube Run | — |
| `plant-screw-rise` | Rising hazard | Machine Gauntlet | — |
| `plant-steam-rise-pulse` | Rising hazard | Amber Undertow | — |
| `plant-window-pendulum-mirror` | Swing | Slime Surge | — |
| `plant-window-sweep-mirror` | Sweep | Slime Surge | — |
| `reef-arm-rise-windows` | Rising hazard | Abyssal Descent | — |
| `reef-arm-sweep-windows` | Sweep | Abyssal Descent | — |
| `reef-bolt-press` | Press | Electric Eel Alley | — |
| `reef-clam-press-arch` | Press | Coral Causeway | — |
| `reef-clam-rise-arch` | Rising hazard | Coral Causeway | — |
| `reef-column-drop` | Drop | Sunken Palace | — |
| `reef-eel-pendulum-signals` | Swing | Electric Eel Alley | — |
| `reef-eel-sweep-signals` | Sweep | Electric Eel Alley | — |
| `reef-rubble-sweep` | Sweep | Sunken Palace | — |
| `reef-shoal-dive-trail` | Dive | Underwater Kingdom Dream | — |
| `reef-vent-rise-lift` | Rising hazard | Tidal Trench | — |
| `reef-wave-rise` | Rising hazard | Leviathan Lair | — |
| `reef-whale-dive-wake` | Dive | Leviathan Lair | — |
| `snow-bauble-chase-market` | Pursuit | Tinsel Town | — |
| `snow-bauble-sweep-market` | Sweep | Tinsel Town | — |
| `snow-boot-press-stomp` | Press | Nutcracker Run | — |
| `snow-chair-dive-cable` | Dive | Winter Wonderland Dream | — |
| `snow-chair-pendulum-cable` | Swing | Winter Wonderland Dream | — |
| `snow-gear-pendulum` | Swing | North Pole Summit | — |
| `snow-sled-dive-landing` | Dive | Sleigh Bell Sprint | — |
| `snow-sled-sweep-landing` | Sweep | Sleigh Bell Sprint | — |
| `spring-beam-press` | Press | Torii Turnpike | — |
| `spring-bell-pendulum-signals` | Swing | Torii Turnpike | — |
| `spring-drum-sweep` | Sweep | Summit Shrine Run | — |
| `spring-fish-dive-arch` | Dive | Blossom Boulevard | — |
| `spring-fish-dive-wake` | Dive | Koi Pond Crossing | — |
| `spring-fish-rise-arch` | Rising hazard | Blossom Boulevard | — |
| `spring-fish-rise-wake` | Rising hazard | Koi Pond Crossing | — |
| `spring-lamp-press-signals` | Press | Lantern Alley | — |
| `spring-wave-tide` | Moving wave | Koi Pond Crossing | — |
| `toys-brick-press-arch` | Press | Block Party | — |
| `toys-clip-press` | Press | Toybox Road | — |
| `toys-dino-chase` | Pursuit | Jurassic Junction | — |
| `toys-domino-pendulum-fall` | Swing | Toybox Adventures Dream | — |
| `toys-dragon-dive-landing` | Dive | Emberfall Causeway | — |
| `toys-key-pendulum-windup` | Swing | Toybox Road | — |
| `toys-mail-rise-bench` | Rising hazard | Screwball Run | — |
| `toys-marble-drop-chute` | Drop | Rock and Roll | — |
| `toys-marble-sweep-chute` | Sweep | Rock and Roll | — |
| `toys-tile-drop-bypass` | Drop | Jurassic Junction | — |
| `toys-tooth-rise` | Rising hazard | Bogglegook | — |
| `toys-toycar-sweep` | Sweep | Tabletop Brawl | — |
| `toys-toycar-sweep-lift` | Sweep | Chompworks | — |
| `traffic-crossing` | Moving car | Canyon Dust Run, Wild West Frontier Dream | — |
| `volcano-fire-press-forge` | Press | Ember Falls | — |
| `volcano-fire-rise-forge` | Rising hazard | Ember Falls | — |
| `volcano-flame-press-signals` | Press | Figure Eight Inferno | — |
| `volcano-flame-rise` | Rising hazard | Double Serpent | — |
| `volcano-hammer-drop-signals` | Drop | Hot Heels | — |
| `volcano-hammer-pendulum-signals` | Swing | Hot Heels | — |
| `volcano-lava-tide-windows` | Moving wave | Spiral Ascent | — |
| `volcano-plume-rise` | Rising hazard | Hot Cauldron Dream | — |
| `volcano-plume-rise-climb` | Rising hazard | Peak Danger | — |
| `volcano-spire-rise` | Rising hazard | Caldera Rim | — |
| `west-rail-press-climb` | Press | Desperado Ridge | — |
| `west-rail-press-launch` | Press | Train Crossing | — |
| `west-rock-sweep` | Sweep | Desperado Ridge | — |
| `west-rubble-drop` | Drop | Gold Mine Gauntlet | — |
| `west-train-sweep` | Sweep | Train Crossing | — |
| `west-wind-pendulum` | Swing | Desperado Ridge | — |
| `works-bell-pendulum-music` | Swing | Midnight Mechanism | — |
| `works-gear-pendulum-arc` | Swing | Clockwork Kingdom Dream | — |
| `works-gear-pendulum-bypass` | Swing | Gearshift | — |
| `works-gear-rise-bypass` | Rising hazard | Gearshift | — |
| `works-hand-dive` | Dive | Clockwork Kingdom Dream | — |
| `works-hand-pendulum-launch` | Swing | Against the Clock | — |
| `works-hand-sweep` | Sweep | Mainspring Mile | — |
| `works-hand-sweep-launch` | Sweep | Against the Clock | — |
| `works-piston-press` | Press | Piston Passage | — |
| `works-spring-rise-launch` | Rising hazard | Mainspring Mile | — |
| `works-weight-pendulum-counter` | Swing | Pendulum Panic | — |

## Performance changes

The green nitro barrel and TNT share preallocated, instanced particles and a stable light count. Their blast damage and launch heights are unchanged.

| Prefab ID | Contact or effect | Official levels | Saved custom levels |
| --- | --- | --- | --- |
| `nitro-barrel` | Explosion rendering | Against the Clock, Airlock Approach, Amethyst Drift, Ant Colony Assault, Backyard Blitz, Barnyard Dash, Blender Bend, Blossom Boulevard, Boulder Alley, Burrow Bend, Caldera Rim, Canyon Dust Run, Castle Gate Sprint, Catapult Field, Chocolate Chasm, Circuit Breaker, Claim Jumper, Clockwork Kingdom Dream, Coral Causeway, Corn Maze Chase, Corrupted Sector, Countertop Chaos, Crater Field, Desperado Ridge, Digital Dimension Dream, Docking Bay, Double Serpent, Dragon Pass, Drawbridge Keep, Dungeon, Egyptian Empire Dream, Electric Eel Alley, Ember Falls, Fairground, Farm Frenzy Dream, Fatal Exception, Figure Eight Inferno, Firefly Hollow, Firewall Frenzy, Gearshift, Gilded Fault, Gold Mine Gauntlet, Heart of the Mountain, Honeycomb Havoc, Hot Cauldron Dream, Industrial Mayhem Dream, Insect Kingdom Dream, Jungle Gate Run, Kernel Panic, Kitchen Catastrophe Dream, Koi Pond Crossing, Lantern Alley, Laser Grid Lockdown, Lavabridge Abyss, Leviathan Lair, Lily Pad Leap, Lollipop Loop, Lost Temple Expedition Dream, Magical Mines Nightmare, Mainspring Mile, Mantis Meadow, Medieval Kingdom Dream, Memory Leak, Meteor Storm, Midnight Overdrive, Mistletoe Mile, Mud Pit Run, Mystic Caverns, Neon City Dream, Outdoor Adventures Dream, Pendulum Panic, Peppermint Pass, Petal Storm Pass, Pharaohs Freeway, Piston Passage, Powder Keg, Quicksand Crossing, Reactor Core, Ring Chase, Rock and Roll, Rooftop Run, Sakura Springs Dream, Scarab Sprint, Screwball Run, Sharkbite Run, Shipyard, Silo Summit Sprint, Sink or Swim, Solar Array, Space Dream, Sphinx Sprint, Spider Hollow, Spooky Places Dream, Station Ring, Stovetop Sprint, Stunt Parks Dream, Sugar Rush Summit, Summit Shrine Run, Sunken Palace, Sunken Shrine, Synthwave Strip, Tabletop Brawl, The Final Course, The Long Drop, Tidal Trench, Tinsel Town, Toaster Takeoff, Tomb of the Sun, Torii Turnpike, Toybox Adventures Dream, Toybox Road, Train Crossing, Underwater Kingdom Dream, Volcano Loop, Wild West Frontier Dream, Windmill Way, Winter Wonderland Dream | — |
| `tnt-pile` | Explosion rendering | Against the Clock, Airlock Approach, Amethyst Drift, Ant Colony Assault, Backyard Blitz, Barnyard Dash, Blender Bend, Blossom Boulevard, Boulder Alley, Burrow Bend, Caldera Rim, Canyon Dust Run, Castle Gate Sprint, Catapult Field, Chocolate Chasm, Circuit Breaker, Claim Jumper, Clockwork Kingdom Dream, Coral Causeway, Corn Maze Chase, Corrupted Sector, Countertop Chaos, Crater Field, Desperado Ridge, Digital Dimension Dream, Docking Bay, Double Serpent, Dragon Pass, Drawbridge Keep, Dungeon, Egyptian Empire Dream, Electric Eel Alley, Ember Falls, Fairground, Farm Frenzy Dream, Fatal Exception, Figure Eight Inferno, Firefly Hollow, Firewall Frenzy, Gearshift, Gilded Fault, Gold Mine Gauntlet, Heart of the Mountain, Honeycomb Havoc, Hot Cauldron Dream, Industrial Mayhem Dream, Insect Kingdom Dream, Jungle Gate Run, Kernel Panic, Kitchen Catastrophe Dream, Koi Pond Crossing, Lantern Alley, Laser Grid Lockdown, Lavabridge Abyss, Leviathan Lair, Lily Pad Leap, Lollipop Loop, Lost Temple Expedition Dream, Magical Mines Nightmare, Mainspring Mile, Mantis Meadow, Medieval Kingdom Dream, Memory Leak, Meteor Storm, Midnight Overdrive, Mistletoe Mile, Mud Pit Run, Mystic Caverns, Neon City Dream, Outdoor Adventures Dream, Pendulum Panic, Peppermint Pass, Petal Storm Pass, Pharaohs Freeway, Piston Passage, Powder Keg, Quicksand Crossing, Reactor Core, Ring Chase, Rock and Roll, Rooftop Run, Sakura Springs Dream, Scarab Sprint, Screwball Run, Sharkbite Run, Shipyard, Silo Summit Sprint, Sink or Swim, Solar Array, Space Dream, Sphinx Sprint, Spider Hollow, Spooky Places Dream, Station Ring, Stovetop Sprint, Stunt Parks Dream, Sugar Rush Summit, Summit Shrine Run, Sunken Palace, Sunken Shrine, Sweet Celebrations Dream, Synthwave Strip, Tabletop Brawl, The Final Course, The Long Drop, Tidal Trench, Tinsel Town, Toaster Takeoff, Tomb of the Sun, Torii Turnpike, Toybox Adventures Dream, Toybox Road, Train Crossing, Underwater Kingdom Dream, Volcano Loop, Wild West Frontier Dream, Windmill Way, Winter Wonderland Dream | — |
