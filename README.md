# The Kingdoms

The Kingdoms is a browser RTS with a five-era campaign, ten factions, mythological heroes and squad formations. The v0.7 hub runs at **http://127.0.0.1:5173/**. Starting a campaign, opening the collection, and returning to intermission keep the same URL and canvas.

## Run locally

Use Node.js 24 or later.

```sh
npm ci
npm start
```

Press **Esc** for the menu, **K** for commander skills, **O** for settings, **G** for trade, **E** for expeditions, **Q** for quests and **M** to mute. The Build drawer contains the searchable palette. Select a friendly unit to enable eligible commands in Armies. Hero and research panels also open with **H** and **T**. The multiplayer lobby shares presence and readiness between same-origin browser tabs. Networked matches are outside this build.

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

The Blender source library is in `assets/source/Kingdoms.blend`. Rebuild the 99 compressed models and their manifest from the project root with the following command.

```sh
blender --background --python scripts/generate_assets.py
```

The browser uses local Three.js and Draco decoders. Each rig has named joints shared with the procedural fallback. Blender units correspond to map tiles and GLB exports are Y-up.

The score starts after a pointer or keyboard gesture. Drop optional OGG or MP3 tracks into `public/assets/audio/` using the names `MENU`, `IDLE_EARLY`, `IDLE_LATE`, `COMBAT`, or `BOSS_WAVE`. The local server discovers those files automatically. Missing tracks use synthesis. The Music panel controls master, music and effects volume independently.
