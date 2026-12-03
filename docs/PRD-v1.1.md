# The Kingdoms v1.1 — "RTS Controls, Campaign #1 Fix, Auto-Save & Voice/Music Update" PRD (Codex / ChatGPT Ready)

> **Repository Target:** `https://github.com/FahmiGF/The-Kingdoms`
>
> **Single Canonical Entry URL:** `http://127.0.0.1:5173/`
>
> **Core Pillars:** Click-and-Drag Multi-Unit Box Selection + Classic RTS Command Card (`Attack Nearby`, `Hold`, Subcategorized `Gather`), First Castle Integrated Arrow Tower (`5 DPS`), `Build` / `Cancel` Placement Confirmation, Town Hall Destruction Game Over (`Restart` / `Load Latest Save`) + Rolling Auto-Save, Modular Campaign Objectives (*Destroy Enemy Town Hall*, *Kill The General*, *Defend The Caravan*) + Full Campaign Stage 1 Bug-Fix Audit, Blender 3D Model & 2D Icon Render Pipeline, Commander Voice Over, and Calm vs. Epic/Intense Dynamic Combat Music.

---

## 1. Box-Drag Multi-Unit Selection & Classic RTS Command Card UI

Inspired by classic RTS command decks (such as the Warcraft III selection/command panel), players must be able to command entire armies fluidly without clicking units one by one.

### 1.1 Click-and-Drag Marquee Selection (`SelectionController.ts`)
* **Drag-Box Selection:** Left-click and drag across the 3D viewport (threshold `> 6px` movement to distinguish from a single click) draws a crisp translucent **emerald-gold selection marquee rectangle** on screen.
* **Frustum / Screen-Space Projection:** On pointer release, project every friendly unit's 3D world position into 2D screen coordinates (`pos.project(camera)`) and select all friendly units falling inside the marquee box (capped at `24` visible portrait slots per group, prioritizing combat units over idle workers if mixed—or selecting workers cleanly if only workers are boxed).
* **Power-User Selection Shortcuts:**
  * `Shift + Click` / `Shift + Drag`: Add or toggle units in the current selection.
  * `Double-Click` a unit: Select all friendly units of the same type visible on screen.
  * `Ctrl + 1–5` / `1–5`: Assign and recall Control Groups.
  * **UI Click Isolation:** Pointer events starting on HUD panels, buttons, or the Build Confirmation bar MUST stop propagation (`e.stopPropagation()`) so clicking UI never cancels drag selections or triggers accidental move orders.

### 1.2 Multi-Unit Selection Panel & 4×3 Command Card Layout (`CommandCardHUD.tsx`)
When one or more units are selected, display a unified **Tactical Command Deck** cleanly integrated above/alongside the bottom bar:
1. **Left — Lead Unit / Commander Portrait Frame:** Displays the lead selected unit's Blender-rendered portrait (or animated portrait), numeric **HP (`1000 / 1000`)** in bright green, and **Energy/Mana or Charge (`315 / 315`)** in ice-blue.
2. **Center — Multi-Unit Portrait Grid (Up to 24 Units: 3 Rows × 8 Columns):**
   * Renders a compact square portrait icon for every selected unit with a live color-coded **HP bar** underneath (green `>60%`, yellow `30–60%`, red `<30%`).
   * Clicking a portrait inside the grid focuses/isolates that unit; `Shift + Click` removes it from the selection; `Tab` cycles active subgroup abilities.
3. **Mid-Right — Relic / Item Inventory (2×3 Slots, shown when a Hero/General is selected):** Displays equipped **Expedition Relics** and consumables.
4. **Right — 4×3 Command Card Grid (Stone-Trimmed Action Slots with Hotkey Badges):**

| Command Slot | Hotkey | Icon & Action | Exact Unit FSM Behavior |
| :--- | :--- | :--- | :--- |
| **Move** | `[M]` | Red Directional Arrow | Moves selected units cleanly to target ground point (respecting Roads, Formations, and Wall Collision) without stopping to fight. |
| **Stop** | `[S]` | Silver Shield / Halt | Immediately clears current orders and returns unit to Idle guard. |
| **Hold Position** | `[H]` | Crossed Blades / Anchor | Locks unit at its current tile (`state = 'HOLD'`). Unit attacks enemies entering weapon range but **never chases** out of position; infantry automatically brace shields. |
| **Attack Nearby** *(Attack-Move)* | `[A]` | Glowing Broadsword | Toggles aggressive engagement (`state = 'ATTACK_NEARBY'`). Clicking ground issues an Attack-Move; clicking the button directly (or double-pressing `[A]`) orders selected units to immediately scan (`12`-tile aggro radius) and engage the closest hostile unit or structure. |
| **Patrol** | `[P]` | Circular Red Arrows | Patrols continuously between current position and target tile, attacking enemies encountered along the route. |
| **Gather** *(Workers / Prospectors)* | `[G]` | Pickaxe & Crate *(Opens Subcategory)* | **Opens the Gather Subcategory Menu** right inside the 4×3 Command Card (replacing the grid cleanly with a `[Esc] Back` slot). |
| **Abilities / Formations** | `[Z/X/C/Q/R]` | Hero Skills / Wedge / Loose / Shielded | Contextual bottom row showing Hero/General active abilities or squad Formation toggles. |

### 1.3 Subcategorized "Gather" Command Card (`GatherSubMenu`)
Clicking **`Gather [G]`** on selected Workers/Villagers/Prospectors switches the 4×3 Command Card into targeted resource directives so players can dispatch workers automatically without manually hunting pixels on the map:

| Gather Sub-Button | Hotkey | Behavior |
| :--- | :--- | :--- |
| **Gather Wood** | `[W]` | Scans for the nearest available Tree / Timber grove, paths cleanly, chops wood, and loops drop-offs at Town Hall / Sawmill. |
| **Gather Stone** | `[S]` | Scans for the nearest Stone Outcrop / Quarry and loops Stone harvesting. |
| **Gather Iron** | `[I]` | Scans for the nearest **Iron Vein** (Era III+ or visible vein) and loops Iron mining. |
| **Gather Copper** | `[C]` | Scans for the nearest **Copper Vein** and loops Copper extraction. |
| **Gather Bronze** | `[B]` | Scans for the nearest **Bronze Vein** / Bronze Foundry and loops collection. |
| **Gather Gold** | `[G]` | Scans for the nearest **Gold Vein** / Gold Mine and loops Gold harvesting. |
| **Gather Aluminium** | `[L]` | Scans for the nearest **Aluminium Vein** (Modern Era) and loops extraction. |
| **Gather Food** | `[F]` | Assigns workers to the nearest open **Farm**, Berry Bush, or Coastal Fishery. |
| **Auto-Gather Nearest** | `[A]` | Automatically gathers whichever resource node is physically closest to each worker. |
| **Back** | `[Esc]` | Returns immediately to the primary 4×3 Unit Command Card. |

---

## 2. First Castle (Town Hall Tier I) Integrated Arrow Tower (`5 DPS`)

To ensure the player's starting base can defend against early probes without feeling helpless, the **First Castle / Town Hall (Tier I)** has an **Arrow Tower built directly into its keep turret**:

| Property | Specification |
| :--- | :--- |
| **Structure Integration** | Built directly onto the main **First Castle / Town Hall Tier I** mesh (visible elevated crenellated watch-turret with an animated archer perched atop). |
| **Damage Per Second** | **5.0 DPS** (`5 Damage` per arrow fired every `1.0 second`, or `7.5 Damage` every `1.5 seconds` — exact effective rate = `5 DPS`). |
| **Range & Targeting** | `9.0` tile radius. Automatically prioritizes the closest enemy unit attacking friendly workers, farms, or the Town Hall itself. |
| **Visual & Audio Feedback** | Fires crisp parabolic feathered arrows (`ProjectileSystem.ts`) directly from the Castle's upper turret socket, synced with bowstring twang + impact thwack SFX scaled by the Combat SFX & Master Volume sliders. |
| **Era Upgrade Scaling** | Scales cleanly as Town Hall upgrades (Tier I: `5 DPS`, Tier II: `9 DPS`, Tier III Citadel: `16 DPS` dual-arrows, Tier IV–V: `24–36 DPS` fortified bastion fire). |

---

## 3. Structure Placement Confirmation ("Build" & "Cancel" Flow)

Eliminate accidental misplacements and wasted resources with a two-step **Preview → Confirm** building placement system (`BuildPlacementController.ts`):

1. **Ghost Preview Phase:** Selecting any structure from the Build Drawer spawns a translucent 3D ghost mesh snapped to the tile grid (`Green Tint` = valid walkable/coastal/vein placement + sufficient resources; `Red Tint` = blocked by wall/unit/terrain or insufficient resources, with a clear reason tooltip).
2. **Lock-In Position:** Left-clicking a valid tile **pins** the translucent ghost preview in place on the ground (still movable by dragging or clicking another tile, and rotatable via `[R]`).
3. **Explicit Confirmation Bar (`[✓ Build]` / `[✕ Cancel]`):**
   * Immediately anchors a crisp floating UI pill directly beneath the pinned 3D ghost (and mirrors it at the bottom-center HUD):
     * **`[✓ Build]`** *(Green-Gold button, hotkey `Enter` / `Space`)* — Deducts resources, commits the `NavGrid` footprint, plays masonry/hammer SFX, spawns the elastic construction-bounce animation, and dispatches nearby workers (or starts the build timer). Disabled/greyed out if placement is invalid.
     * **`[✕ Cancel]`** *(Crimson button, hotkey `Esc` / `Right-Click`)* — Discards the ghost preview cleanly with zero resource loss and exits placement mode.
     * **`[↻ Rotate]`** *(Optional secondary icon, hotkey `R`)* — Rotates Gates, Ports, and directional structures in `90°` increments before clicking **Build**.

---

## 4. Town Hall Destruction Game Over & Auto-Save System

### 4.1 Hard Defeat Condition & Game Over Modal (`GameOverModal.tsx`)
* **Trigger:** Whenever the player's primary **Town Hall / First Castle** drops to `HP <= 0`, immediately play a dramatic collapse animation + Commander defeat voice-over + defeat music stinger, pause simulation ticks, and open the **Game Over Modal**.
* **Modal Presentation:** Dark obsidian-and-crimson banner (`"YOUR TOWN HALL HAS FALLEN — DEFEAT"`) displaying match summary stats (Time Survived, Enemies Defeated, Waves Cleared, Era Reached) and three clear action buttons:
  1. **`Restart`** — Cleanly resets the current Campaign Stage / Skirmish / Wave Defense match from the initial state with zero memory leaks or leftover timers.
  2. **`Latest Save File`** — Immediately restores the most recent valid save (automatically picking the newest timestamp between the **Auto-Save** and any manual save; displays timestamp + stage/era badge, e.g., `Auto-Save · Stage 1 · 04:12`). Disabled only if no save exists.
  3. **`Return to Menu / Lobby`** — Exits cleanly back to the unified Intermission Hub (`http://127.0.0.1:5173/`).

### 4.2 Automatic Save Engine (`SaveManager.ts`)
* **Storage Backend:** Serializes full deterministic game state (Map seed/tiles, `NavGrid`, Roads, Buildings + HP/build progress, Units/Heroes + stats/XP/positions, Resources, Researched Techs, Active Quests/Campaign Objectives, Wave index, Diplomacy, and Camera position) into `IndexedDB` (with `localStorage` fallback) so large matches never hit quota errors.
* **Auto-Save Triggers:**
  * **Periodic Interval:** Every **120 seconds (2 minutes)** during active gameplay (configurable in Settings: `1m / 2m / 5m / Off`).
  * **Milestone Checkpoints:** Automatically fires on **Stage Start (Initial Checkpoint)**, **Objective Completed**, **Wave Cleared**, and **Town Hall Era Upgrade**.
* **Rolling Slots:** Maintains `autosave_latest` plus 2 rolling backups (`autosave_prev_1`, `autosave_prev_2`) so a bad mid-combat autosave never soft-locks the player. Displays a subtle top-right quill/disk icon (`"Auto-Saving..."`) for `1.5s` without freezing framerate.

---

## 5. Modular Campaign Mission Objectives & Campaign #1 Bug-Fix Audit

### 5.1 Unified Objective Engine (`ObjectiveManager.ts`)
Refactor Campaign missions onto an event-driven, state-verified Objective Engine supporting all core RTS mission archetypes cleanly:

| Objective Archetype | Win Condition | Loss Condition | HUD & Map Support |
| :--- | :--- | :--- | :--- |
| **1. Destroy Enemy Town Hall** *(Conquest)* | Enemy target Town Hall(s) HP reaches `0`. | Player Town Hall destroyed. | Red skull/keep beacon on minimap & world marker; live Enemy Keep HP bar in left Objective Pill. |
| **2. Kill The General** *(Assassination / Boss)* | Named enemy General / Hero (e.g., *Goblin Warlord*, *Elven Captain*, *Black Army Marshal*) HP reaches `0`. | Player Town Hall destroyed (or General escapes if timed). | Golden-crimson Boss Health Bar pinned top-center; camera pan `[→]` button on Objective Pill; triggers **Commander VO** & **Epic Boss Music** when sighted. |
| **3. Defend The Caravan** *(Escort)* | Allied **Trade Caravan** (1 to 3 wagons) travels along road waypoints from Start Gate to Destination Outpost/Town Hall with at least 1 wagon alive. | All Caravan wagons destroyed OR Player Town Hall destroyed. | Live Caravan HP bar + `% Route Progress` bar in left Objective Pill; amber waypoint trail on map; ambush wave triggers along route. |
| **4. Survive Waves / Hold Chokepoints** *(Defense)* | All scripted enemy waves spawned AND all wave enemies eliminated (or countdown timer reaches `00:00`). | Player Town Hall destroyed. | Live `Wave X / Y` counter, next-wave countdown ring, and red directional spawn indicators. |
| **5. Build / Gather / Research** *(Preparatory)* | Required buildings built (e.g., Wooden Wall/Gate, Trading Outpost) or Tech researched. | Player Town Hall destroyed. | Live numeric counters (`Walls: 4/6`, `Stone Quarrying: 0/1`) updated immediately on construction/tech completion. |

### 5.2 Campaign Stage 1 ("Campaign No. 1") Complete Bug-Fix & Stability Audit
Campaign Stage 1 (*Ashes of the Carpathian Foothills*) is currently playable but exhibits gameplay/script malfunctions. Perform and verify the following targeted fixes in `src/modes/campaign/stage1.ts` and core simulation loops:

1. **Fix Wave Spawner & Completion Deadlock:**
   * *Bug Cause:* Enemies getting stuck behind border rocks/trees or failing to register death events causes wave counters to stall permanently (never advancing to next wave or Victory).
   * *Fix:* Validate all enemy spawn points against `NavGrid` walkability (`findNearestWalkableTile`), attach an **anti-stuck watchdog** (if an enemy unit moves `< 0.2` tiles for `4s` while not attacking, force a fresh A\* replan toward the nearest player Gate/Town Hall), and drive wave completion directly from live entity ID tracking (`activeWaveUnitIds.delete(id)`).
2. **Fix Starting Castle, Workers & Economy Bootstrap:**
   * Guarantee Stage 1 spawns the player's **First Castle (Town Hall Tier I)** with its integrated **`5 DPS` Arrow Tower** active from tick 0, `4` starting Workers, `3` starting Militia/Guards, clearly accessible Timber & Stone deposits nearby, and clean ford chokepoints that accept Walls/Gates without phantom tile blocking.
3. **Fix Stage 1 Win/Loss Objective Wiring:**
   * Explicitly connect Stage 1's objectives (*1. Build early defenses / gather resources* → *2. Survive the Raider Waves* → *3. Defeat the Raider General / Destroy the Raider Outpost Town Hall*) to `ObjectiveManager.ts`, triggering the **Victory Screen + Auto-Save + Stage 2 Unlock** immediately on completion and the **Game Over Modal** immediately if the player's Town Hall falls.
4. **General Gameplay Stability Sweep:**
   * Guard against dead/null target references in combat/arrow loops (`if (!target || target.hp <= 0) clearTarget()`).
   * Prevent negative or `NaN` resource states when cancelling queued builds or clicking Build rapidly.
   * Ensure switching between Campaign, Sandbox, Restart, and Load Latest Save cleanly disposes Three.js meshes, clears `setInterval`/`setTimeout` handles, and resets `NavGrid` and `AudioManager` states with zero ghost units.

---

## 6. Blender 3D Models & Rendered 2D Icons Pipeline

Expand the Blender CLI pipeline (`scripts/generate_assets.py`) to produce **both 3D `.glb` meshes AND crisp pre-rendered 2D `.png` UI icons/portraits** from the exact same Blender scenes so HUD buttons and 3D units share a unified visual identity:

1. **3D `.glb` Models (`/public/assets/models/`):**
   * **First Castle (Town Hall Tier I)** with integrated crenellated **Arrow Tower** turret and archer socket.
   * Articulated Workers, Militia, Archers, Cavalry, **Trade Caravan** wagon (for *Defend The Caravan*), Campaign Boss Generals, and all resource nodes (Trees, Stone, Copper, Bronze, Iron, Gold, Aluminium veins).
2. **Blender-Rendered 2D Icons & Portraits (`/public/assets/icons/`):**
   * Configure an orthographic/portrait studio lighting rig inside `scripts/render_icons.py` (`blender --background --python scripts/render_icons.py`) that renders transparent `128×128` `.png` icons for:
     * **Unit & Commander Portraits** (for the Multi-Unit Selection grid and Lead Portrait frame).
     * **Command Card Icons:** `Move`, `Stop`, `Hold`, `Attack Nearby`, `Patrol`, `Gather Wood`, `Gather Stone`, `Gather Iron`, `Gather Gold`, `Gather Food`, `Build`, `Cancel`.
     * **Building & Relic Thumbnails** for the Build Drawer and Hero Inventory.
   * Load icons cleanly via an `IconManifest.ts` registry with graceful SVG/canvas fallbacks if any texture is missing.
3. **Mandatory Coding-AI Disclosure Rule:**
   * If Blender is unavailable in the implementing agent's environment and real `.blend`/`.glb` models or Blender-rendered `.png` icons cannot be generated and imported, the implementing agent **MUST explicitly state this on the VERY LAST LINE of its final response**.

---

## 7. Commander Voice Over & Calm vs. Epic Combat Music

### 7.1 Commander Voice Over System (`VoiceOverManager.ts`)
Give the player's Commander / General a living vocal presence across briefings, combat alerts, and unit commands:
* **Audio Source Architecture:**
  1. **Primary:** Loads optional recorded `.mp3`/`.ogg` voice clips from `/public/assets/audio/vo/<lineId>.ogg`.
  2. **Built-in Zero-Dependency Fallback:** Uses tuned **Web Speech API (`window.speechSynthesis`)** voice selection (selecting an authoritative deep/dramatic voice profile with subtle radio/hall phrasing) paired with a synchronized **Commander Subtitle & Animated Portrait Banner** so Voice Over works immediately in every browser even without external audio files.
* **Key Voice-Over Event Lines (Rate-Limited Cooldown `6–12s` to Prevent Spam):**
  * **Mission Start / Briefing:** *"Hold the valley, Commander! Fortify the crossings and protect our Town Hall!"*
  * **Caravan Mission:** *"The supply caravan is moving out—keep those raiders off our wagons!"*
  * **General Sighted:** *"The enemy General has entered the field! Bring them down!"*
  * **Town Hall Under Attack:** *"Our Town Hall is under siege! Rally the garrison!"*
  * **Order Confirmations (Short Barks):** *"Moving out!"*, *"Hold the line!"*, *"Attacking nearby hostiles!"*, *"Gathering timber/stone/iron!"*
  * **Victory / Defeat:** *"Victory is ours! The realm stands strong!"* / *"The Town Hall has fallen... regroup and try again."*
* **Mixer Integration:** Routed cleanly through Settings **`Advisor & Voice Volume`** × **`Master Volume`** plus a dedicated **`Commander Voice Over: [ON / OFF]`** toggle.

### 7.2 Calm Peace Music vs. Epic / Intense Combat Music (`AudioManager.ts`)
Make the emotional contrast between peaceful kingdom-building and fierce warfare unmistakable:

| Music State | Musical Character & Web Audio / Track Layers | Transition & Trigger Logic |
| :--- | :--- | :--- |
| **Calm Music** *(Not Fighting)* | Serene, atmospheric **76 BPM** pastoral arrangement: warm acoustic harp arpeggios, gentle wooden flute melody, soft cello/pad chords, subtle breeze ambience. | Active whenever no combat damage or enemy engagement has occurred in the last **`9 seconds`**. Smooth `2.5s` fade-in so post-battle relief feels rewarding. |
| **Epic / Intense Music** *(Fighting)* | High-energy **132 BPM** orchestral battle score: pounding war taiko & snare percussion, driving 16th-note low-string ostinato, heroic brass horn stabs, and dramatic minor-key swells (escalating further during **Kill The General** boss fights or **Town Hall Under Siege**). | Triggers within **`1.2s` fast crossfade** the moment units clash, the First Castle Arrow Tower fires at raiders, or a combat wave engages. Scales strictly with Settings **`Music Volume`** × **`Master Volume`**. |

---

## 8. Direct Implementation Prompt for Codex / ChatGPT (v1.1)

Copy and pass this directive alongside `the_kingdoms_v1_1_rts_core_campaign_fix_prd.md` to execute v1.1 and push directly to **`https://github.com/FahmiGF/The-Kingdoms`**:

> **INSTRUCTIONS FOR CODEX / CHATGPT — THE KINGDOMS v1.1**
>
> Implement every item below cleanly inside the repository (`http://127.0.0.1:5173/`):
> 1. **Click-and-Drag Multi-Unit Selection & Classic Command Card:** Implement marquee drag-box selection (`SelectionController.ts`) supporting up to 24 units simultaneously, `Shift+Click`, `Double-Click`, and control groups `1–5`. Build the Warcraft-style Multi-Unit Portrait Grid + 4×3 Command Card (`CommandCardHUD.tsx`) featuring **`Move [M]`**, **`Stop [S]`**, **`Hold [H]`**, **`Attack Nearby [A]`**, **`Patrol [P]`**, and **`Gather [G]`** which expands into a subcategory card for **`Gather Wood`**, **`Gather Stone`**, **`Gather Iron`**, **`Gather Copper`**, **`Gather Bronze`**, **`Gather Gold`**, **`Gather Aluminium`**, **`Gather Food`**, and **`Auto-Gather`**.
> 2. **First Castle Built-in Arrow Tower (`5 DPS`):** Equip the starting First Castle / Town Hall (Tier I) with an integrated crenellated Arrow Tower that automatically shoots parabolic arrows at nearby enemies for **`5 Damage Per Second`** with bow/impact SFX.
> 3. **Build / Cancel Placement Confirmation:** When placing any structure, snap a valid/invalid ghost preview onto the map and display explicit **`[✓ Build]`** and **`[✕ Cancel]`** confirmation buttons (plus `Enter`/`Esc` hotkeys) before deducting resources and placing the structure.
> 4. **Town Hall Game Over & Auto-Save System:** When the player's Town Hall is destroyed, pause the match and show the **Game Over Modal** offering **`Restart`** and **`Latest Save File`**. Implement automatic saving (`SaveManager.ts`) every 2 minutes plus on mission start, wave clear, and objective checkpoints.
> 5. **Campaign Objectives & Campaign Stage 1 Repair:** Implement modular objectives in `ObjectiveManager.ts` supporting **Destroy Enemy Town Hall → Win**, **Kill The General → Win**, and **Defend The Caravan → Win**. Audit and fix **Campaign No. 1** completely (fix wave spawn/completion deadlocks, stuck enemies, resource/selection edge cases, First Castle 5 DPS tower, and win/loss triggers) plus fix general gameplay bugs across the project.
> 6. **Blender 3D Models & Rendered 2D Icons:** Generate `.blend` source assets and export both `.glb` 3D models (`/public/assets/models/`) and Blender-rendered `.png` UI icons/portraits (`/public/assets/icons/`), importing them into the game. **CRITICAL DISCLOSURE RULE:** If Blender is unavailable in your environment and real Blender `.blend`/`.glb`/`.png` assets cannot be generated and imported, you **MUST explicitly state this on the VERY LAST LINE of your final response**.
> 7. **Commander Voice Over & Calm/Epic Dynamic Music:** Add **Commander Voice Over** (`VoiceOverManager.ts`, audio clip loader + Web Speech API fallback + subtitle banner) whenever the commander speaks, and wire **Calm Music** (peace/building) seamlessly crossfading into **Epic / Intense Music** (fighting/boss/siege), all controlled by **Master Volume**, **Music**, **SFX**, and **Voice** sliders in Settings.
> 8. **Verify & Push:** Run production build + automated tests verifying multi-unit drag selection, Gather subcategories, First Castle `5 DPS` firing, Build/Cancel confirmation, Town Hall Game Over + Auto-Save reload, and Campaign Stage 1 completion from start to victory. Commit cleanly and push to **`https://github.com/FahmiGF/The-Kingdoms`**.