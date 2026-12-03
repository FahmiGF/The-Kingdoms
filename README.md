# The Kingdoms

The Kingdoms is a browser RTS with a five-era campaign, ten factions, mythological heroes and squad formations. The v0.9 hub runs at **http://127.0.0.1:5173/**. Starting a campaign, opening the collection, and returning to intermission keep the same URL and canvas.

## Run locally

Use Node.js 24 or later.

```sh
npm ci
npm start
```

Press **Esc** for the menu, **K** for commander skills, **O** for settings, **G** for trade, **E** for expeditions, **Q** for quests and **M** to mute. The Build drawer contains the searchable palette. Select a friendly unit to enable eligible commands in Armies. Hero and research panels also open with **H** and **T**. The multiplayer lobby shares presence and readiness between same-origin browser tabs. Networked matches are outside this build.

## The Sea Update

Choose **Start Game → World map** and select one of the three sea maps. Launch Sandbox for a skirmish or Endless for long-term progression. Naval Wave Defense takes place on The Abyssal Ring Sea.

Open **Build → Maritime** and place a Tribal Landing on shallow water beside your settlement. Press Esc to leave placement, select the finished dock, and open its shipyard. Select a launched vessel and right-click water to plot a course. Sail a transport next to a friendly unit to embark it, then bring it alongside an empty beach to land.

In the Classical Age, research Maritime Navigation and complete a Maritime Port. Launch a Trading Boat, stock Timber, then open **Trade → Maritime Port Trade** to choose a non-hostile destination. A Medieval Shipyard builds up to three Galleons per faction. A Modern Naval Base builds submarines and sonar-equipped Destroyers.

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

The score starts after a pointer or keyboard gesture. Drop optional OGG or MP3 tracks into `public/assets/audio/` using the names `MENU`, `IDLE_EARLY`, `IDLE_LATE`, `COMBAT`, or `BOSS_WAVE`. The local server discovers those files automatically. Missing tracks use synthesis. The Music panel controls master, music and effects volume independently.
