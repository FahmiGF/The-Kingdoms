# The Kingdoms v1.2 — "Neutral Guardians, Mineral Ecology & Building Tech Tree Update" PRD (Codex / ChatGPT Ready)

> **Repository Target:** `https://github.com/FahmiGF/The-Kingdoms`
>
> **Single Canonical Entry URL:** `http://127.0.0.1:5173/`
>
> **Core Pillars:** Non-Campaign Neutral Map Factions & Guardians (**White Barbarians & Frost Wolves** + 4 additional neutral clans strictly in **Sandbox, Endless, and Wave Defense**), Unmistakable 3D/Shader Differentiation across **Gold Ore, Coal, Bronze, Copper, Aluminium, and Magnetite**, Resource-Driven Industrial & Factorium Buildings (**Magnetic, Electrical & Chemical Factoriums**, Power Plants, Refineries, Specialized Towers), and a Dual-Mode **Building-Linked Skill & Technology Tree** unifying the Era-Banded Dependency Matrix and Color-Coded Factorium Branch Graph.

---

## 1. Neutral Factions & Map Guardians (Sandbox, Endless & Wave Defense ONLY)

> **Mode Guardrail:** Neutral Guardian camps spawn **exclusively in Sandbox, Endless, and Wave Defense modes** (with a configurable `Neutral Factions: Low / Standard / Dense / Off` toggle in match setup). **Campaign Mode is excluded** so scripted Campaign missions remain balanced and deterministic.

Neutral factions inhabit fortified encampments directly beside high-value **Gold Ore, Coal, Bronze, Copper, Aluminium, and Magnetite** veins and ancient relics. Players must scout, fight through, or strategically bypass them to secure advanced resources.

### 1.1 Neutral Factions Roster

| Neutral Faction | Guarded Terrain & Resources | Camp Architecture | Guardian Units & AI Behavior | Clear / Capture Reward |
| :--- | :--- | :--- | :--- | :--- |
| **1. White Barbarians & Wolf Packs** *(Primary Neutral Faction)* | Northern ridges, highland passes, **Magnetite**, **Iron**, and **Gold Ore** veins. | Snow-dusted bone-and-timber palisade tent, smoking hearth brazier, wolf den cages, and tattered white fur banners. | **White Barbarian Raider** (fur-clad heavy axe warrior, `190 HP / 4 Arm / 22 Melee`), **White Barbarian Huntmaster** (throwing spears + pack rally aura, `260 HP / 5 Arm`), and **Frost/Timber Wolves** (fast packs of 3–5, `95 HP / Spd 5.4`, leap attack applying `20%` Slow bleed). Wolves patrol a `9`-tile ring around the vein and howl to alert Barbarians on sight. | Clears access to high-tier veins + instant `+120 Gold`, `+45 RP`, `+150 Hero XP`, and chance to rescue a **Tamed Wolf Scout** or **Relic**. |
| **2. Cinder Brigands (Coal Bandits)** | Rocky badlands, **Coal** seams, and **Copper** outcrops. | Charred wooden watch-barricade, coal carts, and black-smoke lanterns. | **Torch Raider** (`140 HP`, throws firebombs dealing light DoT), **Copper-Shield Thug** (`210 HP / 6 Arm`), and **Ash Hounds** (`80 HP`, fast flankers). Ambush unescorted Workers and Trade Caravans wandering within `8` tiles. | Unlocks **Coal / Copper** vein + `+90 Gold`, `+60 Coal`, and `+35 RP`. |
| **3. Ancient Bronze Sentinels** | Sunken classical ruins guarding **Bronze** veins and **Gold Ore** vaults. | Mossy stone obelisk ring and weathered bronze brazier pillars. | **Bronze Automaton / Stone Golem** (`420 HP / 11 Arm / Spd 2.6`, slow heavy smash, immune to arrows, weak to Siege/Magic/Maces) and **Ruin Stalkers**. Remain dormant statues until a unit approaches within `6` tiles. | Unlocks **Bronze / Gold** vein + `+100 Bronze`, `+75 RP`, and guaranteed **Common/Rare Relic**. |
| **4. Highland Raptor & Wyvern Brood** | Elevated plateaus guarding Era V **Aluminium** bauxite shelves. | Cliffside bone nests and wind-carved spires. | **Wild Mountain Hawks** (`110 HP`, air units) and **Feral Ridge Wyvern** (`480 HP / 8 Arm`, breathes fire cone). Forces players to bring Archers, **Bronze/Iron Eagles**, or **Anti-Air Gunners** to secure Aluminium. | Unlocks **Aluminium** vein + `+120 Aluminium`, `+90 RP`, and `+250 Hero XP`. |
| **5. Black-Sail Sea Corsairs** *(Sea & Coastal Maps)* | Outer reefs and island atolls guarding coastal **Copper**, **Gold Ore**, and **Magnetite** coves. | Ramshackle cliffside pirate dock and signal bonfire. | **Corsair Skiff** (`220 HP`) and **Pirate Copper War Ship** (`440 HP`, raids unescorted **Trading Boats** passing nearby). | Unlocks island vein + `+180 Gold`, `+60 Timber`, and clears safe Sea Trade lanes. |

### 1.2 Neutral AI Leashing & Wave Defense Integration
* **Strict Aggro Leash (`10` tiles):** Neutral guardians (such as **White Barbarians and Wolves**) aggressively chase intruders up to `10` tiles away from their home camp before disengaging and jogging back with fast out-of-combat regeneration (`+15 HP/s`), preventing cheap single-unit kiting exploits.
* **Wall-Safe Patrol:** All neutral ground guardians obey the exact same `NavGrid` wall-blocking and anti-corner-cutting physics as major factions.
* **Wave Defense Bonus Loop:** In **Wave Defense**, Neutral Camps spawn in outer map pockets outside the central valley—players can send a raid squad + Hero between waves (during the Prep Phase) to clear a **White Barbarian** camp, seize its **Magnetite / Coal / Gold** vein, and build a fortified **Frontier Outpost** before the next Boss Wave arrives.

---

## 2. High-Contrast Mineral & Resource Differentiation Spec

Trees are already unmistakable on the map; all non-tree mineral veins MUST be visually distinguishable **at a single glance from max camera zoom** using **unique 3D silhouettes, distinct color palettes, dedicated PBR luster/particles, minimap pips, and hover/Alt-key labels**.

| Resource Node | 3D Geometry / Silhouette *(Unique Shape!)* | Color Palette & PBR Shader | Ambient Particle / Motion Cue | Minimap Pip & Hover Tag |
| :--- | :--- | :--- | :--- | :--- |
| **Gold Ore** (`Au`) | Chunky white-quartz boulder cluster studded with bulging protruding nuggets. | Bright sunlit gold (`#FFD700`, `metalness: 0.92`, `roughness: 0.22`) set inside pale quartz (`#E6E2D8`). | Periodic warm white-gold **starburst sparkle glints** every `1.5s`. | Bright Gold diamond (`#FFD700`) · `[Au] Gold Ore` |
| **Coal** (`C`) | Flat, stepped horizontal **black sedimentary seam ledges** carved low into the earth (distinct from tall crystal/rock piles). | Deep matte-to-glossy jet black (`#14161A`, `metalness: 0.15`, `roughness: 0.42`) with faint dark slate highlights (`#2A2E36`). | Subtle rising **dark charcoal dust wisps** and tiny dull ember flecks when mined. | Black circle with white ring (`#111111`) · `[C] Coal Seam` |
| **Bronze** (`Bz`) | Blocky, weathered **stepped metallic ingot-like slabs** with ancient carved bevels. | Rich burnished amber-brown (`#CD7F32` / `#9E5B24`, `metalness: 0.78`, `roughness: 0.35`) with warm bronze rim highlights. | Faint warm bronze metallic shimmer across beveled edges. | Warm Amber square (`#CD7F32`) · `[Bz] Bronze Deposit` |
| **Copper** (`Cu`) | Jagged **upward-angled metallic spikes** streaked with bold oxidized verdigris patches. | Vivid reddish-orange metal (`#E06424`, `metalness: 0.82`) contrasted heavily by **bright turquoise-green verdigris crust (`#2EC4B6`)** so it never blends with Gold or Bronze. | Subtle turquoise-orange glint pulses along spike ridges. | Orange-Teal dot (`#E06424`) · `[Cu] Copper Vein` |
| **Aluminium** (`Al`) | Layered **flat-topped silvery bauxite mesa shelf** with exposed bright white-silver veins over terracotta-clay base soil. | High-reflectivity brushed ice-silver (`#E2EAF2`, `metalness: 0.88`, `roughness: 0.25`) contrasting against muted reddish bauxite earth (`#9B5B47`). | Clean cool white metallic glint reflection across the plateau top. | Ice-Silver hex (`#DCE6F0`) · `[Al] Aluminium Bauxite` |
| **Magnetite** (`Mg` / `Fe₃O₄`) | Dramatic **sharp black octahedral twin-pyramid crystal clusters** jutting upright at angles (true natural lodestone habit). | Deep iron-black metallic luster (`#1B2030`, `metalness: 0.90`, `roughness: 0.20`) with a luminous **indigo-violet magnetic rim glow (`#6B5BFF`)**. | **Levitating metallic iron filings** slowly orbiting the crystal peak + subtle crackling indigo magnetic arcs! | Violet-Indigo star (`#7B68EE`) · `[Mg] Magnetite Lodestone` |
| *(Contrast Baseline)* **Stone** (`S`) & **Iron** (`Fe`) | **Stone:** Smooth rounded pale-grey boulders (`#989FA6`, matte). **Iron:** Rough rust-streaked gunmetal ridge rocks (`#5C646D` + `#7D4427` rust). | Zero specular glow on Stone; muted steel-rust contrast on Iron so all 8 mineral types stay 100% distinct. | None (clean calm baseline). | Light Grey (`Stone`) / Steel Grey (`Iron`) |

### Resource Readability UX Polish
* **Hold `[Alt]` (or Toggle Resource Icons button):** Pops crisp floating overhead mineral badges (`[Au]`, `[C]`, `[Bz]`, `[Cu]`, `[Al]`, `[Mg]`) with remaining deposit amount (e.g., `1,400 / 1,500`) above every visible vein on screen.
* **Expanded Gather Submenu Sync:** Automatically add **`Gather Coal [O]`** and **`Gather Magnetite [M]`** into the v1.1 `Gather [G]` Worker Command Card alongside Wood, Stone, Iron, Copper, Bronze, Gold, Aluminium, and Food.

---

## 3. Resource-Driven Buildings, Factoriums & Specialized Towers

Inspired by the branching industrial/tech architecture of Reference Image 1 (`image_f5750e.jpg`) and Reference Image 2 (`image_f57833.jpg`), every new resource feeds into dedicated extraction structures and **three specialized Factoriums** that unlock branching weapon, tower, and research upgrades.

### 3.1 Extraction & Processing Buildings

| Building | Era & Tech Requirement | Cost | HP / Arm | Resource Input / Output & Gameplay Role |
| :--- | :--- | :--- | :--- | :--- |
| **Coal Pit & Coking Plant** | Era II–III (*Coal Mining*) | `50T, 40S` | `480 / 5` | Placed on **Coal** seams. Extracts `+4.0 Coal/s`; boosts nearby Smelteries & Forges by `+20%` smelting speed. |
| **Copper Smelter & Wireworks** | Era II (*Copper Smelting*) | `50T, 35S, 20Cu` | `460 / 5` | Placed near **Copper** veins. Extracts `+3.5 Copper/s`; produces insulated wiring required for **Electrical Factorium** & Classical Copper Ships. |
| **Bronze Casting Foundry** | Era II (*Bronze Metallurgy*) | `55T, 45S, 20Cu, 15C` | `540 / 6` | Refines **Bronze** deposits (`+3.0 Bz/s`) or alloys `Copper + Coal → Bronze`; unlocks Bronze armor & **Bronze Plated Eagles**. |
| **Magnetite Quarry (Lodestone Rig)** | Era III (*Lodestone Extraction*) | `75S, 60T, 40Fe` | `640 / 7` | Placed on **Magnetite** crystals. Extracts `+2.5 Magnetite/s` (often guarded by **White Barbarians**); required for **Magnetic Factorium**. |
| **Aluminium Bauxite Refinery** | Era V (*Bauxite Electrolysis*) | `110S, 90Fe, 60C, 100G` | `880 / 10` | Placed on **Aluminium** shelves. Extracts `+3.0 Aluminium/s` (doubles to `+4.5 Al/s` when linked to a **Coal-Fired Power Plant**). |
| **Coal-Fired Power Plant** | Era IV–V (*Steam & Electricity*) | `100S, 80Fe, 60C, 50Cu` | `820 / 9` | Consumes `1.0 Coal/s` to emit an **Industrial Power Grid** (`+25%` production/research speed to nearby Factoriums, Refineries, Airbases & Naval Bases). |
| **Frontier Outpost** | Era I–V | `45T, 30S` | `520 / 6` | Built over cleared **Neutral Guardian** camps (e.g., White Barbarian sites). Acts as an instant resource drop-off for all minerals (`+20%` gather yield) and fires defensive arrows (`6 DPS`). |

### 3.2 The Three Specialized Factoriums & Tower Upgrades (Reference Image 1)

Constructing these buildings permanently unlocks their color-coded tech branches inside the **Arsenal**, **Arrow Tower Upgrade Tree**, and **Research Center**:

| Building | Branch Color | Era & Required Resource | Cost | Unlocks on Arrow Tower / Arsenal / Research Center |
| :--- | :--- | :--- | :--- | :--- |
| **Magnetic Factorium** | **Crimson-Red Line** | Era III–IV (**Magnetite**) | `90S, 70Fe, 55Mg, 80G` | • Upgrades **Arrow Tower → Shield Tower** *(projects a glowing magnetic barrier reducing incoming enemy arrows/bolts/bombs within 6 tiles by `40%`)*.<br>• Unlocks **Arsenal Magnetic Tier** *(Lodestone Armor `+5 Arm`, Rail-Assisted Siege Bolts, Magnetic Mine Traps)*.<br>• Unlocks **Research Center Magnetics** *(High-Speed Compass Navigation, Anti-Submarine Magnetic Detectors)*. |
| **Electrical Factorium** | **Cyan-Blue Line** | Era IV (**Coal + Copper**) | `95S, 75Fe, 60Cu, 50C, 90G` | • Upgrades **Arrow Tower → Electrical Tower** *(fires high-voltage arc lightning chaining across 3 enemies for `34 dmg / 1.5s`, bonus vs. Iron armor & Air units)*.<br>• Unlocks **Arsenal Electrical Tier** *(Shock Lances, Radar-Guided Anti-Air, Electro-Powered Reloaders)*.<br>• Unlocks **Research Center Electronics** *(Faster RP Generation, Global Radar/Sonar Telemetry)*. |
| **Chemical Factorium** | **Emerald-Green Line** | Era III–IV (**Coal + Bronze/Oil**) | `85S, 65Fe, 60C, 40Bz, 80G` | • Upgrades **Arrow Tower → Concussion Tower** *(fires pressurized chemical/alchemical blast shells dealing `42` AoE splash + `1.5s` stun/slow)*.<br>• Unlocks **Arsenal Chemical Tier** *(Enhanced Napalm for Oily Fiery Eagles, Black Powder Shells, Acid Siege Sap)*.<br>• Unlocks **Research Center Alchemy/Chemistry** *(Field Medic Antidotes, High-Yield Explosives)*. |
| **Arsenal (Weapon & Tech Hub)** | **Gold Parent Line** | Era II (*Organized Formations*) | `65T, 55S, 30Bz` | Central equipment building whose branches expand dynamically as you construct **Bronze Foundry**, **Iron Smeltery**, and the **3 Factoriums** (Mirroring *Stronghold → Arsenal* in Reference Image 1). |
| **Research Center (Grand Lab)** | **Gold Parent Line** | Era III–V | `90S, 70T, 50Cu, 80G` | Unifies Library & University research with dedicated **Magnetic (Red)**, **Electrical (Blue)**, and **Chemical (Green)** sub-tech spokes. |
| **Supernatural Shrines** *(Non-Human/Beast Factions)* | **Fire / Strata / Entropy Lines** | Era II–IV | Faction-scaled | For **Goblins, Demons, Elves, Spirits, Fairies, Undead**: **Fire Shrine** (Red), **Strata/Frost Shrine** (Blue), and **Entropy/Arcana Shrine** (Green) mirror the exact 3-color branching tree on the right side of Reference Image 1—upgrading Spires into **Flame Spire, Wind Spire, and Healing Spire**! |

---

## 4. Dual-View Building-Linked Skill & Technology Tree UI

Combine the clarity of **Reference Image 2 (`image_f57833.jpg`)** with the branching specialization of **Reference Image 1 (`image_f5750e.jpg`)** inside the unified Tech Tree window (`[T]` hotkey) via a clean top toggle (**`[ Era Building Matrix ]`** ↔ **`[ Factorium & Branch Graph ]`**):

### 4.1 View A — Era-Banded Building Dependency Matrix (Reference Image 2 Spec)
* **5 Horizontal Carved-Stone Era Bands:** `Tribal Age` → `Classical Age` → `Medieval Age` → `Renaissance Era` → `Modern Era` labeled down the left edge with Era monument icons.
* **Strict Color-Coded Legend (Top-Center):**
  * **Red Border Frame:** Technology / Production Building (`Town Hall`, `Barracks`, `Arsenal`, `Storage/Mining Pit`, `Trading Outpost`, `Maritime Port`, `Aviary`, `Magnetic/Electrical/Chemical Factoriums`, `Research Center`).
  * **Green Border Frame:** Non-Tech / Civic & Defensive Building (`Farm`, `Granary`, `Wooden/Stone Wall`, `Arrow Tower`, `Frontier Outpost`, `Houses`).
  * **Orange Border Frame:** Researched Technology / Upgrade (`Copper Smelting`, `Coal Coking`, `Bronze Metallurgy`, `Lodestone Extraction`, `Bauxite Refining`, `Heavy Masonry`, `Wedge Charge`).
  * **Steel-Grey Border Frame:** Unlockable Unit (`Worker`, `Militia`, `Cavalry`, `Copper War Ship`, `Galleon`, `Bronze Eagle`, `Oily Fiery Eagle`, `Stealth Bomber`).
* **Direct Parent-to-Child Vertical Connectors:** Every Building node sits at the head of its column, with glowing pipes branching cleanly downward to the exact **Child Buildings, Units, and Resource Upgrades** that building unlocks. Clicking any locked node highlights its exact missing parent building(s) and required resource (`Coal`, `Magnetite`, `Bronze`, `Copper`, `Aluminium`, `Gold`).

### 4.2 View B — Branching Factorium & Tower Evolution Graph (Reference Image 1 Spec)
* **Dark Obsidian-Black Node Graph** displaying the exact building-to-building dependency web with **Color-Coded Requirement Lines & Dot Badges**:
  * **Gold Line:** Requires Parent Building (e.g., `Town Hall / Stronghold → Garrison / Arsenal / Arrow Tower / Siege Workshop`).
  * **Red Line:** Requires **Magnetic Factorium** (or **Fire Shrine** for supernatural factions) — requires **Magnetite**.
  * **Blue Line:** Requires **Electrical Factorium** (or **Strata Shrine**) — requires **Coal + Copper**.
  * **Green Line:** Requires **Chemical Factorium** (or **Entropy Shrine**) — requires **Coal + Bronze/Oil**.
  * **Gold Dot Tier Badges:** `••` = Requires Town Hall Lv 2 (Classical), `•••` = Requires Town Hall Lv 3 (Medieval), `••••` = Lv 4 (Renaissance), `•••••` = Lv 5 (Modern).
* **Interactive Upgrade Preview:** Hovering **Arrow Tower** visibly highlights its three evolutionary paths (**Electrical Tower [Blue]**, **Shield Tower [Red]**, **Concussion Tower [Green]**) and lets you jump directly to constructing the prerequisite Factorium.

---

## 5. Complete Building-to-Skill-Tree Dependency Table (Codex Reference)

| Parent Building | Era Unlock | Primary Resource Fed | Child Buildings Unlocked | Key Techs / Skills & Units Unlocked |
| :--- | :--- | :--- | :--- | :--- |
| **Town Hall / Stronghold (Lv I–V)** | Era I–V | Timber, Stone, Gold | `Garrison/Barracks`, `Storage/Mining Pit`, `Granary`, `Arrow Tower`, `Trading Outpost`, `Library` | Worker, Prospector, Era Advancement (`••`–`•••••`), Integrated `5 DPS` Arrow Tower. |
| **Mining / Storage Pit** | Era I | Timber | `Copper Smelter`, `Coal Pit`, `Bronze Foundry`, `Iron Smeltery`, `Magnetite Quarry`, `Aluminium Refinery` | *Copper Smelting*, *Coal Mining*, *Bronze Metallurgy*, *Deep Iron Mining*, *Lodestone Extraction*, *Bauxite Electrolysis*. |
| **Arsenal** | Era II | Bronze, Iron, Coal, Magnetite | `Magnetic Factorium`, `Electrical Factorium`, `Chemical Factorium`, `Siege Workshop` | Tiered Melee/Ranged Armor, **Magnetic Rail Bolts (Red)**, **Shock Weapons (Blue)**, **Napalm/Black Powder (Green)**. |
| **Arrow Tower** | Era I | Timber, Stone | Upgrades in-place to **`Shield Tower` (Red)**, **`Electrical Tower` (Blue)**, or **`Concussion Tower` (Green)** | *Garrison Volley*, *Magnetic Dome*, *Chain-Lightning Arc*, *Concussive Blast*. |
| **Magnetic Factorium** | Era III–IV | **Magnetite (`Mg`)** | Unlocks `Shield Tower` upgrade | *Magnetic Deflection Field*, *Lodestone Hull Plating*, *Magnetic Sub-Detector*. |
| **Electrical Factorium** | Era IV | **Coal (`C`) + Copper (`Cu`)** | `Coal-Fired Power Plant`, unlocks `Electrical Tower` upgrade | *High-Voltage Arc*, *Industrial Power Grid*, *Radar & Sonar Early Warning*. |
| **Chemical Factorium** | Era III–IV | **Coal (`C`) + Bronze (`Bz`)** | `Munitions & Oil Workshop`, unlocks `Concussion Tower` upgrade | *Napalm Combustion*, *Concussive Munitions*, *Chemical Antidotes*. |
| **Research Center / Library** | Era I–V | Gold, RP, Copper, Magnetite | `Observatory`, `House of Wisdom`, `National University` | Unlocks **Red (Magnetic)**, **Blue (Electrical)**, and **Green (Chemical)** capstone research nodes. |
| **Maritime Port & Aviary** | Era I–V | Timber, Copper, Iron, Aluminium | `Shipyard`, `Naval Base`, `Falconry Hall`, `Airstrip`, `Modern Airbase` | Full v0.8 Naval Fleet (Raft → Galleon → Battleship/Sub) and v0.9 Air Force (Pigeon → Bronze/Fiery Eagle → Jet/Stealth Bomber). |

---

## 6. Direct Codex / ChatGPT Implementation & Push Directive (v1.2)

Copy and pass this directive alongside `the_kingdoms_v1_2_neutral_resources_building_tree_prd.md` to implement v1.2 cleanly and push to **`https://github.com/FahmiGF/The-Kingdoms`**:

> **INSTRUCTIONS FOR CODEX / CHATGPT — THE KINGDOMS v1.2**
>
> Implement **The Kingdoms v1.2** inside the repository (`http://127.0.0.1:5173/`) and verify every item:
> 1. **Neutral Factions & Guardians (`src/sim/NeutralFactionSystem.ts`):** Spawn neutral guardian camps **ONLY in Sandbox, Endless, and Wave Defense modes (NEVER in Campaign)**. Implement **White Barbarians with patrolling Wolf packs** (plus Cinder Brigands, Bronze Sentinels, Highland Wyverns, and Sea Corsairs) guarding rich mineral veins with strict `10`-tile aggro leashes, howl alerts, wall-safe pathfinding, and capture/clear resource + RP + Hero XP rewards.
> 2. **Unmistakable 3D Resource Node Differentiation (`src/render/ResourceNodeMesh.ts` & `src/data/resources.ts`):** Give **Gold Ore, Coal, Bronze, Copper, Aluminium, and Magnetite** completely distinct 3D silhouettes, PBR materials, ambient VFX (Gold sparkles, Coal stepped black slabs + charcoal dust, Bronze amber beveled ingots, Copper orange spikes + bright turquoise verdigris, Aluminium silver bauxite shelves, Magnetite sharp black octahedral crystals + indigo glow + orbiting iron filings), unique minimap pips, `[Alt]` overhead mineral tags, and matching `Gather Coal` / `Gather Magnetite` entries in the Worker `Gather [G]` submenu.
> 3. **New Resource & Factorium Buildings (`src/data/buildings.ts`):** Implement **Coal Pit & Coking Plant**, **Copper Smelter**, **Bronze Foundry**, **Magnetite Quarry**, **Aluminium Refinery**, **Coal-Fired Power Plant**, **Frontier Outpost**, **Arsenal**, **Research Center**, **Magnetic Factorium (Red)**, **Electrical Factorium (Blue)**, **Chemical Factorium (Green)**, and the three **Arrow Tower evolutions** (**Shield Tower**, **Electrical Tower**, **Concussion Tower**), plus supernatural Shrine mirrors (*Fire, Strata, Entropy*).
> 4. **Building-Linked Skill & Technology Tree (`src/ui/TechTreeModal.tsx`):** Add both synchronized views modeled on the reference diagrams: **(A) Era-Banded Building Dependency Matrix** (Red = Tech Building, Green = Non-Tech Building, Orange = Upgrade, Grey = Unit across Tribal → Modern bands) and **(B) Color-Coded Factorium Branch Graph** (Gold = Parent, Red = Magnetic, Blue = Electrical, Green = Chemical, plus `••`/`•••` Town Hall tier dots).
> 5. **Blender 3D Models & Rendered 2D Icons:** Author `.blend` files and export `.glb` meshes (`/public/assets/models/resources/`, `/public/assets/models/neutrals/`, `/public/assets/models/factoriums/`) plus Blender-rendered `.png` icons (`/public/assets/icons/`), importing via Three.js `GLTFLoader`. **CRITICAL DISCLOSURE RULE:** If Blender is unavailable in your environment and real Blender `.blend`/`.glb`/`.png` assets cannot be generated and imported, you **MUST explicitly state this on the VERY LAST LINE of your final response**.
> 6. **Verify & Push:** Run production build + automated tests verifying: (a) Neutral factions spawn in Sandbox/Endless/Wave Defense and NEVER in Campaign, (b) White Barbarian + Wolf leash & clear bounty work, (c) all 6 highlighted mineral veins render with distinct geometry/colors and gather cleanly, (d) Magnetic/Electrical/Chemical Factoriums unlock Shield/Electrical/Concussion Towers in the building tech tree. Commit cleanly and push directly to **`https://github.com/FahmiGF/The-Kingdoms`**.