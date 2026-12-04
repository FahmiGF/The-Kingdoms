# The Kingdoms v1.5 — "15-Stage Campaign Expansion, 15s Faction Boss Cutscenes & Complete UI Assets" PRD (ChatGPT / Codex Ready)

> **Repository Target:** `https://github.com/FahmiGF/The-Kingdoms`
>
> **Single Canonical Entry URL:** `http://127.0.0.1:5173/`
>
> **Core Pillars:** 10 New Campaign Stages (Stages 6–15, expanding the Campaign to 15 total stages), **Boss Waves strictly every 5 stages** (Stages 5, 10, and 15 — *not* every stage), **15-Second In-Engine Boss Cutscenes** showcasing Boss appearance, **Rage Motto**, and **Unique Trait**, **Faction-Reflected Boss Classes** (e.g., Fairy/Spirit = *Mage*, Demon = *Berserker*, Human/Dwarf = *Juggernaut*), and **Custom Image/Asset Icons** for every UI button (Technologies, Skill Tree, Skill Points, Top-Left Resources, Command Card, and HUD controls).

## 1. 15-Stage Grand Campaign Expansion (Adding Stages 6–15)

The Campaign Map UI now renders a **15-node connected progression trail** across land, sea, and sky regions. **Standard Stages** focus on varied RTS objectives (*Destroy Enemy Town Hall*, *Defend The Caravan*, *Naval Blockade*, *Air Superiority*, *Resource/Factorium Control*), while **Milestone Stages (5, 10, and 15)** feature a climactic **Boss Wave** with a 15-second cutscene.

*(Stages 1–4 remain the Tribal → Renaissance foundation; **Stage 5** is **Boss Milestone #1**.)*

### 1.1 Stages 6–10 (Mid-Campaign: Sea, Air, Trade & Supernatural Realms)

| Stage | Era & Biome | Primary Objective | Enemy Factions | Boss Wave? |
| ----- | ----- | ----- | ----- | ----- |
| **Stage 6** | **Classical Age** · *Shattered Trade Straits (80% Sea)* | Build a **Maritime Port**, launch 2 **Trading Boats**, and destroy the enemy Pirate Harbor. | Black-Sail Corsairs & Goblin Skiffs | No *(Standard Naval)* |
| **Stage 7** | **Classical Age** · *Whispering Silverwood* | **Defend The Caravan** (3 supply wagons) along Wooden/Stone Roads through an Elven & Fairy ambush. | Sylvan Elves & Fae Court | No *(Escort Mission)* |
| **Stage 8** | **Medieval Age** · *Ironspine Highlands* | Clear 3 **Iron & Magnetite** veins, construct a **Magnetic Factorium**, and raze the Dwarf Outpost Keep. | Ironclad Dwarves & Steppe Raiders | No *(Resource & Siege)* |
| **Stage 9** | **Medieval Age** · *Skies of the Crimson Peak* | Establish a **Timber Airstrip**, deploy **Iron/Fiery Eagles** & **Wright Planes**, and destroy 4 Enemy Siege Batteries. | Draconic Order & Goblin Flyers | No *(Air Superiority)* |
| **Stage 10** | **Renaissance Era** · *The Astral Sanctum* | Survive 3 escalating arcane waves and defeat **Boss #2: Arch-Spirit Aurelia** when the Boss Wave arrives. | Spirits, Fairies & High Elven Arcanists | **YES — BOSS WAVE #2 (15s Cutscene)** |

### 1.2 Stages 11–15 (Late-Campaign: Factoriums, Spells, Modern Warfare & Finale)

| Stage | Era & Biome | Primary Objective | Enemy Factions | Boss Wave? |
| ----- | ----- | ----- | ----- | ----- |
| **Stage 11** | **Renaissance Era** · *The Black-Powder Blockade (80% Sea)* | Deploy **Galleons (Cap 3)** & **Copper Bomber Ships** to break the enemy naval siege and capture 2 Island Fortresses. | Hungary Black Army & Undead Fleet | No *(Naval Siege)* |
| **Stage 12** | **Renaissance Era** · *Valley of Ash & Alchemy* | Construct a **Spell Factory** & **Chemical Factorium**, defend your Town Hall against 5 Undead/Demon waves, and purge 3 Crypts. | Undead Legion & Abyssal Demons | No *(Spell & Defense)* |
| **Stage 13** | **Modern Era** · *Bauxite Ridge* | Capture 2 **Aluminium Veins**, build a **Modern Airbase**, and eliminate enemy **Anti-Air SAM** emplacements using **Apaches & Fighter Jets**. | Modern Coalition & Draconic Remnants | No *(Modern Combined Arms)* |
| **Stage 14** | **Modern Era** · *The Abyssal Ring Sea (80% Sea)* | Hunt enemy **Submarines** with **Destroyer Sonar**, bombard coastal Concrete Walls with **Battleships**, and land **Amphibious Assault Craft**. | Modern Coalition & Abyssal Fleet | No *(Modern Naval/Air)* |
| **Stage 15** | **Modern Era** · *The Shattered Throne* | Breach the concentric Concrete Citadel, survive the final coalition assault, and defeat **Boss #3: Malakor, The Ashen Overlord**. | Abyssal Demons & Modern Empire Coalition | **YES — FINAL BOSS WAVE #3 (15s Cutscene)** |

## 2. 15-Second Boss Cutscene & Faction-Reflected Boss Classes

### 2.1 15-Second In-Engine Boss Cutscene Timeline (`CutsceneDirector.ts`)

Whenever a **Boss Wave** triggers (Campaign Stages **5, 10, 15**, or Wave Defense milestone Boss Waves), execute a smooth **15.0-second** zero-loading-screen 3D cutscene:

| Timestamp | Camera, Visuals & Audio Choreography |
| ----- | ----- |
| **0.0s – 3.0s** | **Atmosphere Shift:** Simulation pauses non-cutscene combat (units invulnerable). Top/bottom `12%` cinematic black letterbox bars slide in. Skybox & directional lighting shift to the Boss's faction palette (e.g., violet mist for Spirit/Fairy, crimson embers for Demon, steel storm for Modern/Human). Camera sweeps along a Catmull-Rom spline toward the Boss spawn gate. |
| **3.0s – 8.0s** | **Boss Appearance:** The Boss strides/flies/sails onto the field at `1.6×` hero scale, performing their signature entrance animation (`Boss_Roar`, `Staff_Ascension`, or `Hammer_Slam`) accompanied by faction VFX particles and a deep brass **Boss Music** stinger. |
| **8.0s – 13.0s** | **Rage Motto & Title Card:** Camera orbits slowly around the Boss in a dramatic low-angle close-up. A gold-and-obsidian **Boss Title Card** slides in displaying: **Boss Name**, **Faction & Boss Class**, **Unique Trait badge**, and their voiced/subtitled **Rage Motto** (played via `VoiceOverManager.ts`). |
| **13.0s – 15.0s** | **Transition to Combat:** Letterbox bars retract, camera glides back to the player's Town Hall/frontline, the top-center **Boss Health Bar** locks in, and **Epic / Intense Boss Music** kicks into full tempo. |

*(Player UX: Include a bottom-right **`[Space / Esc] Skip Cutscene`** prompt visible after `1.5s`, plus a Settings toggle to auto-skip already-viewed cutscenes.)*

### 2.2 Faction-Reflected Boss Roster (Varying Classes, Traits & Rage Mottos)

Every Boss's **Class** directly mirrors their Kingdom/Faction identity, giving each Boss fight a completely different tactical counter:

| Boss & Appearance | Faction | Boss Class | Unique Boss Trait | Rage Motto (15s Cutscene Dialogue) |
| ----- | ----- | ----- | ----- | ----- |
| **Iron-Marshal Korvin** *(Stage 5 Boss)* | Humans / Modern Coalition | **Siege Juggernaut** *(Heavy Armor & Artillery)* | **Iron Bulwark:** Immune to knockback; every `20s` calls down a targeted artillery barrage and repairs nearby shields. | *"Walls crumble, crowns shatter—only iron endures! Crush them beneath our steel!"* |
| **Arch-Spirit Aurelia** *(Stage 10 Boss)* | **Spirits / Fairies** | **Astral Mage** *(Arcane Caster & Summoner)* | **Ethereal Mirror:** Phases into invulnerable shimmer at `50%` HP, summoning 2 mirror-image Spirit Wisps and casting AoE Starfall Nova. *(Weak to Magic/Lightning, resists physical arrows.)* | *"Mortal greed stains the ley-lines! Gaze upon the astral storm and be unmade!"* |
| **Malakor, The Ashen Overlord** *(Stage 15 Final Boss)* | **Abyssal Demons** | **Rift Berserker** *(Melee Cleave & Hellfire)* | **Blood-Fueled Fury:** Gains `+2%` attack speed and flame aura radius for every `5%` HP missing; ignites ground into continuous Napalm fissures. | *"Your eras of stone and steel end in ash! I am the Rift—kneel or burn!"* |
| **Khan Batu, Storm-Rider** *(Wave Defense / Endless)* | **Steppe Nomads** | **Cavalry Warlord** *(High-Speed Charger)* | **Unstoppable Stampede:** Permanently accelerates into **Wedge Charge** every `12s`, trampling Loose Formations. *(Countered by braced Shielded Formations & Spike Moats.)* | *"Outrun the wind if you can! The steppe claims all who stand in its path!"* |
| **High Thane Borin** *(Wave Defense / Endless)* | **Ironclad Dwarves** | **Runic Engineer** *(Fortification & Turret)* | **Runic Forge-Shield:** Deploys automated mini-Ballista turrets and reflects `25%` of melee damage back to attackers. | *"Our stone has stood for a thousand winters—your blades will break before I do!"* |
| **Lich-King Morvath** *(Wave Defense / Endless)* | **Undead Legion** | **Death Necromancer** *(Minion Raising)* | **Harvest of Souls:** Every `15s`, resurrects up to 6 slain nearby units as Skeletal Levies and drains HP from melee attackers. | *"Every soldier you send only swells my ranks! Rise, my endless legion!"* |
| **Ignis-Drakon, Scaled Tyrant** *(Wave Defense / Endless)* | **Draconic Order** | **Sky-Tyrant** *(Airborne Fire Breather)* | **Sovereign of Skies:** Switches between low-altitude strafing fire-breath and grounded tail-slam. *(Requires Archers, Anti-Air, or Fighter Jets.)* | *"Insects crawling in the dirt! Look up and witness the sky itself catch fire!"* |

## 3. Complete UI Button & Top-Left Resource Image/Asset Manifest

Replace all raw text-only or emoji-only HUD buttons with **crisp, dedicated custom image assets** authored via **Blender orthographic studio renders** (or high-contrast 32-bit transparent `.png` / `.svg` icons) registered centrally in **`src/data/ArtDef.json`**.

### 3.1 Top-Left Resource Bar Icons (`64×64` display / `128×128` source `.png`)

| UI Element | Asset ID (`ArtDef.json`) | Filepath (`/public/assets/icons/resources/`) | Visual Design Specification |
| ----- | ----- | ----- | ----- |
| **Food** | `ICON_RES_FOOD` | `res_food.png` | Golden wheat sheaf paired with a roasted haunch on a green-rimmed medallion. |
| **Timber / Wood** | `ICON_RES_WOOD` | `res_wood.png` | Stacked freshly-cut oak logs bound with rope on a warm brown badge. |
| **Stone** | `ICON_RES_STONE` | `res_stone.png` | Chiseled grey masonry block cluster with subtle bevel highlights. |
| **Gold** | `ICON_RES_GOLD` | `res_gold.png` | Gleaming stack of stamped imperial gold coins with warm metallic glint. |
| **Research Points (`RP`)** | `ICON_RES_RP` | `res_rp.png` | Luminous cyan-blue glowing astrolabe/scroll flask (matching Civ yield ribbon). |
| **Culture** | `ICON_RES_CULTURE` | `res_culture.png` | Royal amethyst-purple harp/lyre crest. |
| **Happiness (3 States)** | `ICON_MOOD_HAPPY` / `NEUTRAL` / `SAD` | `mood_happy.png`, `mood_normal.png`, `mood_sad.png` | Distinct illustrated heraldic faces: Emerald Smiley (`>80%`), Amber Neutral (`65–80%`), Crimson Sad (`<65%`). |
| **Metals Tray (6 Veins)** | `ICON_RES_COPPER`, `BRONZE`, `IRON`, `COAL`, `MAGNETITE`, `ALUMINIUM` | `res_copper.png`, `res_bronze.png`, `res_iron.png`, `res_coal.png`, `res_magnetite.png`, `res_aluminium.png` | Distinct silhouettes matching v1.2 veins: orange/verdigris Copper, amber Bronze ingot, steel Iron bar, black Coal chunk, violet-glowing Magnetite crystal, silver Aluminium plate. |
| **Population & Trade** | `ICON_HUD_POP`, `ICON_HUD_TRADE_CAP` | `hud_pop.png`, `hud_trade_cap.png` | Silver helmet/house silhouette (Pop) and twin circular gold arrows (Trade Routes). |

### 3.2 Core System & HUD Button Icons (`128×128` source `.png`)

| HUD Button | Asset ID (`ArtDef.json`) | Filepath (`/public/assets/icons/hud/`) | Visual Design Specification |
| ----- | ----- | ----- | ----- |
| **Technologies** | `ICON_BTN_TECH` | `btn_technologies.png` | Brass gear interlocked with a glowing blue arcane scroll/flask. |
| **Skill Tree** | `ICON_BTN_SKILL_TREE` | `btn_skill_tree.png` | Branching golden constellation tree on a deep navy shield. |
| **Skill Point Badge** | `ICON_BADGE_SKILL_POINT` | `badge_skill_point.png` | Glowing golden 5-point star-medallion displayed next to unspent Skill Points count. |
| **Build Orb** | `ICON_BTN_BUILD` | `btn_build.png` | Crossed builder's hammer and trowel over a miniature castle blueprint. |
| **Armies & Formations** | `ICON_BTN_ARMIES`, `FORM_WEDGE`, `FORM_LOOSE`, `FORM_SHIELD` | `btn_armies.png`, `form_wedge.png`, `form_loose.png`, `form_shielded.png` | Crossed broadswords on crimson shield; crisp geometric formation glyphs for Wedge, Loose, Shielded, Phalanx, Column. |
| **Heroes / Commanders** | `ICON_BTN_HEROES` | `btn_heroes.png` | Plumed golden general's helmet & war horn. |
| **Diplomacy** | `ICON_BTN_DIPLOMACY` | `btn_diplomacy.png` | Clasped gauntleted hands over a wax-sealed treaty parchment. |
| **Trading Menu** | `ICON_BTN_TRADE` | `btn_trade.png` | Golden balance scale & merchant caravan wheel (with padlock overlay before Trading Outpost is built). |
| **Expeditions** | `ICON_BTN_EXPEDITION` | `btn_expedition.png` | Brass compass rose & rolled treasure map. |
| **Spell Factory / Spells** | `ICON_BTN_SPELLS`, `SPELL_METEOR`, `THUNDER`, `WHIRLWIND`, `RAGE`, `ACID` | `btn_spells.png`, `spell_meteor.png`, `spell_thunder.png`, `spell_whirlwind.png`, `spell_rage.png`, `spell_acid.png` | Bubbling arcane cauldron + 5 unmistakable elemental spell icons. |
| **Menu / Settings / Fandom** | `ICON_BTN_MENU`, `ICON_BTN_SETTINGS`, `ICON_BTN_FANDOM` | `btn_menu.png`, `btn_settings.png`, `btn_fandom.png` | Heraldic crown menu icon, nautical brass gear (Settings), and open gilded encyclopedia book (Official Fandom). |
| **Command Card Actions** | `CMD_MOVE`, `STOP`, `HOLD`, `ATTACK`, `PATROL`, `GATHER`, `BUILD`, `CANCEL` | `cmd_move.png` … `cmd_cancel.png` | High-contrast Warcraft-style square action icons with crisp borders and zero mipmap blur. |

## 4. Direct ChatGPT / Codex Implementation & Push Directive (v1.5)

Copy and pass this prompt alongside `the_kingdoms_v1_5_campaign_expansion_bosses_ui_assets_prd.md` to execute v1.5 cleanly and push to **`https://github.com/FahmiGF/The-Kingdoms`**:

> **INSTRUCTIONS FOR CHATGPT / CODEX — THE KINGDOMS v1.5**
>
> Implement **The Kingdoms v1.5** inside the repository (`http://127.0.0.1:5173/`) and verify every item:
>
> 1. **15-Stage Grand Campaign (`src/modes/campaign/stages.ts`):** Add **10 new playable Campaign Stages (Stages 6–15)** with distinct maps, eras, and varied objectives (Naval, Escort, Resource/Factorium, Air Superiority, Spell Defense, Modern Combined Arms). Enforce that **Boss Waves occur strictly every 5 stages (Stages 5, 10, and 15)**—not on every stage.
>
> 2. **15-Second Boss Cutscenes (`src/render/CutsceneDirector.ts`):** Trigger a smooth **15-second in-engine 3D cutscene** when a Boss Wave arrives (Stages 5, 10, 15, and Wave Defense Boss Waves): `0–3s` lighting/atmosphere shift + letterbox bars + spline pan, `3–8s` Boss entrance & animation, `8–13s` **Boss Title Card** displaying **Boss Class, Unique Trait, and voiced/subtitled Rage Motto**, `13–15s` smooth return to combat + Epic Boss Music + Boss Health Bar. Include `[Space / Esc]` skip.
>
> 3. **Faction-Reflected Boss Classes (`src/data/bosses.ts`):** Implement distinct Boss Classes matching their faction identity—**Fairy/Spirit = Astral Mage**, **Demon = Rift Berserker**, **Human/Modern = Siege Juggernaut**, **Steppe Nomad = Cavalry Warlord**, **Dwarf = Runic Engineer**, **Undead = Death Necromancer**, **Draconic = Sky-Tyrant**—each with their own Unique Trait and Rage Motto.
>
> 4. **Dedicated Image/Assets for Every UI Button & Resource (`src/data/ArtDef.json`, `/public/assets/icons/`):** Render and bind crisp custom icon images for **Technologies**, **Skill Tree**, **Skill Points**, all **Top-Left Bar Resources** (Food, Timber, Stone, Gold, RP, Culture, 3 Happiness faces, 6 Metals), Build, Armies, Formations, Heroes, Diplomacy, Trade, Expeditions, Spells, Settings, Official Fandom, and Command Card buttons—replacing raw text/emoji fallbacks.
>
> 5. **Blender 3D & Icon Pipeline + Mandatory Disclosure Rule:** Generate `.blend` assets and export `.glb` Boss models + Blender-rendered `.png` UI icons into `/public/assets/`. **CRITICAL DISCLOSURE RULE:** If Blender is unavailable in your environment and real Blender `.blend`/`.glb`/`.png` assets cannot be generated and imported, you **MUST explicitly state this on the VERY LAST LINE of your final response**.
>
> 6. **Verify & Push:** Run production build + automated tests verifying: (a) all 15 Campaign stages load and unlock sequentially, (b) Boss Waves trigger strictly on Stages 5, 10, and 15 with the 15s cutscene and skip control, (c) all `ArtDef.json` UI button & Top-Left resource icon paths resolve with zero broken images. Commit cleanly and push directly to **`https://github.com/FahmiGF/The-Kingdoms`**.
