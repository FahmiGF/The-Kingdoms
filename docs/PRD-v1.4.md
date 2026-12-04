# The Kingdoms v1.4 — "Commander Attires & Equipment, Town Decorations, Happiness, 10s Pop-Ups & Yield Top Bar" PRD (Codex / ChatGPT Ready)

> **Repository Target:** `https://github.com/FahmiGF/The-Kingdoms`
>
> **Single Canonical Entry URL:** `http://127.0.0.1:5173/`
>
> **Core Pillars:** Culturally Authentic **Commander / General Attires & 5-Tier Equipment System** (`Common` → `Legendary`, featuring Yi Sun-sin's Bow, Arrow, Quiver & Armor and matching sets for all Commanders), Placeable **Town Decorations** driving the **Happiness Meter** (`>80%` Smiley · `65–80%` Normal · `<65%` Sad Face with `85%` Production Cap), **10-Second Floating Production Pop-Ups** above all Farms & Mining/Resource Buildings, and an ornate **Yield-Ribbon Top Resource Bar** matching the reference UI.

---

## 1. Commander / General Attires & 5-Tier Equipment System

Every **General** and **Mythological Hero** now has a dedicated **Attire & Equipment Loadout (`[H]` → Equipment Tab)** with **4 Core Slots** (*Primary Weapon*, *Ammo / Secondary / Quiver*, *Armor / Attire*, *Accessory / Emblem*). Equipping higher-tier Attires visibly upgrades the Commander's 3D armor trim, weapon glow, and portrait frame.

### 1.1 Equipment Rarity Tiers & Drop Sources

| Rarity Tier | Frame Color | Stat Multiplier | Primary Acquisition Sources |
| :--- | :--- | :--- | :--- |
| **Common** | Slate Grey (`#9AA5B1`) | `1.0×` | Starting gear, Short Expeditions (`30s`), Basic Blacksmith/Arsenal crafting. |
| **Uncommon** | Emerald Green (`#2ECC71`) | `1.35×` | Medium Expeditions (`1m`), Clearing **White Barbarian** / Neutral Camps, Trade Broker. |
| **Rare** | Sapphire Blue (`#3498DB`) | `1.75×` | Long Expeditions (`2m`), Campaign Stage rewards, Wave 5–10 Bosses. |
| **Epic** | Amethyst Purple (`#9B59B6`) | `2.3×` | High-Tier Relics, Boss Waves (Wave 15+), Hero Quests, Rare Goods Broker. |
| **Legendary** | Imperial Gold (`#F1C40F`) | `3.0×` + **Unique Passive** | Mythic Expeditions, Campaign Finale Bosses, Crafting with **Gold + Magnetite + Aluminium**. |

### 1.2 Flagship Equipment Showcase — Admiral Yi Sun-sin (Joseon Naval Commander)

Every General's gear reflects their exact historical/mythological background. Below is **Yi Sun-sin's** complete 5-tier loadout across **Bow, Arrow, Quiver, and Armor**:

| Slot | Common (Grey) | Uncommon (Green) | Rare (Blue) | Epic (Purple) | Legendary (Gold) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bow** *(Primary)* | *Recruit's Bamboo Bow* (`+4 AGI, +6 Rng Dmg`) | *Joseon Sinew Horn Bow* (`+7 AGI, +11 Rng Dmg`) | *Gakgung Composite Bow* (`+11 AGI, +18 Rng Dmg, +1 Range`) | *Hansan Sea-Wind Bow* (`+16 AGI, +26 Rng Dmg, +15% Atk Spd`) | **Bow of the Immortal Admiral** (`+22 AGI, +38 Rng Dmg, +2 Range` · *Passive: Arrows ignite enemy ship sails*) |
| **Arrow** *(Ammo)* | *Wooden Practice Arrows* (`+4 Dmg`) | *Iron-Tipped War Arrows* (`+8 Dmg, +10% Arm Pen`) | *Pyeonjeon Baby-Arrows* (`+14 Dmg, +25% Arm Pen`) | *Hwajeon Fire Arrows* (`+20 Dmg, +8 Burn DoT/s`) | **Singijeon Dragon-Fire Arrows** (`+30 Dmg, +18 AoE Burn` · *Passive: `+50%` bonus vs. Naval Hulls & Siege*) |
| **Quiver** *(Secondary)* | *Woven Reed Quiver* (`+5% Atk Spd`) | *Oiled Leather Quiver* (`+10% Atk Spd, +3 WIS`) | *Lacquered Naval Quiver* (`+15% Atk Spd, +6 WIS`) | *Crane-Wing Officer Quiver* (`+22% Atk Spd, +10 CHA`) | **Quiver of Noryang Strait** (`+30% Atk Spd, +14 CHA` · *Passive: Every 4th volley fires a triple-arrow fan*) |
| **Armor** *(Attire)* | *Cotton Naval Tunic* (`+3 Arm, +40 HP`) | *Studded Brigandine Coat* (`+6 Arm, +85 HP`) | *Joseon Dujeonggap (Iron-Scale)* (`+10 Arm, +150 HP, +5 VIT`) | *Red-Lacquered General's Dujeonggap* (`+15 Arm, +240 HP, +10 VIT`) | **Dragon-Crest Turtle-Plate Attire** (`+22 Arm, +380 HP, +16 VIT` · *Passive: `-30%` incoming cannon/arrow dmg + golden naval cape*) |

### 1.3 Culturally Authentic Equipment Blueprints for Other Generals & Heroes
All other Generals & Mythic Heroes follow the same 5-tier (`Common → Legendary`) progression tailored to their origin:
* **Sun Tzu (China):** *Bamboo War Slips / Jian Sword*, *Tactical Fan*, *Silk-and-Lamellar Strategist Robes*, *Jade Command Seal*.
* **Gajah Mada (Majapahit):** *Keris Dagger*, *Surya Majapahit Buckler*, *Gilded Javanese Battle Attire*, *Palapa Oath Medallion*.
* **Oda Nobunaga (Japan):** *Tanegashima Matchlock / Katana*, *Powder Horn*, *Nanban-Do Black-Lacquered Armor*, *Demon King Crest*.
* **Genghis Khan (Mongolia):** *Steppe Recurve Bow*, *Whistling War Arrows*, *Fur-Trimmed Mongol Lamellar*, *Nine-Yak-Tail Tug Banner*.
* **Thor (Norse):** *Iron War Hammer → Mjölnir*, *Járngreipr Iron Gauntlets*, *Megingjörð Belt*, *Asgardian Storm-Plate Attire*.
* **King Arthur (British):** *Steel Broadsword → Excalibur*, *Kite Shield → Prydwen*, *Pendragon Plate Attire*, *Round Table Signet*.

---

## 2. Town Decorations & Happiness Meter System

### 2.1 Happiness Thresholds, Face Icons & Production Modifier

Display the **Happiness Meter** prominently in the Top-Left Kingdom Crest and Top Yield Bar. Happiness is calculated dynamically from **Base Happiness (`70%`) + Placed Decorations + Cultural Buildings + Food/Cow Surplus − Tax Rate − War Exhaustion**:

| Happiness Range | HUD Icon State | Visual Badge Color | Kingdom Production & Gather Rate |
| :--- | :--- | :--- | :--- |
| **`> 80%`** *(81% – 100%)* | **Smiley Face (`😊`)** | Vibrant Emerald Green (`#2ECC71`) | **`110%` Production Bonus** *(Optimal thriving town; faster Golden Age progress)* |
| **`65% – 80%`** | **Normal / Neutral Face (`😐`)** | Warm Gold / Amber (`#F1C40F`) | **`100%` Normal Production** *(Standard baseline output)* |
| **`< 65%`** *(0% – 64%)* | **Sad Face (`😟`)** | Alert Crimson Red (`#E74C3C`) | **`85%` Production Penalty** *(All Farms, Mines, Smelteries & Libraries output strictly reduced to `85%` until Happiness is raised)* |

### 2.2 Placeable Town Decoration Items (`Build Drawer → Decorations Tab`)

Decorations occupy small `1×1` or `2×2` walkable/ornamental footprints (never blocking roads), snap cleanly with `Build / Cancel` confirmation, and stack Happiness within a soft diminishing cap per type:

| Decoration Item | Era Unlock | Cost (`T/S/G/Cu/Bz`) | Footprint | Happiness Boost | Visual & Ambient Polish (Blender) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Flower Bed & Hedge** | Era I (Tribal) | `10T, 5G` | `1×1` | **`+2%` Happiness** | Colorful swaying wildflowers & trimmed bush border. |
| **Lantern Post / Brazier** | Era I (Tribal) | `12T, 5S, 5G` | `1×1` | **`+2%` Happiness** | Warm flickering night light illuminating roads & alleys. |
| **Royal Faction Banner** | Era I (Tribal) | `15T, 10G` | `1×1` | **`+3%` Happiness** | Tall wind-animated heraldic flag matching your chosen faction. |
| **Cherry Blossom / Sacred Tree** | Era II (Classical) | `15T, 20G` | `1×1` | **`+4%` Happiness** | Pink-blossom tree emitting gently drifting petal particles. |
| **Stone Courtyard Fountain** | Era II (Classical) | `35S, 25G` | `2×2` | **`+6%` Happiness** | Carved marble/stone basin with animated sparkling water arcs. |
| **Bronze General Statue** | Era II (Classical) | `25S, 20Bz, 30G` | `2×2` | **`+7%` Happiness** | Pedestal monument sculpted after your active Commander (e.g., Yi Sun-sin). |
| **Triumphal Arch / Pagoda Gate** | Era III (Medieval) | `55S, 30T, 50G` | `2×1` *(Road-passable)* | **`+9%` Happiness** | Ornate arch placed directly over **Wooden/Stone Roads**; units march cleanly underneath. |
| **Grand Festival Pavilion** | Era III (Medieval) | `45T, 35S, 60G` | `2×2` | **`+10%` Happiness** | Festive silk-draped gazebo with hanging lanterns and cheerful ambient crowd chime. |

---

## 3. 10-Second World-Space Production Pop-Ups (`ProductionPopupSystem.ts`)

Every **10.0 seconds** of simulation time, every active **Farm** and **Production / Mining Building** triggers a crisp, rising world-space floating text pop-up directly above its roof so the player feels their economy pulsing visually across the kingdom.

### 3.1 Pop-Up Behavior & Examples
* **Fixed 10-Second Tick:** Each building maintains a `productionTickTimer` (`0 → 10.0s`). Upon reaching `10.0s`, it deposits the batch yield into the treasury and spawns a floating icon + text badge that drifts upward `1.2` tiles over `1.6s` with smooth ease-out fade:
  * **Wheat / Sheep / Pig / Cow Farm / Hunting Camp:** `+3 🍖 Food` *(scales with building tier & Happiness: e.g., `+3` normal, `+2.5` rounded when Sad `<65%`)*
  * **Sawmill / Lumber Camp:** `+3 🪵 Timber`
  * **Stone Quarry / Mining Outpost (Stone):** `+3 🪨 Stone`
  * **Coal Pit / Mining Outpost (Coal):** `+3 ⚫ Coal`
  * **Copper Smelter / Mining Outpost (Copper):** `+3 🟠 Copper`
  * **Bronze Foundry / Mining Outpost (Bronze):** `+3 🟤 Bronze`
  * **Iron Smeltery / Mining Outpost (Iron):** `+3 ⚙️ Iron`
  * **Magnetite Quarry / Mining Outpost (Magnetite):** `+3 🔮 Magnetite`
  * **Aluminium Refinery / Mining Outpost (Aluminium):** `+3 ⚪ Aluminium`
  * **Gold Mine / Grand Bazaar:** `+3 🪙 Gold` *(or scaled Gold yield)*
  * **Library / Research Center:** `+3 🔬 RP`
* **Visual Clarity Rules:**
  * Color-coded to match each resource's Top Bar pill color (Green for Food, Brown for Timber, Gold for Gold, Indigo for Magnetite, Cyan for RP, etc.).
  * If **Happiness `< 65%` (Sad Face)**, the pop-up appends a subtle red down-arrow (`+2.6 🍖 ▼85%`) so the player immediately understands why output dropped.
  * Off-screen buildings skip DOM/canvas pop-up creation (still deposit resources accurately) to preserve `60 FPS`.

---

## 4. Ornate Top Resource Bar UI (Matching Reference Image `image_f74d89.png`)

Recreate the crisp, high-contrast, beveled **Civ-style Yield Ribbon** shown in the attached reference image along the top edge of the viewport (`src/ui/TopResourceBar.tsx`):

### 4.1 Visual Styling Spec
* **Container:** Sleek dark obsidian-navy horizontal ribbon (`height: 36px`, `background: rgba(11, 18, 28, 0.94)`, `border-bottom: 1px solid rgba(196, 168, 96, 0.45)`).
* **Ornate Color-Coded Yield Pills:** Each primary resource renders inside a beveled, notched metallic frame with a glowing left circular icon, bold crisp **Current Total**, and a compact **Superscript `+Rate`** (per 10s or per second, e.g., `8,064 +13.1`):
  1. **Research / Science (`RP`):** Luminous **Cyan-Blue** beveled frame (`#144a63` / `#3bc9e8` border) · e.g., `🔬 +10.3`
  2. **Culture:** Royal **Amethyst-Purple** beveled frame (`#3e1952` / `#c054e8` border) · e.g., `🎵 +19.5`
  3. **Happiness / Mood:** **Ice-Blue / Dynamic** beveled frame showing the live **Smiley (`>80%`) / Normal (`65–80%`) / Sad (`<65%`)** icon + `%` value · e.g., `😊 86%`
  4. **Gold Treasury:** Burnished **Imperial Gold** beveled frame (`#4a3e10` / `#e8c547` border) · e.g., `🪙 8,064 +13.1`
  5. **Food, Timber & Stone:** Clean compact pills immediately adjacent (`🍖 555 +9.0` · `🪵 314 +6.0` · `🪨 640 +6.0`) using matching earthy green/amber/slate bevels.
  6. **Metals Compact Pill (Hover-Expandable):** Shows total Metals badge (`⚙️ Metals`) — hovering drops down a crisp sub-tray showing live totals & `+rates` for **Copper (`Cu`), Bronze (`Bz`), Iron (`Fe`), Coal (`C`), Magnetite (`Mg`), and Aluminium (`Al`)**.
  7. **Trade Routes & Population Counters (Right End):** Clean icon counters matching the reference (`🔄 0/2` Active Caravans/Ships · `🏛️ 6/24` Population/Cap).

---

## 5. Direct Codex / ChatGPT Implementation & Push Directive (v1.4)

Copy and pass this directive alongside `the_kingdoms_v1_4_equipment_decorations_topbar_prd.md` to implement v1.4 cleanly and push to **`https://github.com/FahmiGF/The-Kingdoms`**:

> **INSTRUCTIONS FOR CODEX / CHATGPT — THE KINGDOMS v1.4**
>
> Implement **The Kingdoms v1.4** inside the repository (`http://127.0.0.1:5173/`) and verify every item:
> 1. **Commander Attires & 5-Tier Equipment (`src/data/equipment.ts`, `src/ui/CommanderEquipmentPanel.tsx`):** Add 4 equipment slots (*Weapon/Bow, Ammo/Quiver, Armor/Attire, Accessory*) across **Common, Uncommon, Rare, Epic, and Legendary** rarities tailored to every General/Hero's historical/mythological background—including **Yi Sun-sin's complete Bow, Arrow, Quiver, and Armor sets**—applying stat bonuses and Legendary passives live in combat.
> 2. **Town Decorations & Happiness System (`src/sim/HappinessSystem.ts`, `src/data/decorations.ts`):** Add placeable Decorations (*Flower Bed, Lantern Post, Royal Banner, Cherry Blossom, Stone Fountain, Bronze General Statue, Triumphal Arch, Festival Pavilion*) that increase Town Happiness. Enforce the exact Happiness UI & economy rules: **`> 80%` = Smiley Face (`110%` output)**, **`65%–80%` = Normal Face (`100%` output)**, **`< 65%` = Sad Face (`85%` output penalty across all production buildings)**.
> 3. **10-Second Production Pop-Ups (`src/render/ProductionPopupSystem.ts`):** Trigger a floating world-space pop-up every **10 seconds** above every active **Farm** (`+3 Food`) and every **Mining Outpost / Production Building** (`+3 Stone / Coal / Iron / Bronze / Copper / Magnetite / Aluminium / Gold / RP`), reflecting the active Happiness multiplier.
> 4. **Ornate Yield-Ribbon Top Resource Bar (`src/ui/TopResourceBar.tsx`):** Recreate the beveled, color-coded yield pill top bar from the reference image (`image_f74d89.png`) displaying Research (`+rate`), Culture (`+rate`), Happiness Face (`%`), Gold (`total +rate`), Food/Timber/Stone, hover-expandable Metals tray (`Cu/Bz/Fe/C/Mg/Al`), Trade Routes (`0/2`), and Population.
> 5. **Blender 3D Models & Icons + Mandatory Disclosure Rule:** Export Blender `.blend → .glb` models and `.png` icons for Commander Equipment, Decorations, and HUD badges. **CRITICAL DISCLOSURE RULE:** If Blender is unavailable in your environment and real Blender assets cannot be generated and imported, you **MUST explicitly state this on the VERY LAST LINE of your final response**.
> 6. **Verify & Push:** Run production build + automated tests verifying: (a) Yi Sun-sin & Commander 5-tier equipment stat/passive application, (b) Happiness thresholds (`>80%` Smiley, `65–80%` Normal, `<65%` Sad with exact `85%` production scaling), (c) 10-second production pop-ups firing cleanly on Farms & Mining Outposts, and (d) Top Resource Bar live rate updates. Commit cleanly and push directly to **`https://github.com/FahmiGF/The-Kingdoms`**.