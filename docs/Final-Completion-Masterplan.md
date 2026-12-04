# The Kingdoms — Final Completion Masterplan (Unbuilt Systems, Phased AI Runbook & Release Architecture)

> **Repository Target:** `https://github.com/FahmiGF/The-Kingdoms`
>
> **Single Canonical Entry URL:** `http://127.0.0.1:5173/`
>
> **Purpose:** This document completes **everything not yet built** across *The Kingdoms* (without repeating v0.3–v1.4 unit/building tables). It provides a strict **8-Phase Sequential AI Execution Runbook**, the **Blender MCP 3D Asset Pipeline**, full **Fantasy Story Lore & 5-Act Campaign Plot**, **In-Engine Boss Cutscenes**, **Dynamic Weather & Destructible Rubble Physics**, **Custom Map Editor**, **Replay Theater**, **Multiplayer Netcode**, and the **Final Production Release Checklist**.

---

## 1. Strict Step-by-Step AI Execution Runbook (Phases 1 → 8)

> **MANDATORY AI RULE:** Execute **one phase at a time in strict order**. Do not begin Phase $N+1$ until Phase $N$ compiles with zero TypeScript errors, passes its automated Verification Gate, and is committed cleanly.

| Phase | Core Engineering Focus | Key Deliverables & Systems | Mandatory Verification Gate |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Macro-Micro Core & Ergonomic HUD** | Seamless World-to-Tactical camera zoom (zero loading screens), 60-30-10 color template, bottom-anchored SC2/AoE4 HUD (`>75%` clear viewport), Fitts's Law Minimap, fixed 4×3 QWERTY Command Card (`QWER/ASDF/ZXCV`). | Camera zooms smoothly at 60 FPS; HUD takes `<25%` height; all QWERTY hotkeys fire cleanly. |
| **Phase 2** | **Hybrid Pathfinding, Crowd Control & Call-Ins** | **HPA\*** (small squads/Heroes) + **Flow Fields** (`15+` units, $O(1)$ lookup), baked unit-radius gate clearance, **RVO2** local avoidance, Formation Centroid + Slot Offsets, hard unit counters, Squad Veterancy, and **Command Point (CP)** mid-battle call-ins. | 50+ units pass through a narrow gate with zero wall clipping and zero deadlock; CP call-ins deploy cleanly. |
| **Phase 3** | **Dual-Track Tech, Eurekas & Noble Dynasty** | Blue (Military/Engineering) & Purple (Civic/Dynasty) tech tracks gated by Citadel Landmarks, **Action-Triggered Eurekas** (`40–50%` discount), WoW-style Hero Skill Tree (Circle = Active, Square = Passive, Bracket = A/B Choice; Gold/Red/Blue/Purple lanes), and **Dynasty Inheritance** (marriages, professions, 1–2 inherited traits). | Dragging a Circle node populates the 4-slot Hero bar; Eureka triggers on world task; heir inherits traits. |
| **Phase 4** | **Transparent Diplomacy, Grievances & Renown** | `-100 to +100` visible attitude math, **Reliability Rating**, decaying **Grievances Ledger** (*Casus Belli* & ultimatums), Public + Hidden **Agendas** revealed via Diplomatic Visibility (Advisor Gossip), Trade/Marriage/Ransom/Alliance (Lv 1–3) deals, and Minor Faction **Renown & Confederation**. | Hovering any AI deal shows exact math; breaking a pact drops global Reliability; spying reveals Hidden Agendas. |
| **Phase 5** | **Blender MCP 3D Pipeline & Data-Driven ArtDef** | `ArtDef.json` registry (`ID → { atlas, index, tint, sfx }`), `2048/4096` packed 2D icon atlases (`256×256` source, mipmaps disabled), **Jersey team-color shader mask**, and **Blender MCP** batch `.glb` + LOD0–LOD2 export. | Switching faction recolors units via shader without duplicating textures; flat B&W silhouette check passes. |
| **Phase 6** | **Fantasy Lore, 5-Act Campaign & Boss Cutscenes** | Full 5-Act *Shattered Crown of Aethelgard* narrative, **In-Engine Boss Cutscene Director** (`CutsceneDirector.ts`), spline camera framing, letterbox bars, Boss Title Cards, voiced/subtitled Commander dialogue, and 3 branching endings. | Every Act boss triggers a skippable in-engine cutscene with lighting shift and zero camera lockups. |
| **Phase 7** | **World Depth: Weather, Rubble, Map Editor & Replays** | **Dynamic Weather** (Rain, Fog, Snow, Sandstorm), **Destructible Wall Rubble** cover physics, in-game **Custom Map & Scenario Editor** (`.json` export), and deterministic **Replay & Spectator Theater**. | Weather modifies combat stats dynamically; destroyed walls leave walkable cover rubble; custom maps load cleanly. |
| **Phase 8** | **Multiplayer Netcode, Fair Meta & Release QA** | Deterministic lockstep/state-sync multiplayer with reconnect, cosmetic-only monetization guardrails (zero PvP pay-to-win), Seasonal Epochs, accessibility options, 60 FPS stress tests, and final GitHub push. | 4-player match stays in sync over 30 minutes; zero PvP stat items exist; full CI test suite passes. |

---

## 2. Blender MCP (Model Context Protocol) Automated 3D Asset Pipeline

Connect the coding agent directly to a live Blender session via **Blender MCP** (`blender-mcp` / `bpy` Python execution) to eliminate placeholder primitives and automate production-grade 3D assets.

### 2.1 End-to-End MCP Workflow
1. **Master Scene & Scale Lock:** Run `execute_blender_code` to initialize metric scale (`1 Blender Unit = 1.0 tile`), Y-up, `+Z` forward, origin pivoted at ground center `(0, 0, 0)`.
2. **Modular Architecture & PBR Materials:** Generate 4-bit auto-tiling wall kits, gates, towers, citadels, ships, and aircraft using Bevel, Array, and Mirror modifiers; bind CC0 PBR materials (`BaseColor`, `Normal`, `Roughness`, `Metallic`, `AO`) via Poly Haven integration.
3. **Hero & Unit Sculpting + Rigging:** Generate base meshes (or import concept meshes), remesh to strict game budgets (`1,500–3,500` tris for infantry/ships, `4,000–8,000` tris for Heroes/Bosses), UV-unwrap cleanly, and rig with **Rigify** (`Idle`, `Walk`, `Sprint`, `Attack`, `Cast`, `Boss_Roar`, `Death`).
4. **Team-Color ("Jersey") Mask Channel:** Bake a dedicated grayscale/RGBA mask texture where White = Faction Primary Color, Grey = Faction Trim, Black = Static Material. The Three.js shader tints units dynamically per faction without duplicating textures.
5. **Automated Silhouette & Viewport QA:** After every model build, trigger a flat **Black-and-White orthographic top-down render** via MCP and visually verify that unit classes (Spears, Cavalry, Archers, Heroes, Ships, Aircraft) are instantly readable at max zoom-out.
6. **Batch LOD & Icon Export:** Automatically apply Decimate modifiers (`LOD0: 100%`, `LOD1: 50%`, `LOD2: 25%`), export Draco-compressed `.glb` files to `/public/assets/models/`, and render `256×256` transparent `.png` icons to `/public/assets/icons/` for `ArtDef.json` atlas packing.

> **Mandatory Disclosure Rule:** If Blender or Blender MCP is unavailable in the coding agent's runtime environment, the agent **MUST explicitly state this on the VERY LAST LINE of its final response**.

---

## 3. Fantasy Story Lore & 5-Act Campaign Plot (*The Shattered Crown of Aethelgard*)

### 3.1 Worldbuilding & Premise
Millennia ago, the **First Sovereign** bound the continent's volatile ley-lines into the **Aether Crown**, sealing the **Abyssal Rift** beneath the central volcanic sea. When the Crown shattered into **Five Shards**, magic and industry fractured the world:
* **Mortal Realms (Humans, Dwarves, Steppe Nomads, Asian Warlords):** Cling to stone fortresses, trade roads, and rapidly evolving black-powder and industrial metallurgy.
* **Ancient & Supernatural Domains (Elves, Spirits, Fairies, Draconic Order):** Awoke to reclaim their sacred forests, astral ruins, and coastal atolls.
* **The Fracture Threats (Goblin Horde, Undead Legion, Abyssal Demons):** Surge from the borderlands and deep rifts, manipulated by **Malakor, the Ashen Overlord**, who seeks to reassemble the Crown to unseal the Rift permanently.

### 3.2 The 5-Act Narrative Arc & Branching Endings

| Act & Era | Title | Plot Beat & Key Conflict | Boss Encounter |
| :--- | :--- | :--- | :--- |
| **Act I** *(Tribal Age)* | *Embers of the Frontier* | Your fledgling Noble House survives border raids, uncovers the **First Aether Shard** in a highland quarry, and unites local tribes behind wooden palisades and early roads. | **Grimjaw the Iron-Tusk** *(Goblin Raider Chieftain)* |
| **Act II** *(Classical Age)* | *The Sylvan Accord* | Expanding across the river basin and coastal straits sparks friction with the **Elves** and **Dwarves**. Through Diplomacy or conquest, you expose a shadow cult's **Hidden Agenda** fueling the border wars. | **Arch-Warden Sylvanis** *(Corrupted Elven General — can be slain or redeemed via Diplomacy)* |
| **Act III** *(Medieval Age)* | *Iron, Sea & Betrayal* | A rival High Lord breaks his alliance (triggering the **Grievances** system) and blockades your Ports with Galleons. Your **Noble Heir** inherits command, forging a naval and land coalition. | **Lord Vaelen the Oathbreaker** *(Siege & Galleon Fleet Admiral)* |
| **Act IV** *(Renaissance Era)* | *Black Powder & High Arcana* | Gunpowder, Factoriums, and Spell Factories collide. The **Abyssal Rift** tears open across the central sea, forcing mortal kingdoms and supernatural factions into an uneasy **Confederation**. | **Ignis-Vex, Herald of the Rift** *(Abyssal Demon Warlord)* |
| **Act V** *(Modern Era)* | *The Aether Singularity* | Industrialized Concrete Citadels, Battleships, Submarines, Fighter Jets, and Mythic Heroes converge on the **Shattered Throne** for the final siege against Malakor. | **Malakor, the Ashen Overlord** *(Multi-Phase Final Boss)* |

### 3.3 Three Campaign Endings (Driven by Player Diplomacy & Dynasty Choices)
1. **The Order Ending (Reforge the Crown):** Achieved with High Reliability & Alliances. The Crown is reforged by a united council of factions, sealing the Rift and ushering in an eternal Golden Age.
2. **The Freedom Ending (Shatter the Crown):** Achieved by rejecting supernatural dominion and destroying all five shards—ending the age of arcane tyranny and launching a purely mortal Industrial Republic.
3. **The Dominion Ending (Claim the Throne):** Achieved via Domination Victory / High Grievances. Your Dynasty absorbs the Crown's power, ruling Aethelgard as an immortal, feared Aether-Empire.

---

## 4. In-Engine Boss Cutscene & Cinematics System (`CutsceneDirector.ts`)

Every major Campaign Boss, Mythic Hero arrival, and Wave Defense Milestone Boss triggers a seamless, zero-loading-screen **in-engine 3D cutscene** directly on the live Three.js battlefield:

* **Camera Spline & Letterbox Framing:** Smoothly hands camera control to a Catmull-Rom spline (`3.5–7.0s` sequence) swooping down to ground level with `12%` top/bottom cinematic black letterbox bars and subtle depth-of-field blur.
* **Dynamic Atmosphere Override:** Temporarily shifts directional lighting, fog tint, and weather particles (e.g., crimson ember sky for **Malakor**, rolling thunderclouds for **Thor**, misty twilight for **Elven Wardens**), smoothly blending back to normal gameplay lighting on exit.
* **Boss Entrance Choreography:**
  1. Freezes non-cutscene combat ticks (invulnerability window so units don't die unfairly during the camera pan).
  2. Plays the Boss's dedicated entrance animation (`Boss_Roar`, `Hammer_Slam`, or `Fleet_Broadside_Salute`) with localized screen shake and brass **Boss Music** stinger.
  3. Animates a sleek parchment-and-gold **Boss Title Card** across the lower third (e.g., *`MALAKOR, THE ASHEN OVERLORD — Harbinger of the Abyssal Rift`*).
  4. Displays 2–3 punchy voiced/subtitled Commander dialogue lines (`VoiceOverManager.ts`).
* **Player Respect Controls:** Persistent bottom-right **`[Space / Esc] Skip Cutscene`** prompt + Settings toggle **`Auto-Skip Previously Seen Cutscenes`**.

---

## 5. Remaining Unbuilt Gameplay & Simulation Systems

### 5.1 Dynamic Weather & Tactical Hazards (`WeatherSystem.ts`)
Weather shifts dynamically across matches (with a `Weather: Dynamic / Clear / Harsh` toggle in match setup) and directly alters land, sea, and air tactics:

| Weather State | Visual & Audio Atmosphere | Tactical Gameplay Modifiers |
| :--- | :--- | :--- |
| **Clear / Sunlit** | Crisp shadows, warm meadow lighting, birdsong. | Baseline stats across all domains. |
| **Heavy Rain & Squall** | Falling rain streaks, darkened water, puddles, distant thunder. | `-15%` Arrow/Fire range, extinguishes **Napalm** `30%` faster, **`+20%` damage to Lightning/Thunderstorm & Electrical Towers**, rough ocean waves slow Tribal Rafts by `20%`. |
| **Dense Fog / Mist** | Volumetric low-lying fog plane, muffled ambience. | Reduces unit & tower vision radius by `35%`; buffs **Swift Leather Owls**, **Nightblade Assassins**, and **Submarines**; Radar/Watchtowers become critical. |
| **Blizzard / Snow** | Drifting snow particles, frost-tinted terrain, howling wind. | Slows off-road ground movement by `20%` (making **Wooden/Stone Roads** essential); **White Barbarians & Frost Wolves** gain `+15%` speed. |
| **Desert / Ash Sandstorm** | Swirling ochre/ash gusts, reduced visibility. | `-25%` ranged accuracy; deals light wear to exposed air biplanes; **Al-Hakim** and **Steppe Nomads** gain `+15%` evasion. |

### 5.2 Destructible Wall Breaches & Rubble Cover Physics
* When any **Wooden, Stone, or Concrete Wall** reaches `0 HP`, instead of simply vanishing, it triggers a **collapse animation + dust plume** and converts the tile into a **`CELL_RUBBLE`** state.
* **Tactical Effect:** Rubble is walkable (`NavGrid` cost `1.45`), slows passing units by `30%` (preventing instant cavalry steamrolls through a fresh breach), and grants **`+20%` directional ranged cover** to infantry holding the breach. **Sappers / Basic Workers** can clear rubble (`5s`) or rebuild a fresh wall directly over it.

### 5.3 In-Game Custom Map & Scenario Editor (`MapEditor.tsx`)
Accessible from the unified Intermission Hub (`http://127.0.0.1:5173/` → **Map Editor**):
* **Terrain & Sea Brush:** Paint Grass, Hills, Cliffs, Shallow Water, Deep Ocean, Roads, and Berry Bushes (including 1-click presets for `80% Sea / 20% Land` archipelagos).
* **Resource & Neutral Placement:** Drop **Gold, Coal, Bronze, Copper, Iron, Aluminium, and Magnetite** veins and **White Barbarian / Neutral Guardian** camps.
* **Trigger & Wave Scripting:** Define custom start locations, starting Era, and scripted Wave/Boss triggers.
* **Shareable Export:** Export and import lightweight `.json` scenario files playable immediately in Sandbox, Skirmish, Endless, or Wave Defense.

### 5.4 Deterministic Replay & Spectator Theater (`ReplayManager.ts`)
* Records a lightweight **Command Input Log** (`{ tick, playerId, commandType, payload }`) plus initial map seed—keeping full 30-minute match replays under `250 KB`.
* **Playback Controls:** Play/Pause, `0.5× / 1× / 2× / 4×` speed scrubber, Free-Cam / Follow-Hero camera modes, Fog-of-War toggle (View All vs. Player POV), and live Army Power / Economy graphs.

### 5.5 Fair Multiplayer Netcode & Reconnect (`MultiplayerNetcode.ts`)
* **WebSocket Room & Lockstep/State-Sync:** Host/Join via 6-character room codes with deterministic fixed-timestep ticks (`20 Hz` simulation ticks interpolated at `60+ FPS` rendering).
* **Resilience:** Automatic state-hash desync detection, graceful AI bot takeover if a player drops, and `60s` live reconnect window.
* **Anti-Cheat & Fair Meta:** Server/host-authoritative validation on resource spends, tech prerequisites, and unit caps (e.g., max 3 Galleons); strictly cosmetic-only meta store with zero PvP stat boosts.

---

## 6. Final Production QA, Performance Budgets & Release Checklist

### 6.1 Performance & Accessibility Targets
* **Frame Rate Budget:** Locked `60 FPS` on mid-range desktop GPUs with `200` active units, `40` naval/air craft, dynamic shadows, and weather enabled (enforced via `THREE.LOD`, instanced trees/roads/walls, and pooled projectile/particle systems).
* **Accessibility:** Colorblind-safe minimap & team-color palettes (*Deuteranopia / Protanopia / Tritanopia* presets in Settings), scalable UI (`85% – 130%`), full keyboard-only QWERTY remapping, and clear subtitles for all Commander Voice Overs and Boss Cutscenes.

### 6.2 Final Codex / ChatGPT Execution & GitHub Push Directive
Copy and pass this final directive to your coding agent to execute Phases 1–8 sequentially and ship the complete build:

> **FINAL EXECUTION DIRECTIVE — THE KINGDOMS (PHASES 1 → 8)**
>
> Execute `the_kingdoms_final_completion_masterplan.md` **strictly one phase at a time (Phase 1 → Phase 8)** inside `FahmiGF/The-Kingdoms` (`http://127.0.0.1:5173/`):
> 1. Complete each phase's deliverables and pass its **Verification Gate** before advancing to the next phase.
> 2. Preserve all existing v0.3–v1.4 systems (Single URL, 5 Eras, 10 Factions, 18 Mythic Heroes + 10 Asian Generals, Commander Equipment, Sea & Air Updates, Neutral Guardians, Factoriums, Spell Factory, Box-Drag Selection, Gather Submenu, First Castle 5 DPS Tower, Auto-Save, and Calm/Epic Music).
> 3. Use **Blender MCP (`bpy`)** for 3D model generation, Rigify rigging, Jersey team-color masks, LOD0–LOD2 decimation, and `.glb`/`.png` export into `/public/assets/`. **CRITICAL DISCLOSURE RULE:** If Blender or Blender MCP is unavailable in your environment and real Blender assets cannot be generated and imported, you **MUST explicitly state this on the VERY LAST LINE of your final response**.
> 4. After Phase 8 passes all automated tests (pathfinding/wall containment, Flow Fields, Diplomacy math, Weather modifiers, Rubble cover, Replay determinism, and production `npm run build`), commit cleanly and push to **`https://github.com/FahmiGF/The-Kingdoms`**.
