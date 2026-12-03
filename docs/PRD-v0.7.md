# The Kingdoms v0.7 — PRD & Development Masterplan: Kingdom-Maker UI, Road Logistics, Trading System, Fluid Combat, Expanded Roster & Survival Modes

Building directly on the single-URL architecture (`[http://127.0.0.1:5173/](http://127.0.0.1:5173/)`), five-era progression, airtight wall-blocking pathfinding, and Blender 3D asset pipeline established in v0.3–v0.6, version **v0.7** upgrades *The Kingdoms* into a high-polish **Civilization + Kingdom Maker RTS**. This release introduces a reference-faithful **Kingdom-Maker HUD** with in-world timers and quest pills, an expanded **Civic/Fortress/Trade Building** suite, a **Wooden (`+1` speed) & Stone (`+2` speed) Road System**, a **Trading Outpost–gated Trading Menu UI**, **fluid combat choreography and arcing Fortress/Arrow Tower volleys**, **4 new asymmetric factions** (10 total), **8 new global Mythological Heroes** (18 total), and two dedicated replayable modes: **Endless Mode** and **Wave Defense Mode**.

---

### 1. Kingdom-Maker HUD & In-World UI Upgrade

Adapting the clean spatial hierarchy shown in the target reference (`image_941e03.jpg`), the HUD reserves over **85% of the viewport** for the sunlit 3D battlefield while keeping every command one click away and replacing irrelevant mobile stubs (`Store`, `Family`) with real *The Kingdoms* systems.

| HUD Zone | Visual Layout & Interactive Controls |
| --- | --- |
| **Top Resource Bar** | Full-width navy-slate bar displaying crisp icons and counters for **Food**, **Timber**, **Stone**, **Iron**, **Gold**, **Research Points (`RP`)**, and **Population (`Pop/Cap`)**, with hover tooltips showing live `+income/s` and road/trade bonuses. |
| **Top-Left Kingdom Crest** | Shield banner crest displaying current **Faction Emblem**, **Town Hall Era Badge (`I–V`)**, **Total Army Power**, **Happiness Smiley (`%`)** (opens Tax/Ration popover), and active **Hero Portrait** shortcut. |
| **In-World Building Progress Bars** | Floating world-space pills anchored directly over active construction, upgrades, or research (e.g., `Lv 3 · 01:45 · [⚡ Boost / Rally]`), keeping status legible directly on the map without blocking camera pans. |
| **Left Edge Rail** | Circular radial progress badges for **Active Expeditions (`30s / 1m / 2m`)** and **Wave Countdown**, stacked directly above a compact **Active Quest / Objective Pill** (e.g., `Build a Trading Outpost 0/1 [→]` or `Survive Wave 5 Boss [→]`) that pans the camera to the target on click. |
| **Right Edge Rail** | Compact vertical edge-tabs for **Events / Era Crisis**, **Trade (`[G]` — unlocked via Trading Outpost)**, **Active Hero / Skill Tree (`[K]`)**, and **Menu / Official Fandom (`Esc`)**, anchored above the signature **Floating Circular `Build` Orb** in the lower-right corner. |
| **Bottom Alert Strip & Mail** | Translucent dark ticker bar directly above the bottom dock reporting combat breaches, completed caravans, and diplomacy alerts, paired with a wax-sealed **Diplomacy & Trade Inbox Envelope** on the right. |
| **Very Bottom Dock (Strictly 6 Buttons)** | Six evenly spaced, non-overlapping heraldic tiles: **1. Realm** *(Map / Roads / Borders)* · **2. Keep** *(Fortress, Era & Tax Ledger)* · **3. Armies** *(Squads & Wedge/Loose/Shielded Formations)* · **4. Trade** *(Trading Menu UI & Caravans)* · **5. Heroes** *(18 Mythic Heroes, Attributes & Skill Trees)* · **6. Diplomacy** *(10 Factions & Alliances)*.


**Categorized Build Drawer (Triggered by Floating `Build` Orb):**

* Opens a bounded two-row drawer right above the bottom dock with sub-category tabs (`All`, `Roads`, `Fortifications`, `Trade`, `Economy`, `Cultural & Tech`, `Military`, `Faction`) and a right-aligned search bar.
* Every item renders as a fixed-width two-line card (`flex: 0 0 auto; min-width: 158px; height: 62px`) so labels and resource badges never overlap at any screen resolution.



---

### 2. Expanded Buildings & Visual Asset Restoration

#### 2.1 New Buildings Across Trade, Civic, Economy & Defense

To support full kingdom building, concentric fortress layouts (as seen in the diamond-ring keep of `image_941e03.jpg`), and deep trade logistics, v0.7 introduces 12 new structures alongside existing Walls, Gates, Libraries, Cultural buildings, and Siege batteries.

| Building | Category | Era & Tech Requirement | Cost (`T/S/F/G/I`) | HP / Arm | Core Gameplay Function |
| --- | --- | --- | --- | --- | --- |
| **Trading Outpost** | Trade | Era I (*Cartography* or *Barter*) | `50T, 30S, 25G` | `460 / 4` | **Hard prerequisite** to unlock the **Trading Menu UI**; spawns physical Trade Caravans and links to road tiles. |
| **Grand Bazaar / Market Hall** | Trade | Era II (*Currency & Markets*) | `65T, 55S, 45G` | `580 / 5` | Increases Caravan capacity (`+2` routes), cuts Spot Market fee from `15%` to `6%`, generates `+4 Gold/s`. |
| **Caravan Stables** | Trade / Logistics | Era II (*Stirrups & Cavalry*) | `55T, 35S, 40G` | `490 / 4` | Grants `+15%` movement speed to all Trade Caravans and mounts; auto-spawns 2 light escorts per route. |
| **Fortress / Central Citadel** | Defense | Era III (*Heavy Masonry*) | `140S, 80T, 100G` | `2,200 / 14` | Heavy multi-turret stronghold; fires **synchronized 4-arrow salvos** (Range 11, `18 dmg × 4 / 1.8s`), garrison up to 10 units, projects a `+15%` defense aura. |
| **Arrow Tower** | Defense | Era I–III *(Upgrades: Wood → Stone → Bastion)* | `35T` *(I)* / `55S, 15T` *(II)* | `420 / 4` → `850 / 10` | Rapid-fire anti-infantry tower with visible archer model; fires fast arcing arrows (`14→26 dmg / 0.95s`, Range `8→10`), `+40%` bonus vs. unarmored raiders & fairies. |
| **Spike Moat / Barricade** | Defense | Era II (*Stone Masonry*) | `15T, 15S` | `300 / 4` | Placed outside walls; slows enemy movement by `45%` and cancels enemy cavalry **Wedge Charge** momentum. |
| **Sawmill** | Economy | Era I (*Timbercraft*) | `40T, 15S` | `380 / 3` | Drop-off point for lumberjacks; boosts Timber gathering within 8 tiles by `+30%`. |
| **Stone Quarry** | Economy | Era I (*Stone Quarrying*) | `45T, 20F` | `480 / 6` | Placed on rock outcrops; extracts `+3.5 Stone/s` passively + `+35%` Stone worker efficiency. |
| **Iron Smeltery / Foundry** | Economy | Era III (*Deep Mining*) | `70S, 50T, 45G` | `620 / 7` | Refines Iron ore (`+2.5 Iron/s`); required for Plate Armor, Siege Weapons, and Era IV–V upgrades. |
| **Windmill & Granary** | Economy | Era II (*Crop Rotation*) | `50T, 30S` | `440 / 4` | Animated spinning sails; boosts all Farms within 7 tiles by `+35%` Food output and raises Pop Cap by `+12`. |
| **Apothecary / Field Hospital** | Civic | Era II (*Scholasticism / Medicine*) | `45T, 40S, 35G` | `460 / 4` | Continuously heals friendly units and Heroes within 8 tiles (`+8 HP/s`) when out of combat. |
| **Tavern / Royal Inn** | Civic | Era II (*Civic Drama*) | `55T, 35S, 30G` | `480 / 4` | Raises Kingdom Happiness by `+10%`, accelerates Hero revival by `20%`, and attracts mercenary/traveler quests. |

#### 2.2 Visual Asset & Environment Restoration Standard

To match the crisp, vibrant readability of `image_941e03.jpg` and replace earlier washed-out yellow tiles and cone-pawn meshes:

* **Sunlit Biome Terrain:** Textured rolling meadow greens (`#4f7736` → `#7ca544`) with ACES Filmic lighting, warm directional shadows, clustered broadleaf/pine groves with wooden trunks, and smooth curved roads instead of harsh grid blocks.
* **Concentric Auto-Tiled Fortifications:** 4-bit `N/E/S/W` wall auto-tiling automatically generates seamless straight runs, cylindrical/square corner bastion towers, and recessed gatehouses so players can build clean diamond or ring fortresses effortlessly.
* **Blender 3D Pipeline:** Author articulated `.blend` models (separate torso, head, limbs, weapons, shields, mounts, spinning windmill sails, and rotating tower/ballista parts) and export compressed `.glb` files into `/public/assets/models/` loaded via Three.js `GLTFLoader`. If Blender is unavailable in the coding agent's environment, the implementing agent must explicitly disclose that on the **very last line** of its final report.



---

### 3. Road System (Wooden Roads `+1` Speed & Stone Roads `+2` Speed)

Roads turn spatial city-planning into a tangible tactical and economic advantage—accelerating army redeployment across a walled kingdom, speeding up worker drop-offs, and increasing Trading Caravan profit per minute.

#### 3.1 Road Tier Specifications

| Road Tier | Era & Tech Requirement | Cost Per Tile | Build Time | Movement Speed Bonus | `NavGrid` Path Cost Weight | Additional Strategic Bonus |
| --- | --- | --- | --- | --- | --- | --- |
| **Unpaved Grass / Dirt** | Default | Free | Instant | `+0` | `1.00` | Baseline terrain traversal. |
| **Wooden Road** *(Timber Plankway)* | Era I (*Timbercraft*) | `3 Timber` | `1.5s` | **`+1.0` flat speed** | **`0.72`** | Fast early-game road linking Town Hall → Farms → Trading Outpost → Wooden Gates. |
| **Stone Road** *(Paved Highway)* | Era II (*Stone Masonry*) | `5 Stone, 1 Timber` *(Upgrade from Wood: `4 Stone`)* | `2.5s` | **`+2.0` flat speed** | **`0.55`** | Rapid heavy-infantry & cavalry redeployment; grants **`+15%` Caravan Gold yield** when connecting a Trading Outpost to a Map Border / Allied Market. |

#### 3.2 Engineering & Pathfinding Rules

1. **Effective Speed Calculation:** Every simulation tick, sample the unit's current tile in `NavGrid`:

$$\text{effectiveSpeed} = (\text{baseSpeed} + \text{roadBonus} + \text{heroAgiBonus}) \times \text{formationMultiplier}$$



where `roadBonus = 1.0` on **Wooden Road** and `roadBonus = 2.0` on **Stone Road** (applying to all ground units, Workers, Travelers, Trade Caravans, and Heroes; capped cleanly against anti-tunneling swept collision).
2. **Road-Preferring A* Pathfinding:** Because road tiles lower `NavGrid` traversal cost (`0.72` for Wood, `0.55` for Stone vs. `1.00` for grass), units and caravans naturally funnel onto paved highways and march cleanly through friendly **Wooden/Stone Gates** without ever overriding `CELL_BLOCKED` wall boundaries or anti-diagonal corner-cutting rules.


3. **Drag-to-Paint & Auto-Tiling:** Selecting Wooden or Stone Road in the Build Drawer enables click-and-drag L-path painting with live cost preview, 4-bit `N/E/S/W` junction auto-tiling (straights, curves, T-junctions, crossroads), and seamless connection thresholds under Gates.

---

### 4. Trading System, Trading Outpost Requirement & Trading Menu UI

#### 4.1 Hard Unlock Requirement ("Trading Outpost" First)

* At match start, the **Trade** button in the 6-button bottom dock (and right-edge rail) shows a subtle padlock badge.
* Clicking **Trade** before constructing a **Trading Outpost** displays a non-intrusive callout: *"Construct a **Trading Outpost** (`50T, 30S, 25G`) to unlock Market Exchange and Faction Caravans"*, pins a left-edge quest tracker pill (`Build a Trading Outpost: 0/1 [→]`), and highlights the **Trading Outpost** inside the Build Drawer.
* Once the **Trading Outpost** finishes construction (with an animated flag raise and trade cart parked beside it), the **Trading Menu UI (`[G]`)** unlocks permanently for the match (if all Trading Outposts are destroyed, active trading pauses until one is rebuilt).

#### 4.2 Trading Menu UI Specification (4-Tab Command Modal)

| Tab | Features & Mechanics |
| --- | --- |
| **1. Spot Exchange (Live Market)** | Instant buy/sell sliders for **Food, Timber, Stone, Iron, and Aether** priced in **Gold** (`×10`, `×50`, `×100` quick buttons). Prices follow a live supply/demand curve (bulk buying drives price up by `+4%` per `100` units and slowly mean-reverts over `60s`). Base exchange fee is `15%`, reduced to `6%` after building a **Grand Bazaar**. |
| **2. Faction Trade Routes (Physical Caravans)** | Lists all discovered non-hostile factions (Humans, Elves, Dwarves, Spirits, Fairies, Steppe Nomads, etc.) with their **Import Demand** (pays `+30%` Gold) and **Export Surplus** (cheaper resources or bonus RP). Clicking **"Dispatch Caravan"** physically spawns a horse-drawn wagon at your **Trading Outpost** that rides along your **Wooden (`+1`) / Stone (`+2`) Roads** to the map trade gate/allied outpost and returns with Gold & goods. |
| **3. Escort & Risk Ledger** | Shows every active Caravan's live route progress bar, road speed multiplier, cargo value, and ambush threat level. Players can attach 1–4 escort units (or a Hero like **Sinbad** / **Hermes**) to defend wagons from Goblin, Demon, or Nomad highway raids. |
| **4. Rare Goods & Relic Broker** | Refreshes every 3 minutes (faster with higher Era & Grand Bazaar). Spend surplus Gold to purchase **Expedition Maps** (boosts next Expedition success by `+20%`), **Research Codices** (`+40 RP`), **Mercenary Squad Contracts**, or **Hero Relics**. |

---

### 5. Fluid Fighting Animations & Projectile Combat System

To completely eliminate stiff, static sliding and lifeless combat, v0.7 implements a **Continuous Blended Animation Controller (`CombatAnimSystem.ts`)** paired with a **Ballistic Projectile & Impact Engine (`ProjectileSystem.ts`)**.

#### 5.1 Fortress, Arrow Tower & Siege Shooting Animations

* **Fortress / Central Citadel Multi-Volley:** Corner crenellation archers visibly pivot toward the closest threats, draw bows in unison, and fire **4-arrow arcing volleys**. Each turret maintains an independent target so the Fortress can suppress multiple attackers simultaneously.
* **Arrow Tower Rapid-Fire:** Perched archer model rotates smoothly (`slerp` yaw) to track moving enemies, performs a 3-stage bow draw (`pull → hold 0.1s → release + arm recoil`), and launches crisp feathered arrows.
* **Parabolic Ballistic Arrow Physics:**
* Every arrow/bolt moves along a smooth parabolic trajectory:

$$\mathbf{p}(u) = \text{lerp}(\mathbf{p}_{\text{start}}, \mathbf{p}_{\text{target}}, u) + \hat{\mathbf{y}} \cdot 4 H u (1 - u)$$



where $u \in [0, 1]$ and $H$ scales with shot distance (`0.8` tiles for close shots, up to `4.5` tiles for long arcs).
* Arrow meshes orient nose-first along the instantaneous velocity tangent $\frac{d\mathbf{p}}{du}$, emit tapered alpha-faded motion trails, and **stick briefly (`1.5s`) into terrain, shields, or walls** on impact with crisp spark/splinter particles.


* **Stone Ballista & Stone Catapult Mechanics:** Ballista bow arms flex back with visible winch tension before snapping forward with a heavy piercing bolt; Catapult arms whip through a `110°` arc with counterweight recoil, launching flaming/stone boulders that trigger dust-ring shockwaves and screen micro-shake on impact.

#### 5.2 Fluid Unit Fighting Movement & Choreography

* **Cross-Faded Pose Blending (Zero Snapping):** Every articulated limb (`pelvis`, `torso`, `head`, `armL`, `armR`, `legL`, `legR`, `weapon`, `shield`, `mount`) interpolates smoothly toward target keyframes using frame-rate-independent exponential damping (`lerpFactor = 1 - Math.exp(-blendRate * dt)`, `blendRate = 14–22`) across `IDLE ↔ WALK ↔ SPRINT/CHARGE ↔ COMBAT_READY ↔ ATTACK ↔ BLOCK/RECOIL ↔ DEATH`.
* **Dynamic Combat Footwork (Not Frozen Statues):**
* When two melee units engage, they assume a lowered **Combat Stance** (knees bent, shield/blade angled forward) and execute subtle **micro-strafing / weight shifting** around their engagement arc so fights look alive and organic.
* During an attack swing, the attacker performs a **forward step-in lunge** (`+0.25` tile offset along facing vector), coordinated hip-and-shoulder twist (`torso.rotY`), full weapon arc sweep with a glowing **slash ribbon mesh**, and smooth weight recovery back to stance.


* **Responsive Hit Feedback & Micro-Juice:**
* Heavy hits, **Wedge Charges**, and Hero abilities trigger a `35–50ms` localized **hit-stop** freeze frame on the colliding pair, `90ms` directional emissive hit-flash, knockback impulse (blocked with metallic spark burst when hitting a braced **Shielded Formation**), and floating crisp damage numbers.


* **Fluid Locomotion & Road Sprint Visuals:** Moving on **Wooden (`+1`)** or **Stone (`+2`) Roads** visibly increases stride cadence, forward lean, cape flutter, and rhythmic footstep/hoof dust puffs so players immediately *feel* the speed upgrade.

---

### 6. Expanded Factions Roster (10 Total Asymmetric Factions)

Alongside the 6 existing factions (**Humans — Hungary Kingdom**, **Goblin Horde**, **Elves**, **Demons**, **Spirits**, and **Fairies**), v0.7 adds **4 new factions** with unique personalities, economy bonuses, and unit lines:

| New Faction | AI Personality & Diplomacy | Signature Attributes & Mechanics | Signature Units & Unique Building |
| --- | --- | --- | --- |
| **7. Dwarves** *(Ironclad Clans)* | **Stalwart Trader & Master Builder.** Values fair trade contracts, stone architecture, and long-term alliances; holds permanent grudges against anyone who raids their caravans or breaks treaties. | **Master Masons:** Stone Walls, Stone Roads, and Fortresses gain `+25%` HP and `-15%` Stone cost. **Guild Metallurgy:** `+25%` Gold profit from Iron trades at the **Trading Outpost**. | **Units:** Rune-Shield Guard, Axethrower, Steam-Cannonier, Ironclad Thane *(Elite)*. **Building:** *Runic Forge* (upgrades melee armor & siege damage). |
| **8. Undead Legion** *(Ashen Necropolis)* | **Relentless Silent Expansionist.** Ignores standard morale/Happiness; rarely engages in standard diplomacy (only Dark Pacts with Demons or reluctant truces with Spirits). | **Grave Harvest:** `25%` of slain biological enemies near Necromancers rise as temporary Skeletal Levies. **Tireless March:** Units suffer zero fatigue and immune to fear/morale debuffs; weak to Fire/Sun/Spirit magic. | **Units:** Skeleton Spearman, Bone Archer, Necromancer, Death Knight *(Elite — Wedge Charge)*. **Building:** *Boneyard Crypt* (auto-generates levies over time). |
| **9. Steppe Nomads** *(Golden Khaganate)* | **Opportunistic Raider & Mercenary.** Respects speed and wealth; will either escort your Trade Caravans for Gold or raid unguarded roads if you appear weak. | **Thunder of the Steppe:** All mounted units gain `+1.0` base speed (stacks with **Wooden/Stone Roads**!) and build **Wedge Charge** `30%` faster. **Mobile Camp:** Economy tents can pack up and relocate. | **Units:** Horse Archer *(fires while moving in Loose Formation)*, Steppe Lancer, Shaman Rider, Noyan Warlord *(Elite)*. **Building:** *Khan's Yurt Pavilion*. |
| **10. Draconic Order** *(Scaled Dominion)* | **Proud Hoarder.** Demands tribute from weak neighbors; respects kingdoms with high Gold reserves, World Wonders, and Mythic Heroes. | **Dragon's Hoard:** Gains `+1%` unit attack damage for every `250 Gold` stored in the Treasury (up to `+25%`). **Scaled Hide:** Innate `20%` fire/explosive resistance. | **Units:** Kobold Slinger, Drake-Scale Halberdier, Pyromancer Acolyte, Wyvern Knight *(Elite — respects wall-ward boundaries)*. **Building:** *Hoard Vault* (generates Gold interest). |

---

### 7. Expanded Mythological Heroes Roster (18 Total Legends)

Expanding the existing 10 Mythic Heroes (**Thor, Hermes, Athena, Mars, Sinbad, Al-Hakim, Paul Bunyan, Thunderbird, Sun Wukong, Anubis**), v0.7 introduces **8 new global mythological heroes**—all supporting full **STR / AGI / INT / VIT / CHA / WIS** level-up stat allocation and the 3-branch **Hero Skill Tree**:

| Hero | Mythology / Culture | Role & Archetype | Base Stats *(STR/AGI/INT/VIT/CHA/WIS)* | Signature Active & Strategic Kingdom Passive |
| --- | --- | --- | --- | --- |
| **Odin** | **Norse** | All-Father Strategist / Science & Vision | `11 / 10 / 18 / 12 / 16 / 19` | **Gungnir Volley (Active):** Throws an unerring spear that pierces lines and marks targets (`+25%` damage taken). **Huginn & Muninn (Passive):** Reveals fog-of-war in a wide radius and boosts Library/Cultural RP output by `+20%`. |
| **Hercules** | **Greek** | Raw-STR Titan / Wall & Boss Slayer | `20 / 10 / 6 / 19 / 11 / 6` | **Twelve Labors Slam (Active):** Leaps into melee dealing massive shockwave knockback and `+100%` damage to Bosses & Gates. **Nemean Hide (Passive):** Blocks `30%` of incoming arrow/ballista damage. |
| **King Arthur** | **Arthurian / British** | Fortress & Shield-Wall Defender | `14 / 11 / 10 / 16 / 19 / 13` | **Excalibur's Radiance (Active):** Restores morale and grants nearby allies in **Shielded Formation** invulnerability to knockback + `+35%` armor for 10s. **Round Table (Passive):** Fortress & Arrow Towers fire `20%` faster within his province. |
| **Amaterasu** | **Japanese** | Sun Goddess / Healing & Anti-Darkness | `8 / 12 / 17 / 11 / 17 / 18` | **Solar Dawn (Active):** Bathes battlefield in sunlight, healing allies (`180 HP`) while burning Undead and Demons. **Radiant Culture (Passive):** Doubles Cultural Adjacency RP bonuses and boosts Happiness by `+15%`. |
| **Gatotkaca** | **Indonesian (Javanese Wayang)** | Iron-Bone Vanguard / Shock Tank | `18 / 14 / 8 / 19 / 13 / 9` | **Brajamusti Impact (Active):** Skyward leap followed by a shattering iron-fist ground slam that stuns enemies in a 4-tile radius. **Otot Kawat Tulang Besi (Passive):** `+8` innate Armor and `25%` resistance to melee crits & Wedge Charges. |
| **Quetzalcoatl** | **Aztec / Mesoamerican** | Wind Serpent / Road & Trade Master | `10 / 17 / 16 / 11 / 15 / 16` | **Feathered Tempest (Active):** Creates a tailwind corridor granting allies `+3.0` speed and deflecting enemy arrows. **Wind of Commerce (Passive):** All **Wooden & Stone Roads** grant an extra `+0.5` speed and Trade Caravans earn `+25%` Gold. |
| **Gilgamesh** | **Mesopotamian** | King of Uruk / Builder & Duelist | `17 / 13 / 11 / 16 / 16 / 10` | **Gate of Babylon (Active):** Unleashes a fan of golden projectiles shredding grouped formations. **Walls of Uruk (Passive):** All Walls, Gates, and World Wonders build `30%` faster and cost `15%` less Stone. |
| **Guan Yu** | **Chinese** | Cavalry Wedge General / Frontline Cleaver | `18 / 13 / 10 / 15 / 17 / 11` | **Green Dragon Sweep (Active):** Wide mounted guandao arc dealing heavy cleave damage and resetting **Wedge Charge** cooldown on kill. **Red Hare Momentum (Passive):** Mounted units near Guan Yu gain `+1.5` speed and `+30%` Charge Attack damage. |

---

### 8. New Game Modes: "Endless Mode" & "Wave Defense Mode"

Both modes launch seamlessly from the unified **Menu / Intermission Hub** (`[http://127.0.0.1:5173/](http://127.0.0.1:5173/)` → **Start Game**) alongside Campaign and Sandbox.

#### 8.1 Endless Mode (Infinite 4X Civilization & Kingdom Builder)

* **Design Loop:** Play without an artificial match-end screen across a large procedural continent (`180×180` tiles) containing multiple AI kingdoms, neutral ruins, resource deposits, and trade gates.
* **Post-Modern Scaling:** After completing Era V (Modern Era), players unlock repeatable **Future Technologies** (*Hyper-Masonry*, *Autonomous Logistics*, *Aether Mastery*, *Global Trade Consortium*) that scale stats infinitely.
* **Dynamic World Crises (Every 15 Minutes):** Rotating empire-wide events test the player's kingdom economy and defenses—e.g., *Abyssal Rift Surge* (Demon portals open), *The Great Blight* (Farm yield halves—forcing reliance on the **Trading Outpost**), *Khaganate Stampede* (Nomad Wedge Cavalry raids), or *Undead Eclipse* (prolonged night cycle).
* **Persistence:** Full save/load JSON export support plus persistent **Highest Era Score & Years Survived** tracking.

#### 8.2 Wave Defense Mode (Tactical Concentric-Fortress Survival)

* **Map Topology:** Inspired directly by `image_941e03.jpg`, the player starts inside a central valley plateau with a Tier I Keep and four cardinal road approaches leading from enemy spawn gates.


* **Phase Cadence:**
1. **Prep Phase (`45 seconds`, skippable for `+25` Bonus Gold):** Construct concentric **Wooden/Stone Walls, Gates, Arrow Towers, Fortresses, Ballistae, and Catapults**; pave **Wooden (`+1`) and Stone (`+2`) Roads** behind walls so reserve squads sprint rapidly to whichever flank is pressured; construct a **Trading Outpost** to buy emergency Stone/Iron/Mercenaries between waves.
2. **Combat Wave:** Enemies march from 1 to 4 directions with fluid combat animations and airtight gate-breach pathfinding. Adaptive music shifts automatically from **Idle** → **Combat** → **Boss Wave**.


3. **Boss Waves (Every 5th Wave — Wave 5, 10, 15, 20...):** Massive multi-faction siege assaults led by an enemy **Mythic Hero** (e.g., Wave 5: *Goblin Chieftain*; Wave 10: *Mars's Cavalry Wedge*; Wave 15: *Abyssal Demon Overlord*; Wave 20: *Gatotkaca & Siege Artillery Coalition*).
4. **Between-Wave Boon Draft:** Clearing a wave awards **Research Points (RP)**, **Hero XP**, and a **3-Choice Royal Boon Card** (e.g., *"All Arrow Towers fire +1 arrow"*, *"Stone Roads grant +1 extra speed"*, *"Free Trading Caravan arrival"*).


* **Victory / High-Score Loop:** Endless survival past Wave 25 with escalating enemy tiers, Wave Mutators (*Night Fog*, *Siege Focus*, *Swarm Rush*), and a local **Wave Defense Leaderboard** (Highest Wave, Kills, Damage Mitigated by Walls, Selected Hero).

---

### 9. Implementation Roadmap & Coding-Agent Directive (v0.7)

Pass the checklist below to your coding agent to implement v0.7 cleanly and push to **`[https://github.com/FahmiGF/The-Kingdoms](https://github.com/FahmiGF/The-Kingdoms)`**:

1. **Kingdom-Maker UI Overhaul (`src/ui/`):** Match `image_941e03.jpg`'s spatial layout—top resource strip, top-left crest/era/power/happiness, in-world floating build/upgrade progress bars, left-edge timers + quest pill (`Build a Trading Outpost 0/1`), right-edge quick tabs + lower-right floating **Build** orb, bottom event ticker + envelope, and strictly **6 bottom dock buttons** (`Realm`, `Keep`, `Armies`, `Trade`, `Heroes`, `Diplomacy`) with zero text overlap.


2. **Road System (`NavGrid.ts` + `RoadAutoTiler.ts`):** Implement drag-paintable **Wooden Roads (`+1` speed, `NavGrid` weight `0.72`)** and **Stone Roads (`+2` speed, `NavGrid` weight `0.55`)** with 4-bit auto-tiling and seamless gate connections while preserving airtight wall blocking and anti-corner-cutting tests.


3. **Trading Outpost & Trading Menu UI (`TradeSystem.ts` + `TradeModal.tsx`):** Gate the **Trading Menu UI** behind building a **Trading Outpost**; implement live supply/demand Spot Exchange, physical road-following **Trade Caravans** with Escorts, and the Rare Goods/Relic Broker.
4. **Fluid Fighting Animations & Projectiles (`CombatAnimSystem.ts` + `ProjectileSystem.ts`):** Add smooth damped state blending (`Idle ↔ Walk ↔ Sprint ↔ Combat Stance ↔ Lunge Attack ↔ Block ↔ Death`), micro-strafing melee footwork, slash ribbons, hit-stop micro-freezes, and parabolic tangent-aligned arrow volleys shot visibly from **Fortresses**, **Arrow Towers**, **Ballistae**, and **Catapults**.
5. **Expanded Content Registries (`src/data/`):** Add the 12 new buildings (Fortress, Arrow Tower, Trading Outpost, Grand Bazaar, Sawmill, Quarry, Smeltery, Windmill, Apothecary, Tavern, Stables, Spike Moat), 4 new factions (**Dwarves, Undead Legion, Steppe Nomads, Draconic Order**), and 8 new Mythological Heroes (**Odin, Hercules, King Arthur, Amaterasu, Gatotkaca, Quetzalcoatl, Gilgamesh, Guan Yu**).
6. **Endless & Wave Defense Modes (`src/modes/`):** Wire both modes into the single-URL **Start Game** menu (`[http://127.0.0.1:5173/](http://127.0.0.1:5173/)`) with Prep Timers, Boon Drafts, Boss Waves, World Crises, Adaptive Music triggers, and spoiler-safe **Index/Collection** + **Official Fandom** sync.


7. **Blender Asset Pipeline & Verification:** Generate/export articulated `.blend → .glb` assets into `/public/assets/models/` and import via Three.js `GLTFLoader`; if Blender is unavailable in the build environment, explicitly state that on the **very last line** of the final response. Run build + wall-containment + road-speed + trade-gate tests, then commit and push to **`[https://github.com/FahmiGF/The-Kingdoms](https://github.com/FahmiGF/The-Kingdoms)`**.