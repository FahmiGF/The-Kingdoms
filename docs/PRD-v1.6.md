# The Kingdoms v1.6 — "Unit Asset Overhaul, Responsive UI Cleanup, Commander Passives & Cosmetic Store" PRD (ChatGPT / Codex Ready)

> **Repository Target:** `https://github.com/FahmiGF/The-Kingdoms`  
> **Single Canonical Entry URL:** `http://127.0.0.1:5173/`  
> **Core Pillars:** Modified & Upgraded 3D Unit Assets (Better Proportions, Silhouettes & Team-Color Shader Masks), Comprehensive **Messy UI Audit & Responsive Layout Fix**, Always-On **Commander / General Passive Abilities** across all Heroes & Generals, and a **100% Fair-Play Cosmetic Store** (*Kingdom Customization, Unit Color Skins, Zoom-Out World Backgrounds, Wood/Ore Coloring, and Extra Visual Themes — Zero Pay-to-Win*).

---

## 1. Modified & Upgraded 3D Unit Assets (`AssetManager.ts` & Blender Pipeline)

Replace any remaining boxy, thin, or unreadable unit meshes with modified, high-clarity 3D silhouettes that remain unmistakable both at close-up Tactical Zoom and max Strategic Zoom-Out:

| Unit Category | Visual Modification & Upgrade Spec | Readability & Shader Standard |
| :--- | :--- | :--- |
| **Infantry & Shielded Corps** *(Militia, Footmen, Rune-Guards, Samurai)* | Broader shoulder pauldrons, distinct helmets/crests, oversized readable shields (`+20%` visual silhouette scale), and articulated weapon grips. | Uses a single **Jersey Team-Color Mask** channel so Unit Color Skins recolor tunics, cloaks, and shields cleanly without duplicating textures. |
| **Ranged & Archers** *(Slinger, Archer, Crossbowman, Elven Mage)* | Visible back-mounted quivers, distinct bow/crossbow/staff silhouettes, hooded cloaks/plumes, and animated draw poses. | Distinct top-down outline vs. melee infantry (verified via flat Black-and-White silhouette check). |
| **Cavalry & Mounted Generals** | Proportional horse rigs with barding cloth, couched lances, flowing tails, and elevated rider saddles. | Clear forward-pointing wedge silhouette during **Wedge Formation** charges. |
| **Basic Workers & Villagers** | Distinct apron/backpack silhouettes, visible carried tools (axe, pickaxe, hammer, basket) that swap dynamically based on the active `Gather [G]` order. | Instant visual distinction from combat troops even in dense bases. |
| **Naval & Air Units** | Sharper hull prows, billowing sails/turrets, distinct wing spans for **Eagles/Owls/Planes/Jets**, and glowing rotor/afterburner accents. | Scaled cleanly with `THREE.LOD` (`LOD0/LOD1/LOD2`) to hold `60 FPS`. |

> **Blender Mandatory Disclosure Rule:** Author and export modified `.blend → .glb` assets into `/public/assets/models/` and import via Three.js `GLTFLoader`. If Blender is unavailable in the coding agent's environment and real Blender assets cannot be generated and imported, the agent **MUST explicitly state this on the VERY LAST LINE of its final response**.

---

## 2. Permanent "Messy UI" Fix & Responsive HUD Audit (`src/ui/`)

Eliminate all recurring text clipping, overlapping buttons, z-index collisions, and cramped panels across `1280×720`, `1920×1080`, and `2560×1440` viewports:

1. **Strict Z-Index Layering Stack (No Overlapping Modals):**
   * `z-10`: In-world floating bars (HP bars, 10s Production Pop-ups, Build `Build/Cancel` pills).
   * `z-20`: Core HUD (Top Yield Bar, Left/Right Edge Rails, 6-Button Bottom Dock).
   * `z-30`: Expandable Drawers (Build Drawer, Command Card, Spell Tray, Formation Strip).
   * `z-40`: Full-Screen Modals (Tech Tree, Diplomacy, Commander Selection, **Cosmetic Store**, Official Fandom) — opening any `z-40` modal **automatically collapses** open `z-30` drawers so UI never stacks messily.
   * `z-50`: Alerts, Random Event Callouts, Settings, Game Over, and Boss Cutscene Letterbox.
2. **Zero Text-Overflow & Fixed Flex Rules:**
   * Enforce `box-sizing: border-box`, `min-width: 0`, and `flex: 0 0 auto` on every HUD card, tab, and resource pill.
   * All button labels use `white-space: nowrap; overflow: hidden; text-overflow: ellipsis;` with upward-anchored hover tooltips displaying full descriptions and hotkeys.
3. **Viewport Safe-Area Scaling:**
   * Apply responsive CSS clamp sizing (`clamp(11px, 0.85vw, 14px)`) and compact icon-only collapse modes on narrow widths (`< 1366px`) so the **Top Resource Bar**, **6-Button Bottom Dock**, and **4×3 Command Card** never collide.
4. **Unified 60-30-10 Visual Polish:**
   * Standardize all HUD surfaces on Dark Slate (`#0F131A` / `#1C2330`), antique gold trim (`#C4922B`), and crisp readable text (`#F2F5F8`) with consistent `8px` spacing and rounded corners.

---

## 3. Commander & General Passive Abilities System (`CommanderPassiveSystem.ts`)

Every **Commander / General** (all Asian Generals and Mythological Heroes) now has **2 guaranteed Passive Abilities** (*1 Always-On Kingdom Passive* + *1 Battlefield Aura Passive*) active immediately upon deployment—never requiring manual activation—and clearly displayed inside the **Commander Selection Dossier**, **Equipment Panel**, and **Lead Portrait Hover Tooltip**.

| Commander / General | Always-On Kingdom Passive | Battlefield Aura Passive (`8`-Tile Radius) |
| :--- | :--- | :--- |
| **Admiral Yi Sun-sin** | **Turtle Ship Doctrine:** All ships gain `+20%` HP & fire resistance; **Galleon Cap** increased from `3 → 4`. | **Unbroken Fleet:** Nearby friendly ships & coastal units gain `+15%` armor and immunity to morale loss when outnumbered. |
| **Sun Tzu** | **Art of War:** `-15%` Research Point cost on Offense & Defense techs; reveals enemy Hidden Agendas `30%` faster. | **Tactical Mastery:** Nearby squads gain `+25%` bonus effectiveness on **Wedge, Loose, Shielded & Phalanx** formations. |
| **Gajah Mada** | **Nusantara Trade:** **Maritime Ports** & **Trading Outposts** generate `+25%` extra Gold. | **Amphibious Vigor:** Units disembarking from ships near Gajah Mada deal `+30%` shock damage for `8s`. |
| **Oda Nobunaga** | **Tenka Fubu:** Black Powder, Iron Ships & Firearms techs cost `20%` less RP; `+50%` plunder Gold on settlement capture. | **Disciplined Volley:** Nearby Archers, Crossbowmen & Gunners gain `+15%` attack speed. |
| **Takeda Shingen** | **Mountain Logistics:** Cavalry & Stables cost `15%` less Gold/Food. | **Fūrinkazan Presence:** Nearby cavalry recharge **Wedge Charge** `35%` faster. |
| **Genghis Khan** | **Yam Relay:** **Wooden (`+1`) & Stone (`+2`) Roads** cost `40%` less and grant an extra `+0.5` speed. | **Steppe Momentum:** All nearby mounted and air units gain `+15%` movement speed. |
| **Trần Hưng Đạo** | **Homeland Bastion:** Friendly Walls, Gates & Sea Fortresses gain `+30%` HP. | **Ambush Vigilance:** Nearby enemies moving through choke points or rubble suffer `-15%` armor. |
| **Zhuge Liang** | **Sleeping Dragon:** `+25%` passive **Library / Cultural RP** output and `-20%` Siege/Air build time. | **Tailwind Insight:** Nearby Towers, Ballistae & Catapults gain `+15%` attack range. |
| **Saladin** | **Honorable Sovereign:** Starts with `+25` Diplomacy Attitude & Very High Reliability; `+20%` Trade Agreement Gold. | **Chivalrous Resolve:** Nearby allies regenerate `+4 HP/s` and take `25%` less Burn/Napalm damage. |
| **Shivaji Bhonsle** | **Konkan Fortifications:** Coastal Fortresses & Arrow Towers build `30%` faster (`-20%` Stone cost). | **Guerrilla Flank:** Nearby units deal `+20%` bonus damage when attacking from high ground or flanks. |
| **Mythic Heroes** *(Thor, Athena, Mars, Hermes, Odin, Hercules, King Arthur, Amaterasu, Gatotkaca, etc.)* | Each retains and visibly lists their **Signature Kingdom Passive** (e.g., *Thor: Anti-Siege/Demon mastery*; *Athena: `+15%` Library RP*; *Hermes: `-25%` Expedition time*; *King Arthur: `+20%` Tower fire rate*; *Quetzalcoatl: `+0.5` Road speed*). | Each emits a **Role-Matched Battlefield Aura** (`+10–15%` melee damage, armor, speed, or spell power to nearby allies within `8` tiles). |

---

## 4. Fair-Play Cosmetic Store & Microtransactions (`CosmeticStoreModal.tsx`)

> **STRICT FAIR-PLAY GUARDRAIL (ZERO PAY-TO-WIN):** Every item in the Store is **100% cosmetic**. Store items **NEVER** add damage, HP, armor, speed, resource gather rates, or tech discounts. Players can purchase cosmetics using **Royal Crowns** (earned via Campaign milestones, Seasonal Epochs, and achievements, or via optional store bundles).

Accessible from both the **Intermission / Lobby Hub** and the **Right-Edge HUD Rail (`Store`)**, featuring a **Live 3D Preview Turntable**, category tabs, **Equip / Unequip** toggles, and instant shader/theme swapping via `ArtDef.json` (zero reload required).

### 4.1 Store Categories & Cosmetic Catalog

| Store Category | Cosmetic Items & Examples | Visual Application (Zero Gameplay Impact) |
| :--- | :--- | :--- |
| **1. Kingdom Customization** *(Architectural Themes)* | • **Imperial Gold & Marble Keep** *(White marble walls, gilded spires)*<br>• **Obsidian Shadow Fortress** *(Dark basalt masonry, glowing purple braziers)*<br>• **Sakura & Jade Citadel** *(Curved pagoda roofs, red-lacquered gates, cherry petals)*<br>• **Nordic Frosthold** *(Snow-dusted timber-and-stone walls, runic banners)*<br>• **Desert Sultanate Palace** *(Sandstone domes, turquoise mosaic tiles)* | Swaps Town Hall, Wall, Gate, Tower, and Road material presets cleanly via `ArtDef.json` without altering footprints or HP. |
| **2. Unit Color Skins** *(Jersey Shader Palettes)* | • **Royal Crimson & Gold** · **Cobalt & Silver** · **Emerald Sylvan** · **Void Black & Neon Cyan** · **Ivory & Rose Gold** · **Imperial Jade & Bronze** · **Molten Copper & Ash** | Writes directly to the **Jersey Team-Color Mask** uniform on all unit/ship/plane shaders—recoloring tunics, shields, sails, and fuselage stripes instantly. |
| **3. Background When Zooming Out** *(Strategic World Skybox)* | • **Antique Nautical Parchment Chart** *(Compass roses & sea-monster ink borders)*<br>• **Celestial Starfield & Astral Nebula** *(Deep space constellation backdrop)*<br>• **Golden Cloud Sea (Olympus)** *(Sunlit volumetric cloud canopy below the map)*<br>• **Crimson Eclipse & Ash Sky** *(Dramatic dark-fantasy twilight horizon)*<br>• **Aurora Borealis Horizon** *(Shimmering northern lights above snowy borders)* | Smoothly crossfades in as the camera zooms out from Tactical RTS view into Strategic World Map view. |
| **4. Wood & Ore Coloring** *(Resource & Biome Visual Skins)* | • **Wood / Trees:** *Autumn Crimson Maple*, *Sakura Pink Blossoms*, *Frost-Tipped Pines*, *Enchanted Emerald Glow*, *Golden Savanna Oaks*.<br>• **Ore / Mineral Veins:** *Royal Crystal Gold*, *Prismatic Neon Magnetite*, *Volcanic Ember Coal*, *Burnished Rose-Copper*, *Platinum-Sheen Aluminium*, *Mythril-Tint Iron*. | Applies cosmetic albedo/emissive tints to resource node shaders while preserving distinct silhouettes and hover labels. |
| **5. Extra Non-Skill Cosmetics** *(Polish & Style)* | • **Spell VFX Skins:** *Blue-Flame Meteor*, *Golden-Arc Thunderstorm*, *Sakura-Petal Whirlwind*.<br>• **Selection & Cursor Packs:** *Ornate Brass Gauntlet Cursor*, *Runic Gold Marquee Box*, *Cyan Sci-Fi Reticle*.<br>• **HUD & Minimap Themes:** *Parchment Scroll HUD*, *Obsidian Neon HUD*, *Joseon Lacquer HUD*.<br>• **Commander Portrait & Boss Cutscene Frames:** *Dragon-Carved Gold Frame*, *Astral Crystal Frame*.<br>• **Ambient Music Packs:** *Acoustic Tavern Lute Pack*, *Epic Orchestral Synth Pack*. | Purely visual/audio customization stored in player profile (`localStorage` / account state). |

---

## 5. Direct ChatGPT / Codex Implementation & Push Directive (v1.6)

Copy and pass this prompt alongside `the_kingdoms_v1_6_unit_assets_ui_passives_cosmetic_store_prd.md` to execute v1.6 cleanly and push to **`https://github.com/FahmiGF/The-Kingdoms`**:

> **INSTRUCTIONS FOR CHATGPT / CODEX — THE KINGDOMS v1.6**
>
> Implement **The Kingdoms v1.6** inside the repository (`http://127.0.0.1:5173/`) and verify every item:
> 1. **Modified & Upgraded Unit Assets (`src/render/AssetManager.ts`, `scripts/generate_assets.py`):** Upgrade unit silhouettes (broader pauldrons, clearer shields/bows/lances/worker tools) and wire the **Jersey Team-Color Mask** shader channel so skins recolor units without duplicating textures. **CRITICAL DISCLOSURE RULE:** If Blender is unavailable in your environment and real Blender `.blend`/`.glb` assets cannot be generated and imported, you **MUST explicitly state this on the VERY LAST LINE of your final response**.
> 2. **Fix Messy UI & Responsive Layout Audit (`src/ui/`):** Enforce the strict `z-10 → z-50` layering stack (auto-collapsing drawers when modals open), `flex: 0 0 auto` + ellipsis truncation + hover tooltips on every card/pill, and responsive scaling across `1280×720`, `1920×1080`, and `2560×1440` with zero overlapping text or clipped buttons.
> 3. **Commander / General Passive Abilities (`src/sim/CommanderPassiveSystem.ts`):** Ensure every Asian General and Mythic Hero has both an **Always-On Kingdom Passive** and an **`8`-Tile Battlefield Aura Passive** active in simulation and clearly displayed in the Commander Selection Dossier and HUD portrait tooltip.
> 4. **Fair-Play Cosmetic Store (`src/ui/CosmeticStoreModal.tsx`, `src/data/cosmetics.ts`):** Build the Cosmetic Store (using earnable **Royal Crowns** + optional bundles, **100% cosmetic / zero stat boosts**) with live preview & instant equip for:
>    * **Kingdom Customization** (5 Castle/Wall/Road architectural themes)
>    * **Unit Color Skins** (7 Jersey shader palettes)
>    * **Background When Zooming Out** (5 Strategic World Map skybox/backdrop themes)
>    * **Wood / Ore Coloring** (5 Tree themes + 6 Ore/Mineral tint packs)
>    * **Extra Cosmetics** (Spell VFX skins, Cursor/Marquee packs, HUD themes, Portrait frames, Music packs)
> 5. **Verify & Push:** Run production build + automated tests verifying: (a) zero UI overlap at `1280×720` and `1920×1080`, (b) Commander Passives apply cleanly to kingdom economy & nearby squads, (c) equipping any Store skin updates 3D shaders/zoom-out backgrounds/wood & ore colors with zero stat modification, and (d) zero regressions to Campaign, Sea, Air, or Wall pathfinding. Commit cleanly and push directly to **`https://github.com/FahmiGF/The-Kingdoms`**.