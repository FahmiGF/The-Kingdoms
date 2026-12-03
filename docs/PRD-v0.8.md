# The Kingdoms v0.8 — "The Sea Update" Production PRD & Engineering Masterplan (Codex Ready)

> **Repository Target:** `https://github.com/FahmiGF/The-Kingdoms`<br>
> **Single Canonical Entry URL:** `http://127.0.0.1:5173/`<br>
> **Core Pillars:** 3 Sea-Focused Maps (80% Sea / 20% Land), Five-Era Naval Fleet Expansion (Tribal Rafts → Classical Port Trading & Copper Ships → Medieval Iron Ships, Bomber Ships & 3-Cap Galleons → Modern Destroyers, Cruisers, Battleships & Submarines), Dynamic Narrative Random Events UI, Toggleable NPC Advisor Tutorial/Hint System, and Cartographic Navy-Teal Settings Menu Template.

---

## 1. Sea-Focused Map Expansion (80% Sea / 20% Land)

Version 0.8 introduces a dual-domain terrain & navigation engine (`LandNavGrid` + `SeaNavGrid`) supporting **3 dedicated Sea-Focused Maps** where **80% of playable tiles are navigable Shallow/Deep Ocean** and **20% are strategic islands, archipelagos, and coastal choke-straits**.

| Sea Map Name | Sea / Land Ratio | Map Size & Topology | Strategic Focus & Environmental Hazards |
| :--- | :--- | :--- | :--- |
| **1. Archipelago of Broken Crowns** | **80% Sea / 20% Land** | `160×160` tiles. 6 medium home islands arranged in a loose ring around 2 resource-rich central volcanic atolls (Iron/Gold/Relics) and narrow shallow straits. | Classic island-hopping 4X warfare. Rewards early **Tribal Raft** scouting, **Classical Port** trade lanes, and **Galleon** blockade control of the central atolls. |
| **2. Shattered Atolls & Trade Straits** | **82% Sea / 18% Land** | `180×180` tiles. Long crescent-shaped outer reefs framing three deep-water trade corridors dotted with tiny fortifiable Lighthouse islets. | Maritime economy & convoy warfare. Ideal for **Trading Boats / Iron Trading Ships**, **Copper Bomber Ship** strait ambushes, and **Submarine** wolfpack hunting in the Modern Era. |
| **3. The Abyssal Ring Sea** | **78% Sea / 22% Land** | `170×170` tiles. One contested fortified inner island citadel surrounded by a vast deep ocean and outer rim outposts (playable in Skirmish, Endless, and Naval Wave Defense). | Large-scale fleet engagements featuring **Destroyers, Cruisers, Battleships**, amphibious landings, and dynamic storm squalls. |

### Water Tile Layers & Naval Pathfinding Spec (`SeaNavGrid.ts`)
* **`CELL_SHALLOW_WATER` (Coastal Shelf):** Navigable by all vessels (including Tribal Rafts and Tiny Boats). Allows coastal **Port / Dock** construction and **Amphibious Disembark** onto adjacent flat beach tiles.
* **`CELL_DEEP_OCEAN` (Open Sea):** **Impassable to Tribal Rafts** (prevents early cheese and motivates Classical Age shipwright tech); navigable by all Classical, Medieval, Renaissance, and Modern vessels.
* **`CELL_LAND` & `CELL_REEF_BLOCKED`:** Strictly impassable (`Infinity`) to ships; circle-vs-AABB shoreline clamping guarantees zero ships clip onto islands or through coastal sea walls/breakwaters.
* **Submarine Depth Layer:** Submarines toggle `SURFACE` / `SUBMERGED` states—when submerged, they are invisible to standard units and ships unless within **Sonar Radius** of a **Destroyer**, **Radar Watchpost**, or **Naval Base**.

---

## 2. Maritime Buildings & Coastal Infrastructure

| Building | Era & Tech Requirement | Placement Rule | Cost (`T/S/F/G/I`) | HP / Arm | Core Naval Function |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tribal Landing / Wooden Dock** | Era I (*Timbercraft* / *Coastal Rafting*) | Shallow water tile adjacent to owned land | `35T, 10F` | `300 / 2` | Builds **Rafts** and **Wooden Tiny Boats**; enables shoreline fishing (`+2 Food/s`). |
| **Maritime Port / Harbor** | **Era II (Classical Age)** — *Maritime Navigation* | Shallow water tile adjacent to owned land | `65T, 55S, 40G` | `750 / 7` | **Hard prerequisite for Sea Trading** (unlocks Naval Trade Routes tab inside the Trading Menu UI starting in Classical Era). Trains Classical ships and repairs docked friendly vessels (`+15 HP/s`). |
| **Medieval Shipyard** | Era III (Medieval Age) — *Iron Hulls & Rigging* | Coastal water tile | `90T, 80S, 60G, 30I` | `1,050 / 9` | Trains **Iron Plated War Ships**, **Galleon Ships (enforces strict 3-ship faction cap)**, **Iron Trading Ships**, and **Copper Bomber Ships**. |
| **Coastal Lighthouse** | Era II (Classical Age) — *Astronomy & Optics* | Coastal land / islet | `55S, 30T, 35G` | `520 / 6` | Reveals `18`-tile ocean fog-of-war; grants nearby friendly ships `+1.0` sea speed and `+10%` Sea Trade profit. |
| **Sea Fortress / Coastal Battery** | Era III–V | Coastal land tile | `110S, 70T, 80G` | `1,400 / 12` | Fires long-range anti-ship cannon/ballista salvos (Range 13, `+75%` dmg vs. naval hulls). |
| **Modern Naval Base & Drydock** | Era V (Modern Era) — *Naval Industrialization* | Deep/shallow coast | `140S, 150I, 180G` | `2,200 / 15` | Constructs **Destroyers, Cruisers, Warships, Battleships, Submarines, Carriers, and Cargo Freighters**; integrates **Coastal Radar & Sonar** (reveals submerged Submarines within 14 tiles). |

---

## 3. Five-Era Naval Fleet Roster & Maritime Trading

> **Sea Trading Unlock Rule:** Naval Trade Routes via **Port** unlock strictly in **Era II (Classical Age)** once a **Maritime Port** is constructed (extending the v0.7 Trading Menu UI with a dedicated **Maritime Port Trade** sub-view).

| Era | Vessel Name | Class / Role | Faction Cap | Cost (`T/S/G/I/F`) | HP / Arm / Spd | Weapons, Cargo & Signature Mechanics |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Era I: Tribal Age** | **Raft** | Basic Coastal Float | Unlimited | `20T` | `80 / 1 / 2.6` | Shallow water only. Carries up to **3 land units** across rivers/channels or harvests coastal fish. Unarmed. |
| **Era I: Tribal Age** | **Wooden Tiny Boat** | Coastal Scout / Skirmisher | Unlimited | `35T, 10F` | `135 / 2 / 3.8` | Shallow water only. Light bow volley (`8 dmg / 1.6s`, Range 5); fast island reconnaissance & carrying 4 light units. |
| **Era II: Classical Age** | **Wooden Plated Copper Boat** | Armored Patrol Craft | Unlimited | `55T, 25G, 15S` | `290 / 6 / 3.6` | Deep-sea capable. Copper-sheathed hull resists fire and light arrows; twin archer decks (`16 dmg / 1.4s`, Range 6). |
| **Era II: Classical Age** | **Medium Ship** | Multi-Role Transport / Escort | Unlimited | `75T, 35G` | `380 / 5 / 3.9` | Deep-sea capable. Carries **10 land units** (including Cavalry & Heroes) for island invasions; equipped with light deck ballista (`20 dmg / 2.2s`). |
| **Era II: Classical Age** | **Trading Boat** | Maritime Merchant *(Classical Port Only)* | Tied to Port Slots | `60T, 40G` | `240 / 3 / 3.7` | **Unlocks Port-to-Port Sea Trading in Classical Age.** Cargo Capacity: **`150` units/trip** (`+35%` Gold payout vs. land caravans across islands). Unarmed; needs escorts. |
| **Era II: Classical Age** | **Copper War Ship** | Classical Frontline Warship | Unlimited | `85T, 55G, 25S` | `460 / 8 / 4.0` | Copper naval ram (**Naval Ram Charge:** `+90%` impact damage on collision) + heavy torsion ballista (`32 dmg / 2.4s`, Range 8). |
| **Era III: Medieval Age** | **Iron Plated War Ship** | Heavy Medieval Line Ship | Unlimited | `95T, 75G, 45I` | `740 / 12 / 3.7` | Reinforced iron-strapped hull (`-30%` incoming arrow/ballista dmg); dual broadside heavy bolts/early swivel cannons (`42 dmg / 2.2s`, Range 9). |
| **Era III: Medieval Age** | **Galleon Ship** | **Exclusive Flagship Capital Ship** | **STRICTLY MAX 3 PER FACTION** | `160T, 160G, 80I` | `1,450 / 16 / 3.4` | **Hard-enforced 3-ship cap per faction** (UI shows `Galleons: X / 3`). Triple-deck sweeping broadside cannons (`35 dmg × 4 / 3.2s`, Range 11), carries **16 land units**, emits **Flagship Aura (`+15%` attack & armor to friendly ships within 8 tiles)**. |
| **Era III: Medieval Age** | **Iron Trading Ship** | Heavy Armored Merchant | Tied to Port Slots | `90T, 85G, 45I` | `580 / 10 / 3.6` | **Upgraded Sea Trade Capacity: `350` units/trip** (`2.3×` Classical Trading Boat). Iron hull shrugs off pirate raids and fires defensive deck swivel guns (`14 dmg / 1.8s`). |
| **Era III: Medieval Age** | **Copper Bomber Ship** | Siege / Explosive Bombard Vessel | Unlimited | `90T, 80G, 35I, 20S` | `520 / 8 / 3.3` | Launches arcing copper-casing incendiary & explosive mortar bombs (`68` AoE splash dmg, `2.8`-tile radius / `4.0s`, Range 13). **`+150%` bonus vs. Ports, Sea Fortresses, and tightly clustered fleets**. |
| **Era IV: Renaissance Era** | **Caravel Explorer** *(Bridge Ship)* | Naval Expedition Ship | Max 3 per Faction | `85T, 75G, 25I` | `480 / 7 / 4.8` | Launches **Outer-Sea Expeditions** directly from Ports (`-20%` duration on Sea Maps; discovers sunken relics & RP caches). |
| **Era IV: Renaissance Era** | **Renaissance Frigate** *(Bridge Ship)* | Fast Broadside Escort | Unlimited | `110T, 100G, 55I` | `860 / 11 / 4.5` | Swift commerce raider & Galleon escort; crisp broadside volleys (`48 dmg / 2.0s`, Range 10). |
| **Era V: Modern Era** | **Destroyer** | Fast Escort / Anti-Submarine Hunter | Unlimited | `110I, 120G, 40S` | `1,150 / 14 / 5.4` | **Active Sonar Sweep** (detects submerged **Submarines** within 14 tiles), rapid deck autocannons (`45 dmg / 1.3s`, Range 12), and **Depth Charges** (`+150%` dmg vs. Submarines). |
| **Era V: Modern Era** | **Cruiser** | Multi-Role Fleet Striker & Anti-Air | Unlimited | `160I, 175G, 60S` | `1,650 / 17 / 4.8` | Medium-heavy guided salvo cannons (`70 dmg × 2 / 2.6s`, Range 14) + Anti-Air Flak umbrella protecting fleets from aerial/arcane strikes. |
| **Era V: Modern Era** | **Modern Warship** *(Guided Frigate)* | Balanced Modern Combatant | Unlimited | `135I, 145G, 50S` | `1,380 / 15 / 5.0` | Long-range precision anti-ship missiles (`85 dmg / 3.0s`, Range 15) + versatile coastal fire-support. |
| **Era V: Modern Era** | **Battleship** | Dreadnought Capital Flagship | Max 4 per Faction | `280I, 300G, 120S` | `3,200 / 24 / 3.8` | Rotating triple-turret 16-inch main batteries (`140` AoE splash dmg × 3 / `4.8s`, Range 18). Shatters coastal fortresses, concrete walls, and enemy surface fleets. |
| **Era V: Modern Era** | **Submarine** | Stealth Torpedo Predator | Unlimited | `140I, 160G, 45S` | `820 / 10 / 4.4` *(Submerged: `3.6`)* | Toggle **Submerge** (invisible except to Destroyers/Radar/Naval Base). Fires **Heavy Torpedoes** (`165` armor-piercing dmg / `4.5s`, Range 11, **`+100%` bonus vs. Battleships, Galleons & Cargo Freighters**). |
| **Era V: Modern Era** | **Amphibious Assault Craft** | Modern Beach-Landing Transport | Unlimited | `95I, 90G` | `920 / 13 / 4.7` | Carries **20 modern troops / Heroes** and deploys them rapidly onto beaches under smoke cover. |
| **Era V: Modern Era** | **Modern Cargo Freighter** | Mega-Capacity Sea Trader | Tied to Port Slots | `120I, 130G` | `1,100 / 11 / 4.3` | **Capacity: `750` units/trip**; automated high-volume Gold & Iron trade routes between Modern Naval Bases/Ports. |
| **Era V: Modern Era** | **Aircraft Carrier** *(Late Modern Capstone)* | Fleet Projection Super-Carrier | Max 2 per Faction | `340I, 380G, 140S` | `2,900 / 19 / 3.9` | Launches autonomous **Strike Squadron** sorties (Range 24) to scout fog-of-war and bomb distant targets/submarines. |

### Naval Visual & Fluid Combat Animations
* **Dynamic Buoyancy & Wake:** Every ship bobs smoothly with ocean wave normals (`pitch`, `roll`, `posY`), carves white foam V-wakes scaling with velocity, and unfurls/furls sails when accelerating/halting.
* **Animated Naval Warfare:** Copper War Ships lean forward on Ram Charges; Galleons & Battleships rock sideways from broadside recoil with muzzle flash smoke clouds; Copper Bomber Ships lob glowing arcing bomb trails; Submarines dive beneath translucent waves leaving a visible periscope & white torpedo bubble lines.

---

## 4. Random Events System & Narrative Event Modal UI

Random Events trigger dynamically every **3 to 6 minutes** (based on Kingdom actions, Era, Sea exploration, Trade volume, or Happiness) to create emergent storytelling and meaningful risk/reward decisions.

### 4.1 Exact Event Modal UI Spec (Matching Reference Image 1)
Replicate the dark, crisp narrative callout design from Reference Image 1 (`image_94a8e9.jpg`):
* **Panel Styling:** Deep obsidian-charcoal frame (`rgba(22, 25, 30, 0.96)`) with a thin brushed-gold beveled border (`1.5px solid #8f7e56`), subtle top-center crest notch, and a **crimson square `[X]` button** in the top-right corner (minimizes/defers event to the left-edge badge without losing it).
* **World-Space Anchor Tail:** Bottom-left triangular callout tail pointing down toward the affected map tile, city, ship, or hero on the 3D canvas (camera smoothly pans toward the event location on open).
* **Narrative Prompt Block:** Centered crisp light-parchment typography (`14–15px`) describing the dilemma in 2–3 tight sentences.
* **Stacked Interactive Choice Buttons:** Full-width dark bordered rows (`min-height: 54px`) with:
  * **Left Circular Emblem:** `32px` icon summarizing the choice theme (e.g., Gold coin + blood drop, Smiley Happiness icon, Anchor/Ship icon, Research scroll, Sword).
  * **Centered Primary Choice Text** (`#e6e2d5`) + optional **Secondary Consequence Line** (e.g., `Take 75 Damage.` underlined by a sleek **diagonal crimson hazard stripe bar** for negative/risk outcomes).
  * **Gold Highlight Border on Hover** + an **Anchored Hover Outcome Tooltip** popping out cleanly below-right of the hovered button showing exact numerical yields (e.g., `+33 😊 Happiness towards the next Celebration.`, `+180 🪙 Gold & +1 Free Trading Boat`, or `-40 🪵 Timber, +60 🔬 RP`).

### 4.2 Sample Random Events Pool (Land, Kingdom & Sea)

| Event Title | Trigger Domain | Choice A (Direct / Aggressive / Material) | Choice B (Diplomatic / Cultural / Merciful) | Optional Choice C (Hero / Tech Special) |
| :--- | :--- | :--- | :--- | :--- |
| **The Exposed Charlatan** | Land / Civic | *Bring the charlatan to justice.* (`Hero/Unit takes 75 Damage`, Gain `+120 Gold` seized wealth) | *Leave justice to the gods.* (`+33 Happiness` towards the next Celebration/Golden Age) | *(If Odin / Athena active)* *Expose his tricks publicly.* (`+45 RP` & `+20 Happiness`, zero damage) |
| **Derelict Ghost Galleon** | Sea / Exploration | *Board and salvage the hull.* (`50%` chance: Gain free damaged **Galleon / Iron War Ship**; `50%` chance: Ambush by Undead Marines) | *Tow the cargo crates back to Port.* (`+140 Gold`, `+60 Timber`, safe) | *(If Sinbad / Hermes active)* *Claim the Captain's Log.* (`+110 RP` + guaranteed Rare Relic) |
| **Monsoon Trade Winds** | Sea / Trade | *Push all Trading Boats to full sail.* (`+40%` Sea Trade speed & Gold for 90s; all active trade boats take `15%` hull wear) | *Shelter fleets inside the Maritime Port.* (`+25%` Port repair rate & `+15 Happiness`) | — |
| **Corsair Blockade Demand** | Sea / Diplomacy | *Refuse and dispatch Warships!* (Spawns Pirate Copper Warships / Raiders; defeating them yields `+220 Gold` & Hero XP) | *Pay safe-passage tribute (`100 Gold`).* (Trade routes remain untouched for 5 minutes) | *(If Mars / Guan Yu active)* *Intimidate their fleet.* (Pirates retreat immediately; `+20` Era Score) |
| **Leviathan in the Deep Strait** | Sea / Deep Ocean | *Hunt the beast with Copper Bombers / Battleships.* (Spawns Sea Monster mini-boss; slaying yields `+250 RP` & Mythic Relic) | *Mark the strait off-limits on naval charts.* (`+10%` permanent ship evasion in that sector) | — |
| **Merchant Guild Dispute** | Land / Trade | *Side with the Road Masons.* (Next 10 **Stone Road** tiles are free; `-10` relation with rival traders) | *Side with the Caravan Masters.* (`+25%` Gold on next 3 Caravans/Trading Boats) | — |

---

## 5. NPC Advisor System (Tutorials & Toggleable Hints)

### 5.1 Advisor Persona & Non-Intrusive UI
* **Visual Presentation:** A compact collapsible **Advisor Portrait Card** anchored at the top-right (below the resource bar) featuring an animated NPC portrait (**Grand Chancellor Aurelius** for Kingdom/Tech, **Admiral Kira** for Sea/Port tips, and **Commander Vane** for Formations/Combat) with a clean speech bubble, **"Show Me [→]"** camera-pan button, **"Dismiss"**, and **"Don't show this tip again"** checkbox.
* **Interactive Tutorial Sequence (New Players / Campaign Stage 1 & Sea Map 1):**
  1. *Foundations:* Building first Wooden Walls/Gate and laying **Wooden Roads (`+1` speed)**.
  2. *Economy & Trade:* Constructing a **Trading Outpost** to unlock the **Trading Menu UI** and dispatching a Caravan.
  3. *Research & Heroes:* Placing a **Library** beside a Cultural building for Adjacency RP and spending **STR/AGI/INT/VIT/CHA/WIS** points on a Mythic Hero.
  4. *Maritime Expansion (v0.8):* Building a **Tribal Dock** for Rafts, advancing to **Classical Age**, constructing a **Maritime Port**, launching a **Trading Boat**, and managing the **3-Galleon cap** in Medieval Era.
  5. *Tactical Mastery:* Using **Wedge Charge**, **Loose Formation**, **Shielded Brace**, and **Destroyer Sonar** against enemy **Submarines**.
* **Smart Contextual Hints:** Fires only when relevant and rate-limited (max 1 hint every 90s): e.g., *"Your Hero has 3 unspent Attribute Points!"*, *"Enemies are massing archers—switch your frontline to Shielded Formation `[C]`!"*, or *"A submerged Submarine was spotted near your Port—deploy a Destroyer!"*.

### 5.2 Advisor Setting Controls (`Settings → Gameplay & Advisor`)
* **Master Toggle:** **`Advisor Hints: [ON / OFF]`** (immediately hides/disables all tutorial popups and hints when `OFF`; persisted in `localStorage`).
* **Advisor Granularity Dropdown:** `Full Interactive Tutorial` · `Smart Hints Only` · `Off`.
* **Reset Button:** `Reset Completed Advisor Tips` (re-enables onboarding tutorials for returning players).

---

## 6. Cartographic Settings Menu Template (Matching Reference Image 2)

Replicate the rich nautical-cartography visual aesthetic and control hierarchy of Reference Image 2 (`image_94fb60.jpg`) across the unified Settings modal (`Menu → Settings` or `[O]` hotkey):

### 6.1 Visual & Styling Spec
* **Backdrop:** Deep ocean-navy gradient (`#082438` → `#0c324a`) overlaid with a low-opacity antique nautical compass/sea-chart watermark (`opacity: 0.14`)—tying seamlessly into **The Sea Update**.
* **Typography & Section Dividers:** Centered luminous **cyan-teal section headers** (`#3bc9c4`, `15px`, thin subtle horizontal divider beneath), **right-aligned teal field labels** (`#4dbdc2`, `13px`), and crisp white/ice-blue option values (`#eef6fb`).
* **Control Components:**
  * **Dropdown Selects:** Dark navy recessed pill (`#092032`, `1px solid #2b6885` border, `#52a8cc` hover glow) with a metallic gold downward chevron (`▼`).
  * **Checkboxes:** Full-row sleek recessed dark bar with a right-aligned **gold-bordered square checkbox** (`#c9a653` border + crisp gold checkmark when active).
  * **Sliders:** Recessed teal-blue track with a circular **brushed-gold metallic knob** and live right-side preset labels (e.g., `Low` / `Medium` / `High` / `Ultra`).
  * **Collapsible Advanced Bar:** Full-width rounded teal-bordered toggle bar (`Show Advanced Options` / `Hide Advanced Options`) separating core display/advisor settings from deep graphics/water controls.

### 6.2 Settings Menu Structure & Fields

| Section Header | Setting Control | Control Type & Values |
| :--- | :--- | :--- |
| **Gameplay & Advisor** *(Top Primary Section)* | **Advisor Hints (Tutorial & Tips)** | **Toggle Checkbox (`ON / OFF`)** — master switch for NPC Advisorical Hints. |
| | **Advisor Mode** | Dropdown: `Full Tutorial` / `Contextual Hints Only` / `Disabled` |
| | **Random Events Frequency** | Dropdown: `Off` / `Rare` / `Standard` / `Chaotic` |
| | **Auto-Pause on Random Event** | Checkbox (`ON / OFF`) |
| **Display & Performance** | **Resolution / Render Scale** | Dropdown: `Native (100%)`, `1920×1080`, `1600×900`, `1280×720`, `75% Scale` |
| | **UI Upscaling** | Checkbox (`ON / OFF`) |
| | **Window Mode** | Dropdown: `Full Screen` / `Borderless` / `Windowed` |
| | **Performance Impact** | Gold-Knob Slider (`Low` → `Medium` → `High` → `Ultra`) |
| | **Memory Impact** | Gold-Knob Slider (`Low` → `Medium` → `High` → `Ultra`) |
| *(Collapsible Divider)* | **`[ Show / Hide Advanced Options ]`** | Full-width cyan-bordered toggle button |
| **Advanced Graphics Settings** | **Vertical Sync / Frame Limiter** | Checkbox + Dropdown (`Disabled`, `30 FPS`, `60 FPS`, `120 FPS`, `144 FPS`) |
| | **Anti-Aliasing** | Dropdown: `Off`, `FXAA`, `MSAA 4X`, `MSAA 8X` |
| | **High-Resolution Asset Textures** | Checkbox (`ON / OFF`) |
| | **High-Quality Visual Effects** | Dropdown: `Low`, `Medium`, `High` |
| **Lighting & Shadows** | **Bloom & Dynamic Lighting** | Dual Checkboxes (`ON / OFF`) |
| | **Shadows & Shadow Resolution** | Checkbox + Dropdown (`1024×1024`, `2048×2048`, `4096×4096`) |
| **Terrain & Overlay** | **Terrain Quality & High-Detail Clutter** | Dropdown (`Low–High`) + Checkboxes (*High-Res Geometry, Textures, Ambient Occlusion, Screen-Space Overlay*) |
| **Water *(Sea Update Core)*** | **High-Resolution Water** | Checkbox (`ON / OFF` — toggles animated wave shader & foam wakes) |
| | **High-Quality Water Shader** | Checkbox (`ON / OFF`) |
| | **Water Reflections** | Dropdown: `Off`, `1 Pass`, `2 Passes`, `4 Passes` |
| **Animated Units & Leaders** | **Animation & Portrait Quality** | Dropdown: `Low`, `Medium`, `High` (controls Hero/Advisor portrait motion & unit LOD) |
| **Audio & Adaptive Music** | **Master / Music / SFX / Advisor Voice** | 4 Gold-Knob Sliders (`0%`–`100%`) + Mute Checkbox (`[M]`) |

---

## 7. Blender 3D Naval Asset Pipeline & Codex Push Directive (v0.8)

1. **Dual-Domain Sea Maps & Pathfinding (`src/sim/SeaNavGrid.ts`):** Build the 3 Sea-Focused Maps (`80%` sea / `20%` land), enforcing shallow-only Tribal Raft rules, deep-ocean sailing, shoreline clamping, amphibious landing zones, and Submarine Stealth + Destroyer Sonar mechanics.
2. **Ports & Complete Five-Era Naval Roster (`src/data/ships.ts`, `src/sim/NavalSystem.ts`):**
   * Era I: `Raft`, `Wooden Tiny Boat` (from Tribal Dock).
   * Era II: `Wooden Plated Copper Boat`, `Medium Ship`, `Trading Boat` (**Port Sea Trading unlocks here**), `Copper War Ship` (from Classical Maritime Port).
   * Era III: `Iron Plated War Ship`, `Galleon Ship` (**enforce strict cap of 3 per faction**), `Iron Trading Ship` (higher capacity), `Copper Bomber Ship`.
   * Era IV: `Caravel Explorer`, `Renaissance Frigate`.
   * Era V: `Destroyer`, `Cruiser`, `Modern Warship`, `Battleship`, `Submarine`, `Amphibious Assault Craft`, `Modern Cargo Freighter`, `Aircraft Carrier`.
3. **Random Events System (`src/sim/RandomEventSystem.ts` + `EventModal.tsx`):** Match Reference Image 1 (`image_94a8e9.jpg`) with dark gold-trimmed callout frame, world-space anchor tail, red `[X]`, left circular icons, red hazard-bar penalty indicators, and floating hover outcome tooltips.
4. **NPC Advisor System (`src/ui/AdvisorSystem.tsx`):** Implement interactive tutorial quests + contextual hints controlled cleanly by the `Advisor Hints: ON / OFF` setting.
5. **Cartographic Settings Menu (`src/ui/SettingsModal.tsx`):** Implement the exact Reference Image 2 (`image_94fb60.jpg`) ocean-navy map-textured template with gold-knob sliders, gold-bordered checkboxes, cyan section headers, `Show/Hide Advanced Options`, Water shader/reflection controls, and the `Advisor Hints` toggle.
6. **Blender 3D Pipeline & Mandatory Disclosure Rule:** Author and export `.blend → .glb` naval ship hulls, ports, lighthouses, and coastal fortresses into `/public/assets/models/naval/` and import via Three.js `GLTFLoader`. **CRITICAL DISCLOSURE RULE:** If Blender is unavailable in your environment and real `.blend/.glb` assets cannot be generated and imported, you **MUST explicitly state this on the VERY LAST LINE of your final response**.
7. **Verification & GitHub Push:** Run build + automated tests verifying: (a) 80%-sea map generation & shallow vs. deep ocean blocking, (b) Classical Port unlock gate for Sea Trading, (c) strict max-3 Galleon enforcement per faction, (d) Submarine stealth/Destroyer sonar detection, (e) Random Event modal choices & Advisor `ON/OFF` persistence. Commit cleanly and push directly to **`https://github.com/FahmiGF/The-Kingdoms`**.
