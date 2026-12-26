# Collection performance and play checks

Use `node scripts/profile-collection.mjs aurora-relay` from the repository root. Substitute the collection slug for another of the six Nightmares.

## What the measurements cover

The browser probe ran in headless Chromium at 896 × 504 on Intel UHD Graphics with ANGLE and Direct3D 11. The two presets share a browser session. The first render includes initialization of the preset, materials and shaders. The restart repeats the same level in the same view.

The driver used steering and throttle with shortcuts enabled. The probe sampled rendering once per simulated second and six times per simulated second during portal travel and the ending. It timed physics steps individually. For each of the seven new prefab types, a separate run placed the vehicle at the model, advanced two ticks and drew the result. A stationary run triggered capture. All twelve timed drives completed and all twelve capture runs ended in a wreck.

All values are milliseconds. Render timings measure CPU time to submit the frame. GPU execution can continue afterward, so these samples cannot establish a sustained frame rate. Some runs overlapped build or validation jobs. Contact lists the larger of the slowest two-tick update and the slowest following draw. Portal, ending and capture are maxima. P95 is the 95th percentile across the sampled drive renders, including the shortcut and ending.

| Collection | Preset | Setup | First render | Restart setup | Restart draw | P95 | Contact | Portal | Ending | Capture |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Clockwork Observatory | low | 120 | 1988.8 | 141.7 | 408.5 | 5.8 | 10.1 | 4.8 | 18.8 | 3.2 |
| Clockwork Observatory | high | 113.3 | 3437.1 | 117.6 | 2266.3 | 6.5 | 5.4 | 7.7 | 17.6 | 7.3 |
| Pearlwater Reef | low | 113.9 | 2019.6 | 126.7 | 258.7 | 5.3 | 9.4 | 5.3 | 17.7 | 4 |
| Pearlwater Reef | high | 114.8 | 3402.6 | 149 | 377.8 | 7 | 5.5 | 7.6 | 21.4 | 5.1 |
| Saffron Bazaar | low | 134.1 | 2051.1 | 97.2 | 301.6 | 5.4 | 17.3 | 5.4 | 17.6 | 3.5 |
| Saffron Bazaar | high | 114.4 | 4355 | 142.4 | 144.9 | 7.2 | 5.7 | 7.8 | 16.8 | 5.7 |
| Windward Festival | low | 126.6 | 2037.7 | 97 | 291.8 | 6 | 9.3 | 5.4 | 16.7 | 4.4 |
| Windward Festival | high | 115.3 | 3836.9 | 132.7 | 134.1 | 6.7 | 7.9 | 6.9 | 20.6 | 5.6 |
| Porcelain Court | low | 145.1 | 2062.6 | 108.9 | 348.6 | 5.8 | 9.9 | 4 | 15.7 | 5.3 |
| Porcelain Court | high | 123.8 | 4174.1 | 152 | 160.2 | 8.6 | 7.4 | 7.5 | 23 | 9.8 |
| Aurora Relay | low | 163.2 | 2167.6 | 117 | 360 | 5.5 | 9.2 | 5.2 | 15.9 | 3.3 |
| Aurora Relay | high | 113.1 | 3836.1 | 119.5 | 166 | 7.7 | 7.7 | 7.9 | 18.1 | 5.6 |

## Findings

* Replacing repeated full triangle collision meshes with fixed compound profiles reduced First Light setup from 880 ms to 146 ms in development. Including nearby models in the initial draw moved their first buffer and material setup out of the first driving tick.
* A separate sequence loaded Glowcap Hollow first, then switched to all six new Nightmares. On low, the six initial level draws took 210–431 ms after the first collection. On high, the first switch to Clockwork Observatory took 2,593 ms and the next five took 269–623 ms. After setup, the first driving render took 3.3–8.6 ms on the new tracks. Cold rendering and occasional slow high-quality reloads remain the main limitations.
* The sampled update and render times for prefab contacts, portals, captures and endings stayed below 25 ms. The tests do not model every hardware configuration.

## Drive times

Seconds on the stock vehicle with one life, taking the gift bridge and airborne star, without portals. Every course also passed with shortcuts enabled. Each leg was separately tested with forward-only input from a stationary spawn and a moving start in the center. The checks are in `tests/collection-drive.test.ts`, `tests/expeditions.test.ts` and `tests/journey-spacing.test.ts`.

| Collection | Race 1 | Race 2 | Race 3 | Race 4 | Race 5 | Race 6 | Race 7 | Nightmare |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Clockwork Observatory | 59.38 | 74.33 | 89.23 | 104.32 | 119.33 | 134.13 | 149.19 | 89.11 |
| Pearlwater Reef | 59.36 | 74.33 | 89.21 | 104.33 | 119.28 | 134.18 | 149.15 | 89.13 |
| Saffron Bazaar | 59.38 | 74.29 | 89.18 | 104.28 | 119.24 | 134.20 | 149.13 | 89.17 |
| Windward Festival | 59.41 | 74.32 | 89.27 | 104.26 | 119.21 | 134.23 | 149.08 | 89.18 |
| Porcelain Court | 59.42 | 74.29 | 89.28 | 104.24 | 119.24 | 134.18 | 149.10 | 89.18 |
| Aurora Relay | 59.41 | 74.35 | 89.26 | 104.30 | 119.24 | 134.13 | 149.05 | 89.14 |
