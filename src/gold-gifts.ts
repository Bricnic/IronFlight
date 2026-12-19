// World coordinates of the optional extra life. Triple Loop uses lane-local X.
export const goldGifts: Readonly<Record<string, readonly [number, number, number] | undefined>> = {
  // Sweet Celebrations
  "custom:birthday-cake-circuit": [-135, 1.9, 126], // Fallen candle flame
  "custom:birthday-table-loop": [247.65, 1.95, -58.4], // inside the fifth gift crusher's strike zone
  "custom:bouncy-house": [30, 15.9, 57], // Edge of the raised bounce lane
  "custom:gumdrop-meadows": [-157, 9.9, -29], // Fourth plank above the snap jaws
  "custom:lollipop-loop": [-36.5, 1.93, -64.3], // pop pendulum
  "custom:peppermint-pass": [-12.3, 1.94, -3.95], // mint press
  "custom:chocolate-chasm": [-98.68, 1.94, -19.16], // cocoa tide
  "custom:sugar-rush-summit": [-86.5, 1.94, -26.05], // mint press
  "custom:sweet-celebrations-dream": [-38.57, 5.9, 194.43], // frosting ramp TNT

  // Winter Wonderland
  "custom:tinsel-town": [-30.91, 1.9, -33.52], // bauble sweep
  "custom:mistletoe-mile": [-23.95, 1.95, 57.9], // timber press
  "custom:nutcracker-run": [-160.33, 1.95, 7.92], // ice tide
  "custom:sleigh-bell-sprint": [-143.55, 1.95, -10], // sled sweep
  "custom:north-pole-summit": [-62.5, 1.9, -41.5], // Breakable ice on the third lake
  "custom:winter-wonderland-dream": [-1.07, 1.9, 336.72], // chair dive

  // Spooky Places
  "custom:dungeon": [132.9, 1.9, -2.97], // axe pendulum
  "haunted-hollow": [-24, 1.9, -58], // Intercept the west ghost on the way to the first stone
  "custom:spider-hollow": [54.95, 1.95, 79.44], // spider drop
  "custom:mystic-caverns": [136.67, 5.27, 68.49], // eyes sweep
  "custom:firefly-grotto": [82, 8.14, 62], // Collapsing plank above the rift
  "custom:lavabridge-abyss": [-118.18, 1.9, -112.52], // moth dive
  "custom:spooky-places-dream": [-0.45, 1.95, 111.94], // spirit sweep

  // Toybox Adventures
  "custom:block-party": [3.95, 10.9, -9.5], // brick press
  "custom:toybox-road": [-12.1, 1.93, 69.88], // clip press
  "custom:tabletop-brawl": [95.74, 1.9, -101.12], // toycar sweep
  "custom:fireside-sonata": [25, 32.5, 34], // Scissors
  "custom:booster-gap": [5, 34.5, 65], // Outside of gap launch
  "custom:rock-and-roll": [136.52, 1.95, 63.45], // marble sweep
  "custom:screwball-run": [-5.25, 1.95, 265], // mail rise
  "custom:jurassic-junction": [40.51, 11.58, -42.28], // tile drop
  "custom:emberfall-causeway": [96, 16.33, -42.1], // dragon dive
  "custom:chompworks": [-37.3, 10.9, 41.35], // toycar sweep
  "custom:bogglegook": [64.4, 10.98, 211.68], // tooth rise
  "custom:toybox-adventures-dream": [5.06, 1.95, 62.49], // domino pendulum

  // Stunt Parks
  "triple-loop": [4.45, 1.9, 213], // First dragon jet
  "custom:fairground": [-205, 1.9, -140], // Inside the bumper car arena
  "custom:ring-chase": [118.5, 1.9, -60], // East ghost
  "custom:stunt-parks-dream": [-0.23, 1.95, 124.19], // chair pendulum

  // Industrial Mayhem
  "foundry-run": [21.45, 1.93, 71.3], // pour tide
  "inferno-vault": [-23.47, 1.9, 49.76], // furnace guard
  "custom:machine-gauntlet": [20.89, 10.9, -87.39], // drill chase
  "custom:amber-undertow": [-41.25, 11.9, 13.3], // steam rise
  "custom:evil-tube-run": [300.58, 10.9, -11.43], // rubble drop
  "custom:slime-surge": [9, 10.9, 41], // Crater jump beside the landing wall
  "custom:volcano-loop": [78.28, 1.9, 91.48], // fire rise
  "skyline-circuit": [74.53, 1.93, 42.08], // jet dive
  "scrapyard-sweep": [51.36, 1.9, 5.29], // magnet pendulum
  "custom:shipyard": [-56.86, 1.94, 117.76], // rope press
  "custom:industrial-mayhem-dream": [-6.31, 1.95, 61.69], // crane pendulum

  // Outdoor Adventures
  "canyon-plunge": [-5.25, 23.92, 759.8], // rock drop
  "sky-slide": [65.25, 44.2, 773.6], // ice rise
  "custom:sharkbite-run": [8.5, 1.93, 48.23], // shark chase
  "custom:outdoor-adventures-dream": [50.03, 1.9, 367.5], // wave dive

  // Space
  "custom:airlock-approach": [3.95, 1.95, 40.9], // airlock press
  "custom:station-ring": [-29.73, 1.95, 167.05], // ufo chase
  "custom:solar-array": [6.3, 1.95, 48.1], // panel guard
  "custom:reactor-core": [-25.43, 1.95, 208.28], // beam press
  "custom:docking-bay": [5.25, 1.95, 76.3], // rocket drop
  "custom:crater-field": [-5.25, 1.95, 34], // meteor drop
  "custom:meteor-storm": [86.05, 1.9, 200.03], // meteor rise
  "custom:space-dream": [-10.74, 1.9, 96.43], // dish pendulum

  // Hot Cauldron
  "custom:hot-heels": [-4.5, 5.92, 50], // Left edge of first uphill burner
  "custom:peak-danger": [23.3, 88.15, 218], // Mountainside over lava
  "custom:figure-eight-inferno": [67.77, 1.93, 35.71], // flame press
  "custom:double-serpent": [5.01, 1.93, 23.63], // flame rise
  "custom:spiral-ascent": [-28, 26.9, -44], // Inside lip of the spiral
  "custom:caldera-rim": [-11.89, 1.93, -56.48], // spire guard
  "custom:ember-falls": [-127.52, 1.93, -3.29], // fire press
  "custom:hot-cauldron-dream": [-1.82, 1.93, 42.59], // plume rise

  // Lost Temple Expedition
  "custom:jungle-gate-run": [-3.32, 1.95, 142.2], // spirit chase
  "custom:boulder-alley": [2.42, 1.95, 166.33], // rubble drop
  "custom:quicksand-crossing": [6.45, 1.95, 62], // sand tide
  "custom:sunken-shrine": [103.61, 1.95, 153.54], // wave tide
  "custom:lost-temple-expedition-dream": [-20, 1.9, 211], // Boulder runout

  // Wild West Frontier
  "custom:canyon-dust-run": [7.07, 1.95, 47.91], // crossing
  "custom:gold-mine-gauntlet": [63.65, 1.95, 164.71], // rubble drop
  "custom:train-crossing": [3.95, 1.95, 174.4], // rail press
  "custom:desperado-ridge": [-3.95, 1.95, 207.9], // rail press
  "custom:wild-west-frontier-dream": [5.33, 1.95, 63.01], // crossing

  // Buccaneer Bay
  "custom:palm-shore-sprint": [-5.23, 1.95, 141.56], // wave tide
  "custom:cannon-cove": [9.96, 1.95, 166.09], // shot drop
  "custom:kraken-wharf": [5.25, 1.95, 55.1], // arm rise
  "custom:dead-mans-cay": [68, 1.95, 153.55], // Plank edge beside the first kraken
  "custom:buccaneer-bay-dream": [2.93, 1.95, 69.65], // fin chase

  // Cloud Kingdom
  "custom:cirrus-sprint": [-6.4, 1.95, 118], // Cloud edge
  "custom:rainbow-span": [12.3, 1.95, 133], // Outside edge of rainbow bridge
  "custom:thunderhead-alley": [-3, 1.95, 172.93], // cloud press
  "custom:tempest-spire": [96.15, 1.95, 166.37], // wind tide
  "custom:cloud-kingdom-dream": [9.6, 1.95, 332.77], // bolt drop

  // Medieval Kingdom
  "custom:castle-gate-sprint": [7.49, 1.95, 47.48], // cart sweep
  "custom:catapult-field": [6.71, 1.95, 164.84], // sling pendulum
  "custom:dragon-pass": [-4.51, 1.95, 182.31], // ember tide
  "custom:drawbridge-keep": [-3.95, 1.95, 69.2], // bridge press
  "custom:medieval-kingdom-dream": [-1.07, 1.9, 336.72], // dragon dive

  // Neon City
  "custom:synthwave-strip": [-4.62, 1.95, 48.43], // sign pendulum
  "custom:laser-grid-lockdown": [-5.75, 1.95, 169.15], // beam press
  "custom:rooftop-run": [90.15, 1.95, 153.48], // wind tide
  "custom:midnight-overdrive": [4.45, 1.95, 69.2], // beam chase
  "custom:neon-city-dream": [9.52, 1.9, 331.03], // sign dive

  // Sakura Springs
  "custom:blossom-boulevard": [5.25, 1.95, 41.1], // fish rise
  "custom:torii-turnpike": [81.76, 1.95, 155.82], // beam press
  "custom:koi-pond-crossing": [-84.25, 1.95, 157.81], // fish rise
  "custom:lantern-alley": [-25.8, 1.95, 160.11], // lamp press
  "custom:petal-storm-pass": [-33.76, 1.95, 144.65], // wind tide
  "custom:summit-shrine-run": [-6.45, 1.95, 41], // drum sweep
  "custom:sakura-springs-dream": [4, 1.95, 250], // koi

  // Farm Frenzy
  "custom:barnyard-dash": [41.01, 1.95, 195.97], // hay guard
  "custom:corn-maze-chase": [8.65, 1.9, 60], // Windmill sweep
  "custom:mud-pit-run": [-6.45, 1.95, 31.3], // mud tide
  "custom:windmill-way": [-32.56, 1.95, 141.62], // fork press
  "custom:harvest-haul": [4, 1.95, 110], // pitchfork
  "custom:silo-summit-sprint": [-4.2, 1.95, 50.7], // fork press
  "custom:farm-frenzy-dream": [-11.52, 1.9, 125.93], // mill pendulum

  // Underwater Kingdom
  "custom:coral-causeway": [3.75, 1.95, 34.16], // clam press
  "custom:electric-eel-alley": [-61.3, 1.95, 156.86], // bolt press
  "custom:sunken-palace": [5.25, 1.95, 55.1], // column drop
  "custom:tidal-trench": [-27.35, 1.95, 160.46], // vent rise
  "custom:abyssal-descent": [5.2, 7.3, 69.2], // Jump at the sweeping arm
  "custom:leviathan-lair": [32.36, 1.95, 140.27], // wave rise
  "custom:underwater-kingdom-dream": [8.51, 1.9, 352.26], // shoal dive

  // Insect Kingdom
  "custom:backyard-blitz": [-1.19, 1.95, 49.82], // hose sweep
  "custom:ant-colony-assault": [9.54, 1.9, 61.72], // ant sweep
  "custom:lily-pad-leap": [4, 1.9, 70], // centipede
  "custom:honeycomb-havoc": [17.6, 1.95, 129.54], // honey tide
  "custom:mantis-meadow": [-22.46, 1.95, 147.12], // mantis sweep
  "custom:firefly-hollow": [-37.35, 1.95, 154.3], // worm chase
  "custom:insect-kingdom-dream": [38.29, 1.95, 359.8], // bee dive

  // Clockwork Kingdom
  "custom:gearshift": [14.06, 1.9, 58.33], // gear rise
  "custom:pendulum-panic": [53.38, 1.95, 167.13], // weight pendulum
  "custom:piston-passage": [98.76, 1.95, 153.84], // oil tide
  "custom:against-the-clock": [36.65, 1.95, 146.64], // hand sweep
  "custom:midnight-mechanism": [-5.1, 6.5, 62.2], // Bell jump over the gap
  "custom:mainspring-mile": [-33.18, 1.95, 171.04], // spring rise
  "custom:clockwork-kingdom-dream": [4.03, 1.95, 71.17], // gear pendulum

  // Kitchen Catastrophe
  "custom:countertop-chaos": [13.62, 1.9, 148.56], // pin sweep
  "custom:blender-bend": [-105.3, 1.9, 143.33], // fruit drop
  "custom:sink-or-swim": [-85.68, 1.95, 164.25], // faucet press
  "custom:toaster-takeoff": [14.71, 1.9, 67.56], // toast rise
  "custom:stovetop-sprint": [-20.5, 1.9, 140.89], // pan pendulum
  "custom:the-final-course": [-45.13, 1.9, 121.85], // plate guard
  "custom:kitchen-catastrophe-dream": [-11.04, 1.9, 96.4], // apple dive

  // Digital Dimension
  "custom:circuit-breaker": [-13.16, 1.9, 59.12], // beam press
  "custom:memory-leak": [-81.87, 1.9, 145.74], // bit sweep
  "custom:firewall-frenzy": [-56.81, 1.95, 140.94], // beam press
  "custom:corrupted-sector": [-7.95, 1.95, 39.27], // rack guard
  "custom:fatal-exception": [-37.55, 1.95, 159.02], // glitch chase
  "custom:kernel-panic": [-3.97, 1.95, 62.03], // spark chase
  "custom:digital-dimension-dream": [17, 1.9, 318], // Inside the glitch mortar blast, clear of the fence

  // Egyptian Empire
  "custom:pharaohs-freeway": [-7.76, 1.95, 147.97], // slab press
  "custom:scarab-sprint": [49.14, 1.95, 167.46], // beetle chase
  "custom:pyramid-panic": [-37.1, 1.9, 87], // Half a truck length short of waking the first mummy
  "custom:curse-of-anubis": [-40.1, 1.9, 27], // First mummy hall
  "custom:tomb-of-the-sun": [31.44, 1.95, 179.22], // mirror pendulum
  "custom:sphinx-sprint": [44.71, 1.95, 129.01], // paw drop
  "custom:egyptian-empire-dream": [-1.92, 1.95, 83.83], // step rise

  // Magical Mines
  "custom:claim-jumper": [402, -0.15, 548.02], // low-hazard-18--10-6
  "custom:gilded-fault": [-1019.45, -59.5, 445.58], // low-hazard-35--10-6
  "custom:burrow-bend": [1224.3, -54.04, 512.08], // low-hazard-46--10-6
  "custom:amethyst-drift": [-726.1, -57.39, 1380.55], // nitro-barrel-17
  "custom:powder-keg": [-972.76, -82.21, 1617.97], // tnt-pile-20
  "custom:the-long-drop": [1570.53, -80.05, 1388.65], // nitro-barrel-20
  "custom:heart-of-the-mountain": [-9.69, -109.97, 1784.14], // low-hazard-92--10-0
  "custom:magical-mines-nightmare": [238.02, -56.92, 1506.13], // low-hazard-42--10-6
};
