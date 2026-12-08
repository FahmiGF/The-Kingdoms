# The Kingdoms

The Kingdoms is a browser RTS with a five-era campaign, ten factions, mythological heroes and squad formations. War Camp runs at **http://127.0.0.1:5173/**. Starting a campaign, opening the collection, and returning to intermission keep the same URL and canvas.

## Run locally

On Windows, extract the download and double-click **Start The Kingdoms.bat** to open War Camp in your browser. The [startup guide](how%20to%20start.txt) covers first launch and troubleshooting.

Use Node.js 24 or later.

```sh
npm ci
npm start
```

Press **Esc** for the menu, **K** for commander skills, **O** for settings, **G** for trade, **E** for expeditions, **Q** for quests and **M** to mute. The Build drawer contains the searchable palette. Select a friendly unit to enable eligible commands in Armies. Hero and research panels also open with **H** and **T**. Choose **Multiplayer** in War Camp to host a room or join using its six-character code. Two to four players share a coastal battlefield. Each kingdom earns its own resources, researches technologies, and wins by destroying the opposing Town Halls. Select units and click a destination, or use the army and fleet buttons to move a group. A disconnected seat is held for 60 seconds while a bot takes over.

To play across a LAN, run `npm start -- --host 0.0.0.0` and have each player open the host computer’s LAN address on port 5173. A reverse proxy serving the game must forward WebSocket upgrades on `/multiplayer`. Seasonal Epochs in War Camp tracks cosmetic marks and equipped crests. Settings includes team-color palettes, interface scale and keyboard bindings for the twelve command-card slots.

## Commander passives and cosmetic store

Deploy a commander to activate their kingdom passive and eight-tile battlefield aura. The commander dossier, equipment panel, and portrait tooltip describe both effects.

Open **Cosmetic Store** from War Camp or the battlefield menu to preview and equip appearances. Campaign progress, achievements, and seasonal marks earn Royal Crowns. Purchases and equipped appearances are saved in the browser profile. The store covers architecture, unit colors, strategic skies, trees, ore, spell effects, cursors, HUD themes, portrait frames, and music.

## Spells, food and commander equipment

Train a Basic Worker at the Town Hall. Select the worker and press **G**, then **U** to forage or **F** to tend farms and hunting camps. Staffed production buildings deposit their output every ten simulation seconds. The ribbon shows net rates per second. Decorations improve happiness, which raises production to 110% above 80 happiness or reduces it to 85% below 65.

Research Arcane Brewing and build a Spell Factory to brew five tactical spells. Select a prepared spell, click the battlefield to cast, or press Esc to cancel. Train Slingers, Archers and Crossbowmen at their listed trainers. Open **Heroes → Equipment** to inspect, craft and equip a named hero’s four slots.

The [v1.3 PRD](docs/PRD-v1.3.md) covers ranged combat, foraging and the Blender asset pipeline. The [v1.4 PRD](docs/PRD-v1.4.md) covers equipment, decorations, happiness and the yield ribbon.

## RTS controls and the frontier

Drag on the battlefield to box-select up to 24 units. Shift adds or removes units, double-click selects visible units of the same type, and Ctrl+1 through Ctrl+5 assigns control groups. With units selected, **M** issues a move, **H** holds position, **A** engages nearby hostiles, and **P** sets a patrol. Select a worker and press **G** to choose a resource. Click a plot to pin a building preview, then press **Enter** to build or **Esc** to cancel.

Campaign 1 starts with four gatherers and three militia. Research Timbercraft, complete a Wooden Wall, survive both raider waves, then defeat the Raider General or take the outpost. Losing the primary Town Hall ends the match. Settings controls the periodic save interval. Stage, wave, and era checkpoints also feed the three rolling recovery slots.

In Sandbox, Endless and Wave Defense, choose neutral camp density at setup. Hold **Alt** over the battlefield to show mineral deposits and remaining amounts. Clear a camp to claim its vein and place a Frontier Outpost. Open **T** and select **Era Building Matrix** or **Factorium & Branch Graph** to inspect requirements. Select a completed Arrow Tower to apply an unlocked evolution.

The [RTS controls PRD](docs/PRD-v1.1.md) and [frontier PRD](docs/PRD-v1.2.md) describe both updates. The Chromium playthroughs in `tests/browser-rts.py` and `tests/browser-frontier.py` use Python Playwright with the local server running.

## The Sea Update

Choose **Start Game → World map** and select one of the three sea maps. Launch Sandbox for a skirmish or Endless for long-term progression. Naval Wave Defense takes place on The Abyssal Ring Sea.

Open **Build → Maritime** and place a Tribal Landing on shallow water beside your settlement. Press Esc to leave placement, select the finished dock, and open its shipyard. Select a launched vessel and right-click water to plot a course. Sail a transport next to a friendly unit to embark it, then bring it alongside an empty beach to land.

In the Classical Age, research Maritime Navigation and complete a Maritime Port. Launch a Trading Boat, stock Timber, then open **Trade → Maritime Port Trade** to choose a non-hostile destination. A Medieval Shipyard builds up to three Galleons per faction. A Modern Naval Base builds submarines and sonar-equipped Destroyers.

### Command, Combat & Diplomacy

Press **K** to select your kingdom’s lead commander and deploy them beside the Town Hall. The founding appointment lasts for that kingdom. All ten historical generals are available at founding. Mythic heroes open through discovery or free build. Inspect the commander in **Heroes** to spend earned points or activate an ability. The browser remembers each lead’s best level and six victory milestones. Economic victory takes 2,500 Gold and three paid treaty cycles. Cultural victory takes 1,500 Culture. Domination requires eliminating every rival Town Hall, and diplomacy requires a military alliance with every rival. Science requires completing the campaign or researching Applied Physics and Aether-Tech Synthesis. Survival requires reaching wave 10 or ten Endless crises.

Press **T** for the five-era research tree. Search by technology or prerequisite, or filter the four columns by domain. Open **Diplomacy** in the bottom dock after scouts, ships or aircraft encounter a rival. Hover or focus a trade icon for the projected 60-second payout and its route, export and building modifiers. The treaty pays only while its route remains open.

Select a training building to recruit its specialists. A nearby captain can join a merchant ship through **Assign captain** or a land caravan through **Trade**. A drydock can refit galleons and battleships for 40 Iron. In **Settings** (O), adjust the master and five independent audio channels. **M** toggles global mute.

The [v1.0 PRD](docs/PRD-v1.0.md) specifies the roster and screens. Rebuild the 25 models and ten portraits with Blender using `scripts/generate_assets.py -- --command` and `scripts/render_advisors.py -- --command` as background Python scripts. Windows PowerShell can regenerate the recorded advisor lines with `scripts/generate_callouts.ps1`.

### Air Update

Build a mine on a matching ore outcrop. Copper mines yield 1.5 Copper/s in the Tribal Age and 3 Copper/s from the Classical Age onward. Hover or focus **Metals** to see reserves and net production. An Iron Smeltery can convert 10 Copper and 5 Timber into 10 Bronze. Classical lancers and halberdiers use 5 Bronze, and Plate Armor consumes 15 Bronze and 10 Iron. The three copper hulls require an additional 15, 25 and 35 Copper respectively. A carrier requires 100 Aluminium.

Select a completed air facility and choose **Recruit aircraft**. Select a flier in the sky and right-click terrain to give a flight order. Helicopters can board nearby modern infantry and heroes and deploy them over clear land. At Era V, upgrade a Flak Tower to SAM for longer range and stealth detection. The [Air Update PRD](docs/PRD-v0.9.md) lists the full roster. Regenerate the models with `blender --background --python scripts/generate_air.py` from the repository root.

Press **O** to change advisor hints, narrative event frequency, water rendering, or audio. Closing a narrative event keeps it on the left rail for a later decision. The [Sea Update PRD](docs/PRD-v0.8.md) lists the vessel and harbor specifications.

## Roads, trade and survival

Use the circular Build button to paint roads and place buildings. Drag a road between two tiles to preview an L-shaped route and its total material cost. Completed Wooden and Stone Roads add 1 and 2 speed respectively. Research Cartography or Primitive Barter, then complete a Trading Outpost to open the four-tab market. Trade pauses when the last outpost is lost. Research and taxation are available under Keep.

Start Game offers **Endless** on a 180×180 continent and **Wave Defense** around a central Keep. The Events rail shows the current crisis or wave. Call a wave early for 25 Gold and choose a boon after clearing it. The [v0.7 specification](docs/PRD-v0.7.md) describes the expanded roster and systems.

## Verification

```sh
npm test
npm run sim:balance
npm run build
```

The scenarios cover campaign completion, legacy saves, hero progression, research, formation movement, sealed enclosures, gate access, diagonal containment and adaptive score states. The build creates a standalone runtime in `dist`. Run `node dist/scripts/serve.mjs` to serve that copy. The balance runner reports 100 seeded engagements and 50 wall passage results. The [gameplay PRD](docs/PRD-v0.5.md) records the gameplay preview and remaining balance work.

## Models and music

The land and naval source libraries are in `assets/source/Kingdoms.blend` and `assets/source/Naval.blend`. The following commands reproduce the models, their shared manifest, and the three advisor portraits.

```sh
blender --background --python scripts/generate_assets.py
blender --background --python scripts/generate_naval.py
blender --background --python scripts/render_advisors.py
```

The browser uses local Three.js and Draco decoders. Each rig has named joints shared with the procedural fallback. Blender units correspond to map tiles and GLB exports are Y-up.

The Realm library overlays the original model registry. Its source scene is `assets/source/Realm.blend`. The export includes three mesh levels, editable Rigify rigs and animation clips, and separate moving meshes for gates, tower archers, and galleon fittings. The HUD uses packed 256px renders indexed by `public/assets/icons/ArtDef.json`.

To rebuild the Realm library in Blender MCP, run `generate_realm_assets.build_realm()` with the repository's `scripts` directory on Blender's Python path. The same job can run in Blender's background mode. Use `--python-exit-code 1` to propagate export errors to the shell.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/generate_realm_assets.py
python scripts/pack_art_def.py
python tests/atlas.py
python tests/realm-assets.py
```

The stone and weathered metal surface maps use Poly Haven's CC0 textures. [Stone Wall](https://polyhaven.com/a/stone_wall), [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02), [Poly Haven asset license](https://polyhaven.com/license).

## Campaign

Choose **Start Campaign** in the War Camp to open the v1.5 Grand Campaign. Complete each mission to unlock the next of 15 stages in the same browser profile. Click the objective on the battlefield to cycle through mission locations. Stages 5, 10, and 15 introduce Korvin, Aurelia, and Malakor. Their entrances last 15 seconds and accept **Space** or **Esc** after the first 1.5 seconds.

Start **The Shattered Crown of Aethelgard** from the War Camp. Press **Q** to review the current act, locate its objective, or choose the Crown’s fate after recovering the five shards. The Start Game menu also offers the classic Foothills campaign.

Boss and Mythic Hero entrances play on the live battlefield. **Space** and **Esc** skip the sequence. Gameplay settings can skip previously seen sequences automatically. The campaign voice tracks can be regenerated locally with `scripts/generate_cutscene_voice.ps1` and Windows SAPI.

The score starts after a pointer or keyboard gesture. Drop optional OGG or MP3 tracks into `public/assets/audio/` using the names `MENU`, `IDLE_EARLY`, `IDLE_LATE`, `COMBAT`, or `BOSS_WAVE`. The local server discovers those files automatically. Missing tracks use synthesis. The Music panel controls master, music and effects volume independently.
