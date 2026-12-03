# The Kingdoms v1.0 — "Command, Combat & Diplomacy Update" Production PRD (ChatGPT / Codex Ready)

> **Repository Target:** `https://github.com/FahmiGF/The-Kingdoms`
>
> **Single Canonical Entry URL:** `http://127.0.0.1:5173/`
>
> **Core Pillars:** Expanded Multi-Domain Attack Animations & Volume-Synced Combat Audio (Swords, Arrows, Planes, Ships, Siege, Magic), Master & Sub-Channel Volume Settings, Hall-of-Commanders Selection Screen with Asian Generals (**Yi Sun-sin** & more), Unified Single-Window 4-Category Tech Tree (**Production, General, Defense, Offense**), Full Diplomacy Screen with Strength Rank, Trade Hover-Gold Previews & Undiscovered `(?)` Faction Locks, and Missing Unit Classes & Buildings completing the v0.3–v0.9 ecosystem.

---

## 1. Expanded Attack Animations & Multi-Domain Combat Audio Engine

Every land, sea, and air attack must pair **distinct multi-phase visual choreography** with **layered spatial Web Audio SFX** routed cleanly through the Settings Mixer.

### 1.1 Attack Animation Matrix (Land, Sea, Air & Siege)

| Combat Domain / Weapon | Pre-Attack (Anticipation) | Strike / Release (Active Frame) | Impact, Recoil & VFX Polish |
| :--- | :--- | :--- | :--- |
| **Swords, Spears & Axes** *(Infantry, Heroes, Generals)* | Rear-foot weight shift, hip twist (`±0.45 rad`), blade pulled back over shoulder/side. | Forward lunge step (`+0.25` tile), full torso follow-through, sweeping luminous **slash ribbon arc mesh** trailing the blade. | `40ms` hit-stop on heavy/crit strikes, directional metallic sparks (vs. armor/shield) or red hit-flash, knockback recoil, smooth return to combat guard. |
| **Bows, Crossbows & Arrow Towers** | Smooth `slerp` facing toward target, elbow draws bowstring back (`0.25s`), brief aim hold (`0.08s`). | Crisp arm release recoil, feathered parabolic arrow spawns aligned along velocity tangent with soft white wind trail. | Arrows visibly stick into terrain, wooden walls, or shields for `1.5s`; splinter burst on wood, metallic clang sparks on braced **Shielded Formations**. |
| **Cavalry Wedge Charge** | Horses lower heads, riders couch lances horizontally, speed dust trail intensifies. | Lance tips ignite with kinetic streak ribbon at `chargeMeter >= 0.75`; leaping front-hoof impact frame. | Shockwave dust ring + enemy infantry knocked back `1.5` tiles (or violent shield-deflection sparks if hitting braced **Shielded Formation**). |
| **Naval Broadsides, Rams & Torpedoes** *(Rafts → Battleships & Submarines)* | Warship turns broadside or angles copper ram forward; Battleship turrets rotate independently onto target bearing. | Sequential cannon muzzle flash blooms + white gunpowder smoke puffs; Copper Bomber Ships lob burning mortar arcs; Submarines emit white bubble torpedo tracks. | Ship hull visibly **rolls sideways from broadside recoil** (`±0.14 rad`), tall water-column splash plumes on sea misses, splinter/fireballs on hull hits. |
| **Avian Strikes & Napalm** *(Pigeons, Hawks, Eagles, Fiery Eagles)* | Wings fold sleekly backward, beak/talons angle downward into steep dive vector. | Fast swoop pass with wing-flare brake at lowest altitude; **Pigeon** drops white splat blob; **Oily Fiery Eagle** releases trailing ignited oil drops. | Feather flutter particles on talon hits; spreading flickering orange **Napalm fire decals** + rising black smoke over the 6s burn zone. |
| **Planes, Helicopters, Apaches & Jets** *(Wright Plane → Stealth Bomber)* | Fixed-wing planes bank smoothly into attack run (`roll ±0.65 rad`); Apaches pitch nose down (`+0.22 rad`) while hovering; Stealth Bomber opens ventral bay doors. | Wing/chin muzzle-flash strobe bursts (tracer streaks), whistling falling iron bombs, or smoking contrail air-to-air/anti-armor missiles. | Multi-ring fiery explosion spheres, shockwave ground scorch marks, brief camera micro-shake on Heavy Plane / Stealth Bomber hits. |
| **Fortresses, Ballistae, Catapults & Magic** | Ballista bow arms flex back under winch tension; Catapult arm cranks down; Mages/Druids/Heroes raise staves with expanding ground rune rings. | Snapping siege release recoil, glowing spell projectiles/lightning bolts (**Thor / Thunderbird**), and synchronized 4-arrow Fortress volleys. | Masonry dust craters, chain-lightning forks, arcane ring bursts, and emerald healing waves. |

### 1.2 Combat Audio Suite & Settings Volume Mixer Architecture

All sound effects and music pass through a structured **Web Audio GainNode Hierarchy** (`src/audio/AudioManager.ts`) so adjusting any slider in the Settings Menu updates volume in real time with zero clicks or pops (`gain.setTargetAtTime(value, ctx.currentTime, 0.03)`):

```text
[Sound Sources]
  ├── Music Stems (Menu / Idle / Combat / Boss) ──► musicGain ──┐
  ├── Combat & Attack SFX (Swords/Arrows/Ships/Planes) ──► sfxGain ──┼──► masterGain ──► ctx.destination
  ├── Environment & Ambience (Ocean/Wind/Birds/City) ──► ambientGain ──┤
  ├── UI Clicks, Parchment, Trade Coins, Tech Unlock ──► uiGain ──┤
  └── NPC Advisor & Commander Callouts ──► voiceGain ──┘
```

#### Audio Settings Panel Sliders (Integrated into Cartographic Settings Menu)
* **Master Volume** (`0%–100%`, default `80%`) + Global Mute Checkbox (`[M]` hotkey)
* **Music Volume** (`0%–100%`, default `70%`)
* **Combat & Weapon SFX Volume** (`0%–100%`, default `85%`)
* **Environment & Ambience Volume** (`0%–100%`, default `65%`)
* **UI & Notification Volume** (`0%–100%`, default `75%`)
* **Advisor & Voice Volume** (`0%–100%`, default `85%`)

#### Specific Attack Sound Synthesis / Asset Profiles (with Pitch & Distance Attenuation)
Every attack SFX uses subtle randomized pitch variation (`±8%`), voice polyphony capping (max 6 concurrent hits per weapon group to prevent clipping in huge battles), and camera-distance attenuation:
* **Swords / Blades:** Crisp metallic ring (`1.8–4.2 kHz` bandpass shimmer) + sharp whoosh transient + heavy impact thud on flesh/armor or resonant shield clang.
* **Arrows / Ballistae:** Elastic bowstring twang (`220 → 110 Hz` pitch drop) + high-pass air whistle + sharp wood/shield thwack on impact (heavier low-end snap for **Stone Ballista**).
* **Ships (Cannons / Ram / Torpedo / Bombs):** Deep booming black-powder cannon roar (`60–140 Hz` punch + filtered white-noise crackle), timber crunch + splash for **Copper War Ship** rams, pressurized sonar ping + muffled underwater torpedo blast for **Submarines**, and crackling explosive splash for **Copper Bomber Ships**.
* **Planes & Air Units:** Fluttering wing whoosh + screech for **Eagles/Hawks** (and cheeky splat for **Pigeons**), sputtering wooden piston hum + grenade pop for **Wrights Brother Plane**, rhythmic twin-prop buzz + rapid staccato autocannon (`12 Hz`) for **Iron/Heavy Planes**, rhythmic rotor thump (`thwop-thwop-thwop`) + 30mm chain gun for **Helicopter/Apache**, and roaring jet afterburner flyby + missile lock/whoosh for **Fighter Jet / Stealth Bomber**.

---

## 2. Commander Class Selection & Progress Screen + Asian Generals

### 2.1 Visual Layout Specification (Recreated from Reference Image 1)
Build `src/ui/CommanderSelectionModal.tsx` to match the clean, prestigious **Hall of Progress & Leader Grid** aesthetic of Reference Image 1:
* **Backdrop:** Deep imperial navy (`#08243b` → `#0c314e`) patterned with a faint translucent hexagonal map watermark (`opacity: 0.12`) and subtle scrolled outer trim.
* **Top Section — "Victory Progress" Banner:**
  * Centered title `Victory Progress` in crisp silver-white typography.
  * Row of **6 circular ornate laurel-wreathed medallions** hanging over vertical swallowtail silk ribbons:
    1. **Trade / Economic Victory** *(Purple/Gold Briefcase-Chest Emblem)*
    2. **Cultural Victory** *(Teal/Gold Chalice-Monument Emblem)*
    3. **Domination Victory** *(Crimson/Gold Sword & Shield Emblem)*
    4. **Diplomatic Victory** *(Blue/Gold Winged Dove Emblem)*
    5. **Science Victory** *(Navy/Gold Atom-Astrolabe Emblem)*
    6. **Endless / Wave Survival Victory** *(Silver/Blue Hourglass Emblem)*
  * Earned victories shine in vivid gold & enamel; unearned victories render dimmed in desaturated translucent blue-grey.
* **Main Section — "Commander & General Progress" Medallion Grid:**
  * Centered title `Commander Class Selection` with compact Class Filter pills (`All`, `Land General`, `Naval Admiral`, `Air Marshal`, `Mythic Hero`, `Economic/Civic`) right below.
  * Dense, tidy grid of **circular portrait medallions** (`72px × 72px`, 9–11 per row, scrollable vertically).
  * **Unlocked / Mastered Commanders:** Vibrant full-color portraits framed in polished gold rims with a tiny corner Class icon badge.
  * **Locked / Unplayed Commanders:** Darkened low-contrast navy-tinted silhouettes (`filter: grayscale(85%) brightness(0.45)`) with unlock hint on hover.
  * **Selection Drawer / Footer Bar:** Clicking any circular portrait highlights it with a pulsing gold ring and expands a sleek bottom/side **Commander Dossier** displaying their **Commander Class**, **Region/Era**, **6 Core Stats (`STR / AGI / INT / VIT / CHA / WIS`)**, **Signature Abilities**, and a **`Select Commander`** confirm button.

### 2.2 New Historical Asian Generals Roster (Joining the 18 Mythic Heroes)

All Asian Generals are selectable as your **Lead Commander** (providing kingdom-wide Command Class passives + deploying on the battlefield as a levelable Lv 1–20 champion with attribute & skill points):

| General / Commander | Origin | Commander Class | Base Stats *(STR/AGI/INT/VIT/CHA/WIS)* | Signature Active & Kingdom Command Passive |
| :--- | :--- | :--- | :--- | :--- |
| **Admiral Yi Sun-sin** | **Korea (Joseon)** | **Grand Naval Admiral** *(Sea Master)* | `13 / 12 / 19 / 15 / 18 / 19` | **Crane Wing Formation (Active):** Nearby friendly ships snap into a crescent volley formation gaining `+35%` broadside damage & `+30%` hull armor for 12s.<br>**Turtle Ship Doctrine (Passive):** All ships gain `+20%` HP & fire resistance; increases the **Galleon Ship** cap from `3` to `4` for your faction; never loses morale when outnumbered. |
| **Sun Tzu** | **China** | **Master Strategist** *(Tactics & Espionage)* | `9 / 12 / 20 / 10 / 17 / 20` | **Art of War (Active):** Instantly reveals all enemy units (including **Swift Leather Owls** & **Submarines**) for 10s and reduces enemy armor by `25%`.<br>**Know Thy Enemy (Passive):** `+25%` **Wedge / Loose / Shielded / Phalanx** formation bonus effectiveness and `-15%` Research Point cost on Offense & Defense techs. |
| **Gajah Mada** | **Indonesia (Majapahit)** | **Archipelago Unifier** *(Amphibious & Trade)* | `16 / 13 / 15 / 16 / 19 / 15` | **Palapa Oath (Active):** Inspires land and sea units simultaneously (`+30%` attack speed & `+2.0` movement speed for 12s).<br>**Nusantara Maritime Empire (Passive):** **Maritime Ports** and **Trading Outposts** generate `+25%` Gold; disembarking units from ships deal `+30%` shock damage for 8s. |
| **Oda Nobunaga** | **Japan (Sengoku)** | **Gunpowder Warlord** *(Offense & Innovation)* | `15 / 14 / 17 / 13 / 16 / 12` | **Three-Line Volley (Active):** Ranged infantry, Arquebusiers, and Arrow Towers fire at `2.0x` rate for 8s.<br>**Tenka Fubu (Passive):** Unlocks **Black Powder**, **Iron Ships**, and **Air/Firearms** techs `20%` cheaper; conquered settlements yield `+50%` plunder Gold & RP. |
| **Takeda Shingen** | **Japan (Sengoku)** | **Cavalry Marshal** *(Wedge Specialist)* | `17 / 16 / 16 / 15 / 17 / 13` | **Fūrinkazan (Active):** Switches squad buff between *Swift as Wind* (`+3` speed), *Fierce as Fire* (`+40%` Wedge Charge dmg), or *Immovable as Mountain* (`+50%` Shielded Brace).<br>**Red Cavalry (Passive):** Cavalry charge cooldown reduced by `35%`. |
| **Genghis Khan** | **Mongolia** | **Steppe Conqueror** *(Mobility & Logistics)* | `18 / 18 / 15 / 16 / 19 / 12` | **Thunder of the Horde (Active):** Summons rapid Horse Archer flanks and grants all mounted & air units `+25%` speed.<br>**Yam Relay Network (Passive):** **Wooden (`+1`) & Stone (`+2`) Roads** cost `40%` less and grant an additional `+0.5` speed; Trade Caravans immune to low-tier bandit ambushes. |
| **Trần Hưng Đạo** | **Vietnam (Đại Việt)** | **Defensive Tactician** *(River & Guerrilla)* | `14 / 15 / 18 / 15 / 18 / 17` | **Bạch Đằng Stakes (Active):** Deploys hidden iron-tipped spikes in coastal shallow water or road chokepoints that immobilize and heavily damage enemy ships/cavalry.<br>**Homeland Bastion (Passive):** Friendly **Walls, Gates, Sea Fortresses & Spike Moats** gain `+30%` HP and reflect `20%` damage. |
| **Zhuge Liang** | **China (Shu Han)** | **Arcane & Siege Engineer** *(Tech & Production)* | `8 / 11 / 20 / 10 / 16 / 19` | **Repeating Crossbow & Wind Call (Active):** Towers and Ballistae fire double bolts while tailwind pushes friendly ships/planes `+35%` faster.<br>**Sleeping Dragon (Passive):** `+25%` passive **Library / Cultural RP** output and `-20%` build time on all Siege & Air structures. |
| **Saladin** | **West Asia (Ayyubid)** | **Chivalrous Sovereign** *(Diplomacy & Desert)* | `15 / 14 / 16 / 15 / 20 / 18` | **Banner of Mercy & Resolve (Active):** Heals all nearby squads for `25%` max HP and cleanses Napalm/Burn debuffs.<br>**Honorable Reputation (Passive):** Starts with `+25` Diplomacy Attitude & **Very High Reliability**; **Trading Agreements** yield `+20%` extra Gold. |
| **Shivaji Bhonsle** | **India (Maratha)** | **Fortress & Naval Raider** *(Mountain & Coast)* | `15 / 17 / 17 / 14 / 18 / 16` | **Ganimi Kava (Active):** Grants nearby squads and ships `8s` of ambush stealth & `+40%` flank damage.<br>**Sea Forts of Konkan (Passive):** Coastal Fortresses & Arrow Towers build `30%` faster and cost `20%` less Stone. |

---

## 3. Unified Single-Window Technology Skill Tree (Reference Image 2)

### 3.1 Exact Visual Layout Specification (War Thunder–Style Single-Window Tree)
Recreate the crisp, information-dense multi-column vertical progression tree shown in Reference Image 2 (`image_e7ce0c.png`) inside **`src/ui/TechTreeModal.tsx`** so the player sees **all four categories simultaneously in one window** without tab-switching:
* **Window Chrome:** Dark charcoal-slate full-screen modal (`rgba(20, 25, 32, 0.96)`) with thin steel dividers.
* **Top Domain Filter Bar:** Slim tabs across the top (`All Unified Tree`, `Land`, `Sea`, `Air`, `Special / Wonders`) + Search input on top-right + live `RP` balance & current active research indicator.
* **Left Vertical Era Rail:** Divides the single canvas horizontally into **5 clearly labeled Rank/Era bands** separated by thin horizontal divider lines:
  * **Rank I — Tribal Age**
  * **Rank II — Classical Age**
  * **Rank III — Medieval Age**
  * **Rank IV — Renaissance Era**
  * **Rank V — Modern Era**
* **4 Main Vertical Category Columns (Left to Right) + 1 Right-Side "Unique / Elite & Relics" Pane:**
  1. **PRODUCTION** *(Economy, Mining Veins, Roads, Trade, Refineries)*
  2. **GENERAL** *(Town Hall Eras, Libraries, Culture, Diplomacy, Expeditions)*
  3. **DEFENSE** *(Walls, Gates, Towers, Fortresses, Sea Batteries, Anti-Air)*
  4. **OFFENSE** *(Formations, Siege, Naval Warships, Aerial Birds/Planes/Jets)*
  5. **ELITE / SPECIAL (Right Split Pane, dark gold accent)** *(Faction Elites, Exclusive 3-Cap Galleon / Stealth Bomber Permits, World Wonders)*
* **Tech Node Cards & Arrows:**
  * Each node is a compact horizontal card (`150px × 52px`) featuring: left thumbnail icon, bold tech title, bottom-right `RP` cost (`120 RP`) + Era rating tag (`I–V`), and an inline progress fill bar while actively researching.
  * **Color-Coded Node & Arrow States:**
    * **Researched / Unlocked:** Muted steel-teal card (`#2a4452`) with bright cyan-teal downward connecting arrow (`#5fa8b8`).
    * **Available / Researching:** Illuminated slate-gold border (`#d4af37`) with animated gold RP progress fill.
    * **Locked (Missing Prerequisite or Era):** Dark crimson-tinted card (`#4a1d22`) with deep red connecting arrow (`#a8242e`).
* **Bottom Dock inside Tech Window:** Displays your active **Research Queue** (1 slot base, 2 slots with **National University**) and a quick **"Advance Town Hall Era"** readiness button.

### 3.2 Complete Four-Category Tech Matrix (Ranks I–V)

| Era Band | 1. PRODUCTION | 2. GENERAL | 3. DEFENSE | 4. OFFENSE |
| :--- | :--- | :--- | :--- | :--- |
| **Rank I: Tribal Age** | *Foraging & Sawmills* (20 RP)<br>*Wooden Roads (`+1` Spd)* (25 RP)<br>*Copper & Gold Panning* (30 RP) | *Oral Tradition & Hearth* (15 RP)<br>*Writing & Library I* (30 RP)<br>*Cartography & Expeditions* (25 RP) | *Timber Walls & Gates* (20 RP)<br>*Wooden Watchtower* (25 RP)<br>*Basic Shieldcraft* (`[C]` Brace) (30 RP) | *Tribal Warbands* (20 RP)<br>*Coastal Rafts & Tiny Boats* (25 RP)<br>*Avian Taming (Pigeon/Hawk/Eagle)* (30 RP) |
| **Rank II: Classical Age** | *Stone Quarrying & Stone Roads (`+2`)* (55 RP)<br>*Bronze Metallurgy (Cu/Bz Veins)* (65 RP)<br>*Trading Outpost & Maritime Port* (70 RP) | *Civic Drama & Amphitheater* (60 RP)<br>*Astronomy & Observatory* (70 RP)<br>*Diplomacy & Trade Treaties* (65 RP) | *Stone Walls, Gates & Arrow Towers* (60 RP)<br>*Spike Moats* (55 RP)<br>*Stone Ballista Emplacement* (75 RP) | *Stirrups & Wedge Charge (`[Z]`)* (65 RP)<br>*Copper Boats, Medium & Trading Ships* (75 RP)<br>*Bronze Eagle & Night Owl* (75 RP) |
| **Rank III: Medieval Age** | *Deep Mining (Iron Veins & Smeltery)* (110 RP)<br>*Windmills & Feudal Guilds* (100 RP)<br>*Iron Trading Ships & Stables* (115 RP) | *Scholasticism & House of Wisdom* (115 RP)<br>*Outer-Map Long Expeditions* (120 RP)<br>*Hall of Generals (Asian/Mythic Cap 2)* (130 RP) | *Heavy Masonry & Central Fortress* (120 RP)<br>*Coastal Sea Fortress* (125 RP)<br>*Phalanx/Square Formation (`[V]`)* (110 RP) | *Stone Catapult & Napalm Oil* (125 RP)<br>*Iron Warships, Bomber Ships & Galleons (Cap 3)* (140 RP)<br>*Iron Eagle, Oily Fiery Eagle & Wright Plane* (135 RP) |
| **Rank IV: Renaissance Era** | *Mercantilism, Customs & Alloy Foundry* (165 RP)<br>*Grand Bazaar & Supply Convoys* (175 RP) | *Movable Type & Printing Press* (170 RP)<br>*National University (Dual Queue)* (200 RP)<br>*Diplomatic Embassy* (165 RP) | *Star-Fort Geometry & Bastions* (180 RP)<br>*Anti-Air Flak Towers* (185 RP)<br>*Bombard & Drydock Armor* (190 RP) | *Black Powder & Combined Arms* (185 RP)<br>*Caravel Explorer & Frigate* (180 RP)<br>*Iron Plane & Heavy Plane* (195 RP) |
| **Rank V: Modern Era** | *Bauxite Refining (Aluminium Veins)* (260 RP)<br>*Modern Cargo Freighters* (270 RP)<br>*Mechanized Logistics* (285 RP) | *Modern Research Institute* (280 RP)<br>*Global Broadcast & Treaties* (300 RP)<br>*Immortal Vanguard (Hero Cap 3)* (300 RP) | *Reinforced Concrete & Blast Gates* (255 RP)<br>*Radar & Sonar Early Warning* (275 RP)<br>*SAM Anti-Air Sites* (290 RP) | *Main Battle Tanks & Rifled Artillery* (280 RP)<br>*Destroyer, Cruiser, Battleship, Sub & Carrier* (310 RP)<br>*Helicopter, Apache, Fighter Jet & Stealth Bomber* (320 RP) |

---

## 4. Diplomacy Screen Specification (Reference Image 3)

### 4.1 Exact Visual Layout Specification (Total War–Style Diplomacy Overlay)
Build `src/ui/DiplomacyModal.tsx` directly matching Reference Image 3 (`image_e7d1c9.jpg`) floating smoothly over the live zoomed-out 3D world map:
* **Live 3D Map Backdrop:** Camera tilts slightly upward to showcase regional borders, fortresses, ports, and trade lanes in the background.
* **Left Hanging Character Panel (Player's Kingdom):**
  * Circular ornate gold-rimmed Commander portrait at top, chained to a dark crimson-mahogany framed dossier (`#2a1114` with antique brass trim).
  * Displays: **Player Commander Name**, **Faction Banner & Name**, **Attributes** (`Strength Rank: #X`, `Reliability: Very High / High / Low`, Commander Trait), **Relations Grid** (tiny emblems grouped by Allies, Trade Partners, At War), and **Exportable Trade Goods** (icons for Copper, Bronze, Iron, Gold, Aluminium, Food, Timber, Stone).
* **Right Hanging Character Panel (Selected Rival Faction):**
  * Circular gold-rimmed Rival Leader portrait + **Attitude Badge** (color-coded mood face + numeric score, e.g., `99 · Very Friendly` in emerald green or `-70 · Hostile` in crimson).
  * **Parchment Speech Bubble** to the left of the portrait showing a live personality-driven greeting quote (e.g., *"By the Iron Throne, your stone roads impress us — let us talk trade."*).
  * Displays Rival **Attributes** (`Strength Rank: #Y`, AI Personality traits like *Protective / Maritime Trader / Warmonger*), **Relations**, and **Trade Goods**.
* **Center Floating Table — "Known Factions":**
  * Dark mahogany-and-gold tabbed table listing all factions in the match, grouped cleanly by faction family/domain.
  * **Sortable Columns:**
    1. **Crest & Faction Name**
    2. **Strength Rank** — Numeric rank (`1–10`) paired with a compact **Green/Red Balance-of-Power comparison bar** showing player vs. rival military strength.
    3. **Settlements / Ports** — Count of owned Keeps & Maritime Ports.
    4. **Treaties** — Icons for Non-Aggression Pact, Defensive Alliance, Military Alliance, or War (`crossed red swords`).
    5. **Trade (`Possible / Not Possible`)** — Interactive scroll/coin icon:
       * **Possible (Glowing Gold/Green Scroll):** Trade Outpost or Classical Maritime Port route is valid and peace holds.
       * **Not Possible (Dimmed/Crossed Red Scroll):** At War, no Trading Outpost/Port built yet, or blocked sea/land corridor.
       * **MANDATORY HOVER TOOLTIP ON TRADE ICON:** Hovering over any faction's Trade icon opens a crisp dark-gold floating tooltip showing:
         * Status (`Trade Possible` or exact reason for `Not Possible`, e.g., *"Requires Maritime Port [Era II]"* or *"At War"*).
         * **Projected Gold Income If Succeeded:** e.g., **`Expected Profit: +165 Gold / cycle`** broken down by Land Caravan (`+70 G`) + Maritime Port Sea Route (`+95 G`) + Resource Export Bonus (`Iron & Bronze`).
    6. **Attitude** — Color-coded face icon + green upward / red downward trend arrow.
  * **Undiscovered Faction Fog-of-War Lock (`?`):**
    * Any faction not yet physically encountered on the map (by Scouts, Travelers, Rafts/Ships, or Owl/Eagle air recon) renders as a **locked mystery row**:
      * Crest: Dark circular **`?`** emblem.
      * Name: **`??? (Undiscovered Faction)`**.
      * Strength Rank: **`?`** (neutral grey bar).
      * Trade: **Padlock icon** — Hover tooltip: *"Explore the map via Scouts, Ships, or Owls/Eagles to establish first contact."*
      * Selecting a locked `(?)` row disables negotiation and shows a silhouetted `?` portrait on the right panel.
  * **Bottom Action Bar (Center Modal):** **`Quick Deal`** button (auto-filters all factions willing to sign Trade Agreements or Pacts right now), plus **`Negotiate`**, **`Declare War`**, and **`Close [X]`** buttons.

---

## 5. Completing Missing Unit Classes & Buildings (v0.3–v0.9 Parity Audit)

To ensure every mechanic across v0.3–v1.0 (Formations, Roads, Veins, Trade, Sea, Air, Diplomacy, and Commanders) has full gameplay support, implement these missing **8 Unit Classes** and **7 Buildings**:

### 5.1 New Unit Classes

| Unit Class | Era & Trained At | Cost | HP / Arm / Spd | Role & Synergy with Previous Masterplans |
| :--- | :--- | :--- | :--- | :--- |
| **1. Sapper / Field Engineer** | Era II (*Barracks / Workshop*) | `40F, 30T, 20G` | `150 / 4 / 3.8` | Repairs damaged Walls, Gates, Roads, and Siege engines on the frontline (`+18 HP/s`); deals `+120%` demolition damage vs. enemy Stone/Concrete Walls & Spike Moats. |
| **2. Standard Bearer / War Drummer** | Era II (*Hall of Generals*) | `45F, 35G` | `175 / 5 / 4.0` | Non-combat support aura unit: amplifies nearby **Wedge Charge (+20%)**, **Loose Evasion (+10%)**, and **Shielded Brace (+15% armor)** bonuses; plays rhythmic drum/horn audio on activation. |
| **3. Field Medic / Combat Apothecary** | Era II (*Apothecary*) | `40F, 35G` | `120 / 2 / 3.9` | Follows armies to heal wounded infantry (`+14 HP/s`) and **extinguishes Napalm burn DoT** from **Trained Oily Fiery Eagles** and Demon hellfire. |
| **4. Naval Marine / Boarding Party** | Era II–III (*Maritime Port / Shipyard*) | `50F, 35G, 15Fe` | `210 / 6 / 4.1` | Amphibious infantry that suffer **zero disembark delay** from Medium Ships, Galleons, and Amphibious Assault Craft; `+40%` bonus damage vs. Ports and Coastal Batteries. |
| **5. Prospector / Vein Scout** | Era I (*Town Hall / Guildhall*) | `25F, 20T` | `100 / 2 / 4.6` | Reveals hidden **Copper, Bronze, Iron, Gold, and Aluminium** veins at `2×` vision range and constructs forward Mines `25%` faster. |
| **6. Anti-Air Gunner / SAM Infantry** | Era IV–V (*Barracks / Airbase*) | `55F, 45G, 25Fe/Al` | `180 / 6 / 3.8` | Portable anti-air squad (Range `11`, `+110%` damage vs. Eagles, Planes, Helicopters, Apaches & Fighter Jets) so advancing armies aren't helpless away from Flak Towers. |
| **7. Armored Tank (MBT)** | Era V (*Modern Foundry / HQ*) | `140Fe, 60Al, 160G` | `1,350 / 18 / 4.8` | Modern Era ground spearhead firing heavy 120mm cannon shells (`110` AoE dmg / `3.4s`, Range 10); crushes infantry lines and shatters Concrete Walls. |
| **8. Escort Merchant Captain** | Era II–III (*Maritime Port / Bazaar*) | `45F, 50G` | `190 / 5 / 4.2` | Attaches directly to a Land **Trade Caravan** or **Trading Boat / Iron Trading Ship**, boosting route Gold yield by `+20%` and fighting off highway/pirate ambushes. |

### 5.2 New Associated Buildings

| Building | Era & Tech Requirement | Cost | HP / Arm | Core Function & Cross-System Synergy |
| :--- | :--- | :--- | :--- | :--- |
| **1. Hall of Generals / War Academy** | Era II (*Hall of Generals*) | `65S, 50T, 50G` | `680 / 7` | Houses your **Commander Class Selection** roster, enables Stat/Skill Respec, trains **Standard Bearers**, and raises Hero/General XP gain by `+15%`. |
| **2. Diplomatic Embassy** | Era IV (*Diplomatic Embassy*) | `85S, 60T, 90G` | `640 / 6` | Boosts Kingdom **Reliability**, unlocks `Quick Deal` favorable weighting in the **Diplomacy Screen**, and increases all active **Trade Agreement** Gold payouts by `+15%`. |
| **3. Munitions & Oil Workshop** | Era III (*Napalm & Siege*) | `70S, 55T, 30Cu, 30Fe` | `580 / 6` | Supplies incendiary oil & copper charges: increases **Trained Oily Fiery Eagle** Napalm duration (`+2s`) and **Copper Bomber Ship** splash radius (`+15%`). |
| **4. Metallurgy Alloy Foundry** | Era II–IV (*Bronze / Alloy Tech*) | `60S, 45T, 30Cu` | `620 / 7` | Converts excess **Copper + Timber → Bronze** automatically and refines **Iron + Aluminium** (`+20%` global metal mining output). |
| **5. Drydock & Naval Arsenal** | Era III (*Iron Hulls*) | `95S, 75T, 55Fe` | `920 / 10` | Doubles docked ship repair rate at adjacent **Maritime Ports**, grants `+15%` armor to all newly built ships, and enables Galleon/Battleship refits. |
| **6. Radar & Early-Warning Outpost** | Era V (*Radar & Sonar*) | `90S, 80Al, 110G` | `780 / 9` | Long-range detection tower (`18`-tile radius) revealing **Stealth Bombers**, **Swift Leather Owls**, and coastal submerged **Submarines** simultaneously. |
| **7. Grand Customs House** | Era III (*Mercantilism*) | `75S, 60T, 70G` | `610 / 6` | Links Land **Trading Outposts** and Sea **Maritime Ports**, raising Trade Agreement Gold income shown on the Diplomacy hover tooltip by `+20%`. |

---

## 6. Direct Implementation Prompt for ChatGPT / Codex (Accurate UI & Push Spec)

Copy and pass this prompt alongside this Markdown file to **ChatGPT / Codex** so it accurately reproduces all three reference UI layouts, audio/animation upgrades, Asian Generals, and missing classes/buildings:

> **INSTRUCTIONS FOR CHATGPT / CODEX — THE KINGDOMS v1.0 IMPLEMENTATION**
>
> Implement **The Kingdoms v1.0** cleanly inside the repository (`http://127.0.0.1:5173/`) and verify every item below:
> 1. **Rich Combat Animations & Volume-Linked Audio (`CombatAnimSystem.ts`, `AirAnimSystem.ts`, `NavalAnimSystem.ts`, `AudioManager.ts`):**
>    * Render fluid multi-phase attack animations for **swords** (lunge + slash ribbon + hit-stop), **arrows/towers** (bow draw + parabolic flight + sticking arrows), **ships** (turret turn + muzzle smoke + sideways hull recoil + torpedo bubbles), **planes/birds/jets** (wing dive, napalm droplets, banked strafing runs, rotor tilt, missile trails, bomb blasts).
>    * Implement distinct layered Web Audio SFX for every attack type routed through `sfxGain → masterGain` alongside `musicGain`, `ambientGain`, `uiGain`, and `voiceGain`. Wire **Master Volume** + all sub-channel sliders + Mute (`[M]`) into the **Settings Menu** with live real-time gain updates.
> 2. **Commander Class Selection & Victory Progress Screen (`CommanderSelectionModal.tsx` — Reference Image 1):**
>    * Deep imperial-navy modal with faint hexagonal watermark.
>    * Top row: **Victory Progress** with 6 circular golden laurel medals on vertical ribbons (vivid when earned, dimmed when unearned).
>    * Main grid: Multi-row circular portrait medallions (`72×72px`) for all Mythic Heroes + **10 new Asian Generals** (**Yi Sun-sin, Sun Tzu, Gajah Mada, Oda Nobunaga, Takeda Shingen, Genghis Khan, Trần Hưng Đạo, Zhuge Liang, Saladin, Shivaji Bhonsle**). Unlocked portraits glow in full color with gold rims; locked portraits render as darkened navy silhouettes. Clicking a medallion opens their Class, Stats (`STR/AGI/INT/VIT/CHA/WIS`), and Abilities dossier.
> 3. **Single-Window 4-Category Tech Skill Tree (`TechTreeModal.tsx` — Reference Image 2):**
>    * Recreate the War Thunder–style single-window dark slate progression grid showing **Rank I (Tribal)** through **Rank V (Modern)** along the left vertical rail and **4 vertical category columns side-by-side in one screen**: **`Production`**, **`General`**, **`Defense`**, and **`Offense`** (plus right-hand `Elite / Special` pane).
>    * Render horizontal node cards with icon, name, RP cost, inline progress bar, and vertical directional arrows (cyan-teal for unlocked chains, crimson-red for locked prerequisites, gold border for active research).
> 4. **Diplomacy Screen (`DiplomacyModal.tsx` — Reference Image 3):**
>    * Recreate the Total War–style diplomacy overlay over the live 3D map: hanging left Player Commander panel & right Selected Rival panel (circular gold portraits, Attitude face + score, speech bubble quote, Strength Rank, Reliability, Relations, Trade Goods) flanking a center **"Known Factions"** dark mahogany-and-gold table.
>    * Columns: `Faction Name`, `Strength Rank` (number + green/red power bar), `Settlements/Ports`, `Treaties`, `Trade` (`Possible` gold scroll vs. `Not Possible` crossed icon), and `Attitude`.
>    * **Hovering the Trade icon MUST display a tooltip showing the exact Gold amount received per cycle if the Trade Agreement succeeds** (or why trade is blocked).
>    * **Undiscovered Factions** not yet met on the map MUST appear locked with a **`?`** crest, `??? (Undiscovered)` label, and locked negotiation until discovered by land/sea/air recon.
> 5. **Complete Missing Unit Classes & Buildings:** Implement all **8 new Unit Classes** (*Sapper, Standard Bearer, Field Medic, Naval Marine, Prospector, Anti-Air Gunner, Armored Tank, Escort Merchant Captain*) and **7 new Buildings** (*Hall of Generals, Diplomatic Embassy, Munitions Workshop, Metallurgy Alloy Foundry, Drydock & Naval Arsenal, Radar Outpost, Grand Customs House*) and sync them into the Build Drawer, Index/Collection, Advisor Hints, and Official Fandom Wiki.
> 6. **Blender 3D Asset Pipeline & Mandatory Disclosure Rule:** Author and export articulated `.blend → .glb` assets into `/public/assets/models/` and import via Three.js `GLTFLoader`. **CRITICAL DISCLOSURE RULE:** If Blender is unavailable in your environment and real `.blend/.glb` assets cannot be generated and imported, you **MUST explicitly state this on the VERY LAST LINE of your final response**.
> 7. **Build, Verify & Push:** Run production build + unit tests verifying: (a) Master & sub-channel volume sliders dynamically scale combat SFX & music, (b) Commander grid & Yi Sun-sin 4-Galleon passive work, (c) Single-window 4-category Tech Tree enforces prerequisites, (d) Diplomacy screen locks unencountered factions as `(?)` and displays Trade hover Gold projections, and (e) zero regressions to wall-blocking, roads, sea, or air layers. Commit and push to **`https://github.com/FahmiGF/The-Kingdoms`**.