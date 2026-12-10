# The Kingdoms development handoff

On Windows, double-click **Start The Kingdoms.bat** in the extracted game folder. The launcher opens War Camp and supports both the source checkout and the packaged build. [How to start](../how%20to%20start.txt)

The final completion masterplan remains the project scope. From a terminal, run the game with `npm start` and open `http://127.0.0.1:5173/`. The repository is `FahmiGF/The-Kingdoms`.

| Phase | Status | Evidence |
| --- | --- | --- |
| 1. Camera and tactical HUD | Gate passed | `67ca975`. The browser test covers strategic zoom, HUD height and the QWERTY command card. |
| 2. Pathfinding and call-ins | Gate passed | `2206edc`. The simulation test sends 64 units through a two-tile gate and checks wall containment, counters, veterancy and both call-ins. |
| 3. Tech, Eurekas and Dynasty | Gate passed | `3099507`. Browser checks cover the Hero bar, an action-triggered Eureka and inherited traits. |
| 4. Diplomacy and Renown | Gate passed | `8500e09`. Browser checks cover offer math, broken-pact Reliability and revealed Hidden Agendas. |
| 5. Blender and ArtDef | Gate passed | `9daed1c`. Blender MCP exported 117 Realm models and 36 animated rigs. Atlas, silhouette, LOD, browser recolor and production-build checks passed. |
| 6. Aethelgard campaign and cinematics | Gate passed | `4078d8a`. All five Act bosses, Mythic Hero arrivals and milestone boss entrances passed browser checks. The simulation suite covers all three endings, saves, succession and Malakor’s three phases. |
| 7. Weather, rubble, maps and replays | Gate passed in `9f2c93e` | `tests/world-depth.js` checks combat modifiers and rubble physics. `tests/browser-map-editor.py` covers authoring, export/import, a timed boss and save recovery across four modes. `tests/browser-replay.py` covers a recorded battlefield order, rewind, pause, fog, hero tracking, import and export. |
| 8. Multiplayer and production release | Local and hosted release checks passed | Four WebSocket clients reached identical final state after 30 wall-clock minutes. Packaged browser, production build, cosmetic store and hardware performance checks passed. Hosted CI results are available in [Release checks](https://github.com/FahmiGF/The-Kingdoms/actions/workflows/release.yml). |

## Replay verification

A full 30-minute match ran at 20 Hz with 3,600 selection orders. Playback reproduced the identical final world state and the exported input log occupied 125,617 bytes. The full simulation suite and production build passed, including validation of 387 models.

## Phase 8 release checks · December 4, 2026

| Check | Result |
| --- | --- |
| Simulation and production build | `npm test` passed. `npm run build` passed TypeScript checks and validated 387 models. Separate asset checks verified 117 Realm models, 36 animated rigs, six distinct silhouettes and 309 HUD entries across two atlas pages. |
| Four-player network simulation | Four independent WebSocket clients reached the same world hash after 36,000 ticks in the accelerated run. A dropped player received a bot and reclaimed the seat. A deliberately divergent client recovered from a server snapshot. The reconnect boundary test accepted 59.999 seconds and rejected 60 seconds. |
| Cosmetic store | Seasonal marks buy crests. The release test checks that every store item contains only a crest and price and that equipping a crest preserves the simulated world hash. |
| Hardware performance | At 1280 × 800 on a GeForce RTX 3050 Laptop GPU, the packaged game averaged 118.1 FPS over 600 frame intervals with 200 patrolling ground units, 20 ships, 20 aircraft, weather and shadows. The 95th-percentile frame time was 12.9 ms and the 99th percentile was 17.9 ms. A separate run against the development server averaged 115.9 FPS. |
| Packaged browser checks | Campaign controls, four scenario modes, replay playback, War Camp host/join and reconnect, three colorblind palettes, 85–130% UI scaling and remapped keyboard orders passed against the server shipped in `dist`. |
| Wall-clock match | Four WebSocket clients ran for 30 wall-clock minutes at 20 Hz. At tick 36,000, all four state hashes matched the server after bot takeover, reconnect and recovery from a deliberately introduced divergence. |

To play multiplayer, open **War Camp**, host a room and give the six-character code to players using the same server. For LAN play, start the server with `npm start -- --host 0.0.0.0` and use its LAN address on port 5173.

To reproduce the release checks, run `npm ci`, `npm test` and `npm run build`. With Python Playwright and Chromium installed, run `python tests/browser-release.py` against the packaged build. Run `node tests/multiplayer.js --realtime` for the separate 30-minute match. The hardware benchmark runs with `python tests/browser-release-stress.py` against a running game server and uses desktop Chrome.

## Next development handoff · December 8, 2026

The fifteen-stage Grand Campaign and its land, sea and sky route are on main. The build validates 394 models. On Windows, start the game by double-clicking **Start The Kingdoms.bat**. Both the source download and the packaged build include **how to start.txt**.

Commit `5c3db72` passed all three hosted release jobs. The Windows runner started the packaged game through the batch file from a different working directory and reached War Camp. The simulation and asset checks passed on Linux. Chromium passed all six packaged browser suites, including multiplayer purchase feedback, research acknowledgement and refresh reconnect. [Verified GitHub Actions run](https://github.com/FahmiGF/The-Kingdoms/actions/runs/48025865676)

Keep the masterplan and current status together in the [shared Google Drive folder](https://drive.google.com/drive/folders/1ma75OTl8MNNPbyMDkk1ClHUeANlOWp9x?hl=ID). Upload of these copies is pending authenticated Drive access.

## v1.6 release · December 10, 2026

The current gameplay release is `28b483a` on `main`. The Windows launcher, simulation and asset checks, and packaged Chromium tests passed. [v1.6 plan](PRD-v1.6.md) · [Hosted release checks](https://github.com/FahmiGF/The-Kingdoms/actions/runs/48064088170)

The first Aethelgard wolf camp starts with one Frost Wolf at 29 HP and 3 base damage per hit. Its engagement radius is three tiles. Frost Wolves, Ash Hounds, Mountain Hawks and Ridge Wyverns scale in health, damage, armor, speed, attack interval and recovery as the campaign advances. Existing wounded animals keep their health fraction. In the Grand Campaign, the first Carpathian Foothills raid sends two militia after 42 seconds.

All 28 commanders have a kingdom passive and an eight-tile battlefield aura. The store offers 41 cosmetic items in ten categories. Tests equip each item and compare the multiplayer simulation hash. Browser checks cover live previews and equips, Gather tool changes, fleet LODs, and HUD controls at 1280×720, 1920×1080 and 2560×1440.

The December 10 desktop benchmark at 1280×800 averaged 137.9 FPS on an RTX 3050 Laptop GPU across 600 frame intervals. The 95th percentile was 11.5 ms and the 99th was 12.8 ms with 200 patrolling units, 20 ships, 20 aircraft, weather and shadows.
