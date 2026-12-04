# The Kingdoms v1.3 — "High-Fidelity Blender Assets, Spell Factory, Ranged Corps & Foraging Economy Update" PRD (Codex / ChatGPT Ready)

> **Repository Target:** `https://github.com/FahmiGF/The-Kingdoms`
>
> **Single Canonical Entry URL:** `http://127.0.0.1:5173/`
>
> **Core Pillars:** Higher-Fidelity Blender PBR Asset Pipeline (Upgraded Poly Budgets, Normal/Roughness/AO Maps, LODs), **Spell Factory** & 5 Tactical Spells (**Meteor, Thunderstorm, Whirlwind, Rage Buff, Acid Rain**), Dedicated Ranged / Archer Progression (**Slinger → Archer → Crossbowman**), and **Basic Worker** Foraging & Livestock Economy (**Berry Bushes, Sheep Farm, Cow Farm, Pig Farm, Hunting Camp** & complementary food structures).

---

## 1. Higher-Fidelity Blender 3D Graphical Asset Pipeline

To elevate *The Kingdoms* from stylized low-poly placeholders to crisp, richly detailed 3D visuals, v1.3 upgrades the Blender authoring and Three.js rendering pipeline (`scripts/generate_assets.py` & `src/render/AssetManager.ts`):

### 1.1 Upgraded Asset Quality & Poly-Budget Standards
| Asset Category | Upgraded Poly Budget (LOD0) | Required Blender Modifiers & Detail Pass | PBR Texture & Material Maps (`1024×1024` / `2048×2048` Atlas) |
| :--- | :--- | :--- | :--- |
| **Units, Archers & Basic Workers** | `3,500 – 6,500 tris` | Beveled armor plates, sculpted cloaks/quivers, articulated hands/weapons, distinct headgear, weighted skeletal rigs (`Armature`). | `BaseColor`, `Normal` (baked cloth folds & chainmail), `Roughness`, `Metallic`, `Ambient Occlusion`. |
| **Mythic Heroes & Asian Generals** | `6,500 – 10,000 tris` | Heroic silhouette details, layered pauldrons, flowing physics-ready capes, ornate weapon engravings, emissive rune/aura channels. | `2048×2048` PBR set + `Emissive` mask for mythic glow. |
| **Buildings, Farms & Spell Factory** | `4,500 – 12,000 tris` | Individual roof shingle ridges, timber framing beams, stone masonry bevels, interior window glow, animated props (cauldrons, windmills, fences, livestock pens). | Baked `Ambient Occlusion` crevices, `Normal` masonry/wood grain, `Roughness` variation (wet stone, matte thatch, polished metal). |
| **Livestock, Wildlife & Bushes** | `1,200 – 2,800 tris` | Rounded organic silhouettes for **Sheep, Cows, Pigs, Deer/Boars**, clustered multi-leaf **Berry Bushes** with distinct red/blue fruit clusters. | Soft subsurface-style matte albedo + vertex-color wind sway on foliage. |

### 1.2 Runtime Graphics & LOD Integration
* **3-Tier LOD (`THREE.LOD`):** Export `LOD0` (close-up), `LOD1` (`50%` decimated at `35+` tiles), and `LOD2` (`25%` decimated at `70+` tiles) inside each `.glb` so large armies and detailed farms stay locked at `60 FPS`.
* **Lighting & Post-Processing:** Pair `ACESFilmicToneMapping` with subtle `PMREMGenerator` environment reflections (making metallic armor, Copper/Gold/Magnetite veins, and Spell Factory crystals gleam), contact shadows under units/livestock, and optional Bloom (controlled in the v0.8 Cartographic Settings Menu).
* **Mandatory Coding-AI Disclosure Rule:** The implementing agent **must attempt to generate and export real high-fidelity `.blend → .glb` assets via Blender CLI (`bpy`) and import them via `GLTFLoader`**. If Blender is unavailable in the runtime environment and real Blender assets cannot be generated and imported, the agent **MUST explicitly state this on the VERY LAST LINE of its final response**.

---

## 2. The Spell Factory & Tactical Spells System

### 2.1 The Spell Factory Building
| Property | Specification |
| :--- | :--- |
| **Building Name** | **Spell Factory** *(Upgrades: Tier I Alchemical Brew-House → Tier II Grand Arcane Foundry → Tier III Astral Spire)* |
| **Era & Tech Requirement** | **Era II (Classical Age)** — *Arcane Brewing* (unlocked via Library / Research Center) |
| **Cost & Build Time** | `75 Timber, 65 Stone, 50 Gold, 25 Copper` · `26s` |
| **HP / Armor** | `680 HP / 6 Armor` |
| **Visuals (Blender)** | Ornate stone-and-copper spire with a bubbling luminous cauldron, floating crystal rings, and colored vapor plumes matching the currently brewing spell. |
| **Core Mechanic** | Players **brew and store up to 5 Spells** (expandable to 8 at Tier III) in a dedicated **Spell Tray** right above the bottom dock (`[1–5]` or click-to-cast). Casting a spell displays a **3D targeting AoE ring** on the battlefield (`Left-Click` to cast, `Right-Click/Esc` to cancel) and triggers a per-spell global cooldown. |

### 2.2 Complete Five-Spell Roster

| Spell Name | Era Unlock | Brew Cost & Time | Radius & Duration | Exact Gameplay Effect & Tactical Role | Visual & Audio Choreography |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Meteor** | Era III (*Medieval Age*) | `80 Gold, 35 Stone, 20 Coal` · `25s` | `4.5`-tile radius · Instant + `4s` burn | **Heavy Siege & Cluster Obliterator:** Calls down a blazing asteroid after a `1.4s` warning shadow. Deals **`240` burst damage** at epicenter (`140` outer ring), **`+100%` bonus damage vs. Walls, Towers & Siege**, knocks back surviving infantry, and leaves a scorched crater dealing `15 fire dmg/s` for `4s`. | Glowing red target sigil → streaking fiery meteor trail → massive shockwave ring, camera shake, cracking rock & deep bass boom SFX. |
| **2. Thunderstorm** | Era II (*Classical Age*) | `60 Gold, 25 Copper` · `20s` | `6.0`-tile radius · `8.0 seconds` | **Anti-Armor & Anti-Air Area Denial:** Summons a rolling dark stormcloud that strikes random enemy units/ships/aircraft inside the zone with **10 lightning bolts** (`45` armor-piercing shock dmg each, **`+75%` bonus vs. Iron/Steel Armor, Ships & Air units**) and briefly stuns struck targets for `0.6s`. | Swelling dark cloud bank above zone, flashing blue-white jagged lightning forks, rain sheets, rolling thunderclap SFX. |
| **3. Whirlwind** | Era II (*Classical Age*) | `50 Gold, 20 Timber` · `18s` | `3.8`-tile radius · `6.5 seconds` | **Crowd Control & Formation Disruptor:** Spawns a roaming cyclone that pulls enemy light/medium infantry inward, **breaks Wedge Charges & Shielded Brace**, reduces enemy movement speed by `60%`, deflects incoming enemy arrows (`50%` miss chance), and deals `18 dmg/s`. | Spinning translucent vortex funnel kicking up swirling leaves, dust, and debris + howling wind rush SFX. |
| **4. Rage Buff** | Era II (*Classical Age*) | `55 Gold, 20 Food` · `16s` | `5.5`-tile radius · `10.0 seconds` | **Allied Army Power Surge:** Envelops all friendly ground, naval, and air units inside the ring in a crimson-gold aura granting **`+40%` Attack Damage**, **`+35%` Attack Speed**, **`+25%` Movement Speed**, and **Fear/Slow Immunity** for `10s`. | Pulsing crimson-gold ground rune ring, rising aura embers around buffed units, war-drum + battle-cry swell SFX. |
| **5. Acid Rain** | Era III (*Medieval Age* — *Chemical Factorium* synergy) | `70 Gold, 25 Coal, 20 Bronze` · `22s` | `5.5`-tile radius · `9.0 seconds` | **Armor-Melting DoT Zone:** Blankets the target area in corrosive emerald rain dealing **`22` corrosive dmg/s** and applying **Corroded** (`-50%` Armor for `10s`, stripping Stone/Iron/Concrete defense). Ideal opener right before an Archer volley or Cavalry Wedge Charge. | Toxic green-yellow overcast mist, sizzling acid droplets, bubbling green ground puddles + hissing corrosion SFX. |

---

## 3. Expanded Ranged / Archer Troops Roster

Expanding the land military line with three distinct, historically grounded ranged classes that all utilize **Loose Formation (`[X]`)** and parabolic ballistic projectiles (`ProjectileSystem.ts`):

| Unit Name | Era & Trained At | Cost | HP / Arm / Spd | Attack, Range & Fire Rate | Tactical Role & Hard Counters |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Slinger** | **Era I (Tribal Age)** — *Barracks / War Hall* | `20 Food, 10 Timber, 5 Stone` | `75 / 1 / 4.3` | `10` blunt dmg · Range `6.5` · `1.3s` | **Cheap Early Skirmisher & Anti-Scout:** Uses zero Gold; slings smooth stones that deal **`+35%` bonus damage vs. enemy Archers, Pigeons, Hawks & unarmored raiders**. Fast kiting speed. |
| **2. Archer** | **Era II (Classical Age)** — *Archery Range / Barracks* | `35 Food, 25 Timber, 10 Gold` | `110 / 2 / 4.0` | `17` piercing dmg · Range `8.5` · `1.2s` | **Core Versatile Ranged Infantry:** Balanced range, rate of fire, and mobility. Excels in **Loose Formation (`[X]`)** against infantry swarms, **Eagles/Owls**, and unshielded flankers. Can garrison inside **Stone Towers** & **Fortresses** for extra volleys. |
| **3. Crossbowman** | **Era III (Medieval Age)** — *Archery Range / Arsenal* | `45 Food, 30 Timber, 25 Gold, 10 Iron` | `145 / 5 / 3.5` | `34` heavy bolt dmg · Range `9.0` · `2.1s` | **Heavy Anti-Armor Marksman:** Slower reload and movement, but heavy steel bolts **ignore `50%` of enemy Armor** and deal **`+40%` bonus damage vs. Shielded Infantry, Heavy Knights, Iron Plated Eagles & Demons**. |

---

## 4. Basic Worker, Foraging & Livestock Husbandry Economy

### 4.1 The "Basic Worker" Unit
| Property | Specification |
| :--- | :--- |
| **Unit Name** | **Basic Worker** *(Trained at Town Hall / First Castle from Era I; Cost: `30 Food`, `12s`)* |
| **Stats** | `85 HP / 1 Arm / Spd 3.7` · Emergency self-defense tool strike (`5 dmg / 1.5s`). |
| **Carry Capacity** | `15` resources per trip (upgradable to `25` via *Feudal Guilds* / *Wheelbarrow* tech). |
| **Core Capabilities** | 1. **Forage** wild **Berry Bushes** & mushrooms.<br>2. **Tend** **Sheep, Cow, and Pig Farms**.<br>3. **Hunt** wild deer/boars from a **Hunting Camp**.<br>4. **Harvest** Timber, Stone, Gold Ore, Coal, Copper, Bronze, Iron, Aluminium, and Magnetite via the v1.1 **`Gather [G]`** subcategory Command Card.<br>5. **Construct & Repair** all buildings, walls, gates, and roads. |

### 4.2 Foraging, Livestock Farms & Hunting Economy Matrix

| Source / Building | Era Unlock | Cost (`T/S/F/G`) | Worker Slots | Food Output & Renewable Mechanic | Visual & Gameplay Identity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Berry Bushes** *(Natural Map Node)* | Era I (Map Spawn) | Free (Natural) | Up to 4 Workers | Fast early-game **Foraging** (`+2.2 Food/s` per worker, `300 Food` per bush cluster). Slowly regrows berries over `120s` if left un-cleared. | Vibrant green leafy clusters dotted with red/purple berries; Basic Workers kneel and basket-forage with rustling leaf particles. |
| **Hunting Camp** | Era I (*Foraging*) | `30 Timber` | Up to 3 Workers | Placed near wild **Deer / Boar** herds. Workers become temporary **Hunters** (short bow/spear, `8 dmg`), harvesting **`+3.4 Food/s`** (highest early food burst) + small **Leather/Gold** bonus (`+0.3 Gold/s`). | Rustic timber lean-to with drying racks, campfire, and patrolling wildlife herds within `12` tiles. |
| **Sheep Farm** | Era I (*Pastoralism*) | `35 Timber, 15 Food` | Up to 2 Workers | Steady, low-cost renewable food (**`+3.0 Food/s`**) + passive **Wool Trade Bonus** (`+0.5 Gold/s` when linked to a **Trading Outpost**). | Wooden fenced pasture with 4 animated grazing woolly sheep (gentle head-bob and wandering AI inside the pen). |
| **Pig Farm** | Era II (*Animal Husbandry*) | `45 Timber, 20 Stone, 15 Food` | Up to 2 Workers | Rapid-breeding high-density meat yield (**`+4.2 Food/s`**) in a compact `2×2` footprint; requires nearby **Farm / Granary** for optimal `+15%` feed synergy. | Mud-and-timber sty pen with feeding troughs and 4 animated trotting/snouting pigs. |
| **Cow Farm** *(Cattle Ranch)* | Era II (*Animal Husbandry*) | `60 Timber, 30 Stone, 25 Food` | Up to 3 Workers | Premium late-game livestock output (**`+5.8 Food/s`**) + grants **`+5%` Kingdom Happiness** (dairy/beef surplus) and supplies leather for **Swift Leather Owls** & **Cavalry Stables**. | Large fenced pasture with red-roofed barn shed, hay bales, water trough, and 4 animated grazing cows. |
| **Orchard & Bakery** *(Complementary Food)* | Era III (*Crop Rotation*) | `60 Timber, 45 Stone, 25 Gold` | Up to 2 Workers | Converts Wheat/Farm surplus into refined rations (**`+5.0 Food/s`** + `+8%` Happiness across nearby houses). | Blossoming fruit trees beside a stone brick oven emitting warm chimney smoke. |

*(Update Worker `Gather [G]` Submenu to include **`Forage Bushes [U]`** and **`Tend Farms / Hunt [F]`** so players can direct **Basic Workers** with one hotkey.)*

---

## 5. Direct Codex / ChatGPT Implementation & Push Directive (v1.3)

Copy and pass this directive alongside `the_kingdoms_v1_3_spells_archers_foraging_prd.md` to implement v1.3 cleanly and push to **`https://github.com/FahmiGF/The-Kingdoms`**:

> **INSTRUCTIONS FOR CODEX / CHATGPT — THE KINGDOMS v1.3**
>
> Implement **The Kingdoms v1.3** inside the repository (`http://127.0.0.1:5173/`) and verify every item:
> 1. **Higher-Fidelity Blender 3D Asset Pipeline:** Upgrade `scripts/generate_assets.py` and `AssetManager.ts` to higher poly budgets (`3.5k–12k tris` LOD0 with `LOD1/LOD2`), full PBR maps (`BaseColor`, `Normal`, `Roughness`, `Metallic`, `AO`), animated livestock/bushes, and crisp Spell Factory/Archer/Worker models exported to `/public/assets/models/` and loaded via `GLTFLoader`. **CRITICAL DISCLOSURE RULE:** If Blender is unavailable in your environment and real Blender `.blend`/`.glb` assets cannot be generated and imported, you **MUST explicitly state this on the VERY LAST LINE of your final response**.
> 2. **Spell Factory & 5 Tactical Spells (`src/sim/SpellSystem.ts`, `src/ui/SpellTrayHUD.tsx`):** Implement the **Spell Factory** building (Era II unlock, brews/stores up to 5–8 spells) and all 5 targetable AoE spells with 3D targeting rings, VFX, and volume-scaled SFX:
>    * **Meteor** (heavy burst + wall/siege bonus + burning crater)
>    * **Thunderstorm** (rolling cloud + 10 armor-piercing/anti-air/anti-ship lightning strikes)
>    * **Whirlwind** (roaming vortex disrupting formations, slowing enemies, deflecting arrows)
>    * **Rage Buff** (allied `+40%` dmg, `+35%` atk speed, `+25%` move speed, slow immunity)
>    * **Acid Rain** (corrosive DoT + `-50%` enemy armor debuff)
> 3. **Expanded Ranged / Archer Troops (`src/data/units.ts`):** Implement **Slinger** (Era I, cheap anti-scout/anti-archer), **Archer** (Era II, versatile ranged + tower garrison), and **Crossbowman** (Era III, heavy armor-piercing anti-shield/anti-knight), all wired into **Loose Formation `[X]`**, parabolic arrow physics, and bow/sling SFX.
> 4. **Basic Worker, Foraging & Livestock Economy (`src/sim/EconomySystem.ts`, `src/data/buildings.ts`):** Implement the **Basic Worker** unit, natural regenerating **Berry Bushes** (foraging), **Hunting Camp** (with wild deer/boar herds), **Sheep Farm**, **Pig Farm**, **Cow Farm** (with animated grazing livestock inside pens), and **Orchard & Bakery**, synced with the `Gather [G]` Worker Command Card, Index/Collection, and Official Fandom Wiki.
> 5. **Verify & Push:** Run production build + automated tests verifying: (a) Spell Factory brewing, targeting, and all 5 spell effects/timers, (b) Slinger/Archer/Crossbowman stats and armor-piercing math, (c) Basic Worker foraging from Berry Bushes, Hunting Camps, and Sheep/Pig/Cow Farms, and (d) zero regressions to wall-blocking, roads, sea, air, or Campaign Stage 1. Commit cleanly and push to **`https://github.com/FahmiGF/The-Kingdoms`**.