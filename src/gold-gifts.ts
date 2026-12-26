// World coordinates of the optional extra life. Triple Loop uses lane-local X.
export const goldGifts: Readonly<Record<string, readonly [number, number, number] | undefined>> = {
  // Sweet Celebrations
  "custom:birthday-cake-circuit": [-135, 1.9, 126], // Fallen candle flame
  "custom:birthday-table-loop": [247.65, 1.95, -58.4], // inside the fifth gift crusher's strike zone
  "custom:bouncy-house": [30, 15.9, 57], // Edge of the raised bounce lane
  "custom:gumdrop-meadows": [-157, 9.9, -29], // Fourth plank above the snap jaws
  "custom:lollipop-loop": [38.054, 1.9, -24.17], // Narrow blast lane
  "custom:peppermint-pass": [-21.5, 8.9, 26], // Plank bridge over explosives
  "custom:chocolate-chasm": [-45.892, 1.9, -22.109], // Narrow blast lane
  "custom:sugar-rush-summit": [-84.2, 1.9, -56], // Staggered nitro chicane
  "custom:sweet-celebrations-dream": [-38.57, 5.9, 194.43], // frosting ramp TNT

  // Winter Wonderland
  "custom:tinsel-town": [-173.5, 7.4, -34], // Jump onto the lone plank
  "custom:mistletoe-mile": [-226.961, 1.9, -82.1], // Narrow blast lane
  "custom:nutcracker-run": [-160.33, 1.95, 7.92], // ice tide
  "custom:sleigh-bell-sprint": [-143.55, 1.95, -10], // sled sweep
  "custom:north-pole-summit": [-62.5, 1.9, -41.5], // Breakable ice on the third lake
  "custom:winter-wonderland-dream": [-31.697, 1.9, 259.349], // Narrow blast lane

  // Spooky Places
  "custom:dungeon": [-66, 1.9, -195], // Narrow blast lane
  "haunted-hollow": [-46, 1.9, -95], // Timed crossing by the starting fence
  "custom:spider-hollow": [14.803, 1.9, 68.9], // Staggered nitro chicane
  "custom:mystic-caverns": [36.399, 1.9, -41.099], // Staggered nitro chicane
  "custom:firefly-grotto": [82, 8.14, 62], // Collapsing plank above the rift
  "custom:lavabridge-abyss": [-129.377, 1.9, -102.308], // Narrow blast lane
  "custom:spooky-places-dream": [21, 1.9, 15.3], // Staggered nitro chicane

  // Toybox Adventures
  "custom:block-party": [3.95, 10.9, -9.5], // brick press
  "custom:toybox-road": [-4.666, 1.9, 39.365], // Staggered nitro chicane
  "custom:tabletop-brawl": [82.388, 7.4, -131.537], // Jump onto the lone plank
  "custom:fireside-sonata": [25, 32.5, 34], // Scissors
  "custom:booster-gap": [5, 34.5, 65], // Outside of gap launch
  "custom:rock-and-roll": [52.049, 8.9, 20.799], // Plank bridge over explosives
  "custom:screwball-run": [38, 7.4, 220], // Jump onto the lone plank
  "custom:jurassic-junction": [40.51, 11.58, -42.28], // tile drop
  "custom:emberfall-causeway": [96, 16.33, -42.1], // dragon dive
  "custom:chompworks": [-37.3, 10.9, 41.35], // toycar sweep
  "custom:bogglegook": [64.4, 10.98, 211.68], // tooth rise
  "custom:toybox-adventures-dream": [-21, 7.4, 29.3], // Jump onto the lone plank

  // Stunt Parks
  "triple-loop": [4.45, 1.9, 213], // First dragon jet
  "custom:fairground": [-215.169, 7.4, -20.599], // Jump onto the lone plank
  "custom:ring-chase": [101.671, 1.9, -88.424], // Narrow blast lane
  "custom:stunt-parks-dream": [-25.326, 1.9, 89.703], // Narrow blast lane

  // Industrial Mayhem
  "foundry-run": [21.45, 1.93, 71.3], // pour tide
  "inferno-vault": [-23.47, 1.9, 49.76], // furnace guard
  "custom:machine-gauntlet": [20.89, 10.9, -87.39], // drill chase
  "custom:amber-undertow": [-41.25, 11.9, 13.3], // steam rise
  "custom:evil-tube-run": [300.58, 10.9, -11.43], // rubble drop
  "custom:slime-surge": [9, 10.9, 41], // Crater jump beside the landing wall
  "custom:volcano-loop": [86.576, 1.9, 105.05], // Narrow blast lane
  "skyline-circuit": [74.53, 1.93, 42.08], // jet dive
  "scrapyard-sweep": [51.36, 1.9, 5.29], // magnet pendulum
  "custom:shipyard": [37, 1.9, 139], // Narrow blast lane
  "custom:industrial-mayhem-dream": [21, 8.9, 22.2], // Plank bridge over explosives

  // Outdoor Adventures
  "canyon-plunge": [6.8, 23.92, 759.8], // Timed crossing before the gorge
  "sky-slide": [65.25, 44.2, 773.6], // ice rise
  "custom:sharkbite-run": [4.682, 1.9, 22.177], // Narrow blast lane
  "custom:stormfall-canyon": [66, 16.4, 41], // Nitro alley at the first fork
  "custom:outdoor-adventures-dream": [62.492, 1.9, 413.093], // Narrow blast lane

  // Space
  "custom:airlock-approach": [21, 1.9, 1.2], // Staggered nitro chicane
  "custom:station-ring": [-41.745, 7.4, 178.442], // Jump onto the lone plank
  "custom:solar-array": [-21, 1.9, 15.3], // Narrow blast lane
  "custom:reactor-core": [44, 1.9, 184], // Staggered nitro chicane
  "custom:docking-bay": [-29.126, 1.9, 116.407], // Narrow blast lane
  "custom:crater-field": [21, 1.9, 1.2], // Staggered nitro chicane
  "custom:meteor-storm": [46.383, 7.4, 205.568], // Jump onto the lone plank
  "custom:space-dream": [21.837, 1.9, 149.566], // Narrow blast lane

  // Hot Cauldron
  "custom:hot-heels": [-4.5, 5.92, 50], // Left edge of first uphill burner
  "custom:peak-danger": [23.3, 88.15, 218], // Mountainside over lava
  "custom:figure-eight-inferno": [85, 1.9, 66], // Staggered nitro chicane
  "custom:double-serpent": [12.541, 7.4, -22.914], // Jump onto the lone plank
  "custom:spiral-ascent": [-28, 26.9, -44], // Inside lip of the spiral
  "custom:caldera-rim": [-15.017, 8.9, -83.468], // Plank bridge over explosives
  "custom:ember-falls": [-137.259, 1.9, -37.831], // Narrow blast lane
  "custom:hot-cauldron-dream": [29.985, 1.9, -1.473], // Staggered nitro chicane

  // Lost Temple Expedition
  "custom:jungle-gate-run": [-70.8, 7.4, 169], // Jump onto the lone plank
  "custom:boulder-alley": [21, 1.9, 1.2], // Narrow blast lane
  "custom:quicksand-crossing": [-26, 8.9, 36.4], // Plank bridge over explosives
  "custom:sunken-shrine": [196.38, 1.9, 202.563], // Narrow blast lane
  "custom:lost-temple-expedition-dream": [21.937, 1.9, 149.566], // Staggered nitro chicane

  // Wild West Frontier
  "custom:canyon-dust-run": [21, 7.4, 8.3], // Jump onto the lone plank
  "custom:gold-mine-gauntlet": [60.104, 1.9, 180.247], // Narrow blast lane
  "custom:train-crossing": [21, 8.9, 176.9], // Plank bridge over explosives
  "custom:desperado-ridge": [-33.967, 1.9, 235.345], // Narrow blast lane
  "custom:wild-west-frontier-dream": [21, 1.9, 29.4], // Staggered nitro chicane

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
  "custom:castle-gate-sprint": [-21, 7.4, 8.3], // Jump onto the lone plank
  "custom:catapult-field": [-23.057, 1.9, 119.353], // Narrow blast lane
  "custom:dragon-pass": [22.674, 8.9, 176.359], // Plank bridge over explosives
  "custom:drawbridge-keep": [21, 1.9, 36.4], // Narrow blast lane
  "custom:medieval-kingdom-dream": [2.156, 1.9, 360.931], // Staggered nitro chicane

  // Neon City
  "custom:synthwave-strip": [21, 7.4, 8.3], // Jump onto the lone plank
  "custom:laser-grid-lockdown": [20.136, 1.9, 175.067], // Narrow blast lane
  "custom:rooftop-run": [92.827, 8.9, 127.901], // Plank bridge over explosives
  "custom:midnight-overdrive": [-21, 1.9, 1.2], // Narrow blast lane
  "custom:neon-city-dream": [62.667, 1.9, 412.913], // Staggered nitro chicane

  // Sakura Springs
  "custom:blossom-boulevard": [26, 7.4, 15.3], // Jump onto the lone plank
  "custom:torii-turnpike": [151.174, 1.9, 145.799], // Narrow blast lane
  "custom:koi-pond-crossing": [-25.487, 8.9, 105.692], // Plank bridge over explosives
  "custom:lantern-alley": [-2.918, 1.9, 138.357], // Narrow blast lane
  "custom:petal-storm-pass": [0.391, 1.9, 184.535], // Staggered nitro chicane
  "custom:summit-shrine-run": [26, 7.4, 15.3], // Jump onto the lone plank
  "custom:sakura-springs-dream": [-18.18, 1.9, 222.363], // Narrow blast lane

  // Farm Frenzy
  "custom:barnyard-dash": [34.892, 8.9, 35.642], // Plank bridge over explosives
  "custom:corn-maze-chase": [-29.498, 1.9, 117.201], // Narrow blast lane
  "custom:mud-pit-run": [21, 1.9, 13.3], // Staggered nitro chicane
  "custom:windmill-way": [-43.94, 7.4, 123.918], // Jump onto the lone plank
  "custom:harvest-haul": [4, 1.95, 110], // pitchfork
  "custom:silo-summit-sprint": [-31.867, 8.9, 41.307], // Plank bridge over explosives
  "custom:farm-frenzy-dream": [20.137, 1.9, 142.766], // Narrow blast lane

  // Underwater Kingdom
  "custom:coral-causeway": [-26, 1.9, 15.3], // Staggered nitro chicane
  "custom:electric-eel-alley": [13.414, 7.4, 135.11], // Jump onto the lone plank
  "custom:sunken-palace": [-21, 1.9, 15.3], // Narrow blast lane
  "custom:tidal-trench": [-44.793, 8.9, 123.444], // Plank bridge over explosives
  "custom:abyssal-descent": [5.2, 7.3, 69.2], // Jump at the sweeping arm
  "custom:leviathan-lair": [61.1, 1.9, 178.5], // Staggered nitro chicane
  "custom:underwater-kingdom-dream": [63.537, 7.4, 413.838], // Jump onto the lone plank

  // Insect Kingdom
  "custom:backyard-blitz": [34.802, 1.9, 35.456], // Narrow blast lane
  "custom:ant-colony-assault": [23.787, 8.9, 65.244], // Plank bridge over explosives
  "custom:lily-pad-leap": [21, 1.9, 15.3], // Narrow blast lane
  "custom:honeycomb-havoc": [-29.482, 1.9, 50.643], // Staggered nitro chicane
  "custom:mantis-meadow": [-4.1, 7.4, 182.9], // Jump onto the lone plank
  "custom:firefly-hollow": [-61.1, 1.9, 178.5], // Narrow blast lane
  "custom:insect-kingdom-dream": [48.271, 8.9, 425.655], // Plank bridge over explosives

  // Clockwork Kingdom
  "custom:gearshift": [-26, 1.9, 8.3], // Narrow blast lane
  "custom:pendulum-panic": [30.589, 1.9, 118.532], // Staggered nitro chicane
  "custom:piston-passage": [156.645, 7.4, 158.531], // Jump onto the lone plank
  "custom:against-the-clock": [52.557, 1.9, 130.056], // Narrow blast lane
  "custom:midnight-mechanism": [-5.1, 6.5, 62.2], // Bell jump over the gap
  "custom:mainspring-mile": [-61.1, 1.9, 178.5], // Narrow blast lane
  "custom:clockwork-kingdom-dream": [17.229, 1.9, 88.278], // Staggered nitro chicane

  // Kitchen Catastrophe
  "custom:countertop-chaos": [31.853, 1.9, 153.53], // Narrow blast lane
  "custom:blender-bend": [19.747, 8.9, 122.396], // Plank bridge over explosives
  "custom:sink-or-swim": [-145.534, 1.9, 162.243], // Narrow blast lane
  "custom:toaster-takeoff": [28.553, 1.9, 75.151], // Staggered nitro chicane
  "custom:stovetop-sprint": [-56.1, 7.4, 182.9], // Jump onto the lone plank
  "custom:the-final-course": [-21.237, 1.9, 151.835], // Narrow blast lane
  "custom:kitchen-catastrophe-dream": [26, 8.9, 22.4], // Plank bridge over explosives

  // Digital Dimension
  "custom:circuit-breaker": [26, 1.9, 15.3], // Narrow blast lane
  "custom:memory-leak": [13.619, 1.9, 134.788], // Staggered nitro chicane
  "custom:firewall-frenzy": [-7.276, 7.4, 154.143], // Jump onto the lone plank
  "custom:corrupted-sector": [-21, 1.9, 15.3], // Narrow blast lane
  "custom:fatal-exception": [5.89, 8.9, 176.741], // Plank bridge over explosives
  "custom:kernel-panic": [12.178, 1.9, 124.303], // Narrow blast lane
  "custom:digital-dimension-dream": [63.437, 1.9, 413.938], // Staggered nitro chicane

  // Egyptian Empire
  "custom:pharaohs-freeway": [-26, 7.4, 15.3], // Jump onto the lone plank
  "custom:scarab-sprint": [-13.619, 1.9, 134.788], // Narrow blast lane
  "custom:pyramid-panic": [-37.1, 1.9, 87], // Half a truck length short of waking the first mummy
  "custom:curse-of-anubis": [-40.1, 1.9, 27], // First mummy hall
  "custom:tomb-of-the-sun": [-0.657, 1.9, 188.794], // Staggered nitro chicane
  "custom:sphinx-sprint": [21.449, 7.4, 140.553], // Jump onto the lone plank
  "custom:egyptian-empire-dream": [-17.229, 1.9, 88.278], // Narrow blast lane

  // Magical Mines
  "custom:claim-jumper": [402, -0.15, 548.02], // low-hazard-18--10-6
  "custom:gilded-fault": [-1019.45, -59.5, 445.58], // low-hazard-35--10-6
  "custom:burrow-bend": [1224.3, -54.04, 512.08], // low-hazard-46--10-6
  "custom:amethyst-drift": [-726.1, -57.39, 1380.55], // nitro-barrel-17
  "custom:powder-keg": [-972.76, -82.21, 1617.97], // tnt-pile-20
  "custom:the-long-drop": [1570.53, -80.05, 1388.65], // nitro-barrel-20
  "custom:heart-of-the-mountain": [-9.69, -109.97, 1784.14], // low-hazard-92--10-0
  "custom:magical-mines-nightmare": [238.02, -56.92, 1506.13], // low-hazard-42--10-6
  // New journeys
  "custom:first-edition": [105.623095,8.9,822.218038],
  "custom:sounding-line": [43.763406,1.9,1128.208768],
  "custom:the-red-thread": [872.680069,-4.1,-87.432097],
  "custom:whale-in-the-margin": [-457.163325,-7.1,2458.315543],
  "custom:cut-along-the-coast": [775.533033,1.9,211.254732],
  "custom:binding-straits": [-1015.998764,1.9,2990.540252],
  "custom:lantern-room": [2812.820164,1.9,-471.788311],
  "custom:paperbound-seas-dream": [-288.765933,11.9,1415.516602],
  "custom:puddle-jumper": [-422.313281,11.9,718.405646],
  "custom:right-of-way": [-53.19617,11.9,1108.951587],
  "custom:the-long-tail": [1464.927139,1.9,-68.054957],
  "custom:floodplain-shuffle": [904.79193,1.9,1932.964658],
  "custom:walking-thunder": [-1125.367422,11.9,1173.75991],
  "custom:the-falling-forest": [1259.481861,11.9,1097.363989],
  "custom:crown-of-the-mesa": [2970.834557,-18.1,2667.647468],
  "custom:thunderfoot-valley-nightmare": [1142.99513,1.9,1057.32595],
  "custom:last-departure": [415.95556,1.9,697.939242],
  "custom:across-the-aisle": [117.203597,1.9,1127.692944],
  "custom:smoke-on-the-pass": [-265.575933,11.9,1919.710319],
  "custom:double-booking": [285.443184,1.9,2266.871703],
  "custom:turntable-waltz": [1061.029876,1.9,183.871999],
  "custom:night-mail": [805.113651,-8.1,3463.681865],
  "custom:three-trains-to-twelve": [1661.431473,21.9,312.113958],
  "custom:midnight-switchyard-nightmare": [-120.828344,1.9,1499.253089],
  "custom:sound-check": [184.155452,1.9,489.691474],
  "custom:velvet-rope": [-615.138561,1.9,465.616138],
  "custom:split-measure": [19.946034,1.9,1275.098601],
  "custom:horn-section": [-55.731287,8.9,1154.274839],
  "custom:counterpoint": [-83.106783,8.9,1938.761875],
  "custom:the-conductor": [314.417204,-4.1,2014.811053],
  "custom:standing-ovation": [1087.28042,2.9,1277.59801],
  "custom:brass-crescendo-dream": [-91.173057,1.9,897.608794],
  "custom:little-lanterns": [-176.14554,1.9,484.542594],
  "custom:dew-point": [273.00633,1.9,468.99265],
  "custom:feeding-time": [-180.628049,1.9,520.857065],
  "custom:spore-drift": [284.183344,1.9,384.788622],
  "custom:canopy-run": [211.580596,1.9,502.434817],
  "custom:the-drowned-garden": [-269.696744,1.9,422.402743],
  "custom:under-the-gills": [141.493474,1.9,514.605613],
  "custom:glowcap-hollow-nightmare": [553.284812,1.9,1100.534023],
  "custom:first-take": [276.729262,1.9,447.224902],
  "custom:false-fronts": [-338.670423,1.9,745.148012],
  "custom:dolly-zoom": [597.999057,1.9,480.966669],
  "custom:cut-to-black": [-189.011512,1.9,910.582589],
  "custom:stunt-double": [-547.202482,1.9,623.826984],
  "custom:backlot-chase": [176.573187,1.9,841.226768],
  "custom:one-long-take": [-685.733588,1.9,455.351011],
  "custom:silver-screen-studios-dream": [181.544156,1.9,473.33621],
  "custom:first-light": [200.946008,5.1,478.939138],
  "custom:epicycle": [-426.801175,5.1,742.168766],
  "custom:moon-dial": [702.41913,5.1,940.829543],
  "custom:inclined-orbit": [859.395443,2.1,1095.376071],
  "custom:gilded-meridian": [-792.195585,5.1,947.31956],
  "custom:parallax-pass": [2010.428314,-0.9,640.465496],
  "custom:last-transit": [-890.003652,8.1,1425.60757],
  "custom:clockwork-observatory-nightmare": [-291.443938,2.1,921.013577],
  "custom:coral-nursery": [218.957277,5.1,459.344291],
  "custom:clam-alley": [-252.567003,5.1,381.217662],
  "custom:pearl-diver": [307.379303,5.1,351.902276],
  "custom:brine-channel": [-211.497836,5.1,439.458693],
  "custom:sunken-promenade": [298.609383,5.1,341.446721],
  "custom:the-glass-shoal": [-238.547188,5.1,425.001049],
  "custom:twilight-trench": [288.909306,5.1,360.153018],
  "custom:pearlwater-reef-nightmare": [915.707519,2.1,804.881449],
  "custom:cardamom-lane": [-228.286291,5.1,470.457879],
  "custom:tassel-turn": [615.7708,5.1,629.887998],
  "custom:the-copper-kilns": [-580.035446,2.1,515.868125],
  "custom:carpet-caravan": [712.885447,5.1,295.352313],
  "custom:silk-exchange": [333.224731,2.1,876.082953],
  "custom:cinnamon-ridge": [446.271134,5.1,729.611994],
  "custom:the-amber-gate": [-442.926241,5.1,721.723399],
  "custom:saffron-bazaar-nightmare": [-177.702266,5.1,507.308627],
  "custom:opening-parade": [-230.457559,5.1,457.669782],
  "custom:string-theory": [304.800743,5.1,358.023316],
  "custom:dancing-tails": [27.144125,8.1,1126.082259],
  "custom:the-red-spool": [-471.890094,5.1,1283.908693],
  "custom:bamboo-bluff": [606.961003,5.1,1156.046258],
  "custom:wind-ladder": [956.945284,5.1,259.993207],
  "custom:cloud-pavilion": [618.707579,5.1,1047.536976],
  "custom:windward-festival-nightmare": [290.586899,5.1,890.14458],
  "custom:biscuit-fire": [264.538314,5.1,422.647193],
  "custom:slipstream-court": [-265.157374,2.1,892.095375],
  "custom:celadon-steps": [253.665478,5.1,390.464177],
  "custom:teacup-terrace": [-951.180742,2.1,1221.425041],
  "custom:willow-pattern": [-972.832566,5.1,1098.957188],
  "custom:cobalt-cascade": [45.43161,5.1,1467.764075],
  "custom:grand-exhibition": [-1252.828223,5.1,351.018803],
  "custom:porcelain-court-nightmare": [-908.803871,5.1,6.588547],
  "custom:carrier-wave": [-284.882189,5.1,335.453261],
  "custom:blue-static": [226.429398,5.1,478.061518],
  "custom:the-long-night": [-471.174139,5.1,702.105024],
  "custom:signal-drift": [157.870379,2.1,552.736129],
  "custom:frozen-array": [1176.47655,5.1,914.722236],
  "custom:solar-flare": [-1832.599495,5.1,96.551236],
  "custom:polar-reversal": [148.846827,2.1,1918.195044],
  "custom:aurora-relay-nightmare": [299.170619,5.1,398.069306],
};
