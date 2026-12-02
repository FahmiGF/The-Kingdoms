# The Kingdoms v0.5 — Expanded PRD & Research Plan: Mythic Heroes, Broadened Tech Tree, Cultural Buildings & Tactical Formations

This specification expands **The Kingdoms** into a full-scale 4X Civilization and tactical Kingdom-Maker RTS by introducing **Cultural & Research-Boosting Buildings**, a **6-Branch Five-Era Technology Tree**, **Global Mythological Heroes** with RPG stat allocation (**STR, AGI, INT, VIT, CHA, WIS**) and personal skill trees, **Tactical Army Formations** (**Wedge**, **Loose**, **Shielded**, and more), and the next-stage **v0.5 → v0.6 Research & Engineering Plan**.

## Playable preview · 2 December 2026

Start the game with `npm start` and open the local address it prints. In a campaign, press **T** and fund **Writing & Scribing** with Town Hall income to unlock the Library. To try a hero immediately, start a Modern free-build sandbox, place a Shrine of Legends with a vacant neighboring tile, press **H**, and summon a champion. Select a friendly unit and press **Z / X / C / V / B** to group available nearby units and issue a formation. Right-click a destination to move the squad.

| System | Implemented in preview 1 | Remaining release work |
| --- | --- | --- |
| Culture | Nine gated buildings with the specified costs and outputs. Library staffing, capped adjacency, Amphitheater happiness and Library aura, Hearth claims and XP, Observatory vision and faster trips, permanent translations, museum exhibits, extended adjacency and University research slots. Culture contributes era score. | House of Wisdom cross-faction discounts need faction-owned technology rules. Institute project acceleration depends on Science Victory. The existing decree system already applies kingdom-wide. |
| Research | Five eras, six branches and 55 nodes including Fine Arts Patronage. Six designated keystones per era, three required for advancement, funded projects, cancellation and equal-share University research. Existing campaign chapter conditions remain active. Version 4 saves load into version 5. | Some nodes provide progression or unlocks only. Additional military units, logistics and diplomatic effects from section 2 still need individual acceptance tests. |
| Heroes | Ten summonable champions, individual active commands, level 1–20 XP, six allocatable attributes, attribute respec, all 15 skill nodes, tier gates, capstone actions, shrine revival and persistent saves. | Affinities, several signature passives, attribute secondary effects and ability details remain partial. Examples include Sinbad's dash, Athena's infantry slot rearrangement, Babe the Blue Ox and the weather passive. Test each champion against its section 3 contract. |
| Formations | Squad grouping, formation bar, five hotkeys, leader banners, one anchor path, swept slot movement, fallback along the anchor trail, four-tile mounted charges, shield brace, reflection and checked knockback. | Tune matchup outcomes, Column territory speed, Square layout, Wedge turn rate, charge anticipation and faction-specific presentation. Test dynamically closing gates with full squads. |
| v0.6 | Seeded combat telemetry and 30 wall passage fixtures. Hero-led long expeditions can return a Mythic Laurel. | Three-slot equipment and the 24-relic roster, four victory routes, bridges/elevation, espionage, full economic AI telemetry and Blender assets are outstanding. The preview renders procedural geometry. |

### Verification

- `npm test` runs the Goblin Den scenarios, campaign, navigation and expansion tests. The campaign fixture completed at **1,038 simulated seconds**. The expansion scenarios exercise adjacency from zero to four neighbors, research funding/refunds, save migration, hero points and revival, and frontal versus rear impact.
- Two Edge browser checks exercised sandbox entry, the H and T panels, research funding/cancellation, save import, shrine recruitment and a hero ability.
- `npm run sim:balance` ran 100 seeded three-against-three engagements. Wedge won 34/34 against Loose. Loose won 22/33 against Shielded, with 11 timeouts. Shielded lost 33/33 against Wedge. Equal unit counts give the Heavy Knights and Militia different combat budgets. Measure equal-resource armies alongside this fixture before changing brace damage.
- All **30/30** faction–formation passage fixtures completed with zero blocked-cell observations. These fixtures exercise a fixed wall with a single passage. The 20–30 minute skirmish pacing requirement still needs an autonomous economy scenario.

## Engineering sequence and release checks

1. **Catalog and saves.** Give technologies, buildings, heroes and formations stable IDs. Map old technology names, preserve RP already spent and load an in-progress v0.4 expedition. Validate all unlock references. Mark at least three reachable keystones in each transitional era. Test advancing with two and three keystones while retaining campaign chapter requirements.
2. **Culture and research.** Add building output and scholar assignments to the simulation tick. Show base income, staff, adjacency and other modifiers separately in the build inspector. With one unstaffed Library and all other modifiers neutral, zero through four eligible neighbors should produce 2.5, 2.875, 3.25, 3.625 and 3.625 Library RP/s. Check ownership, construction completion, demolition, range boundaries and save/load mid-research.
3. **Heroes.** Implement one complete hero through summon, XP, allocation, ability use, defeat, revival and reload before adding the remaining nine. Verify level 20 grants exactly 57 earned attribute points and 19 earned skill points, with no duplicate awards after loading. Test cap increases, respec refunds, tier restrictions and the caps on cooldown and revival reductions.
4. **Formations.** Deliver a mounted Wedge, ranged Loose squad and stationary Shielded squad on the same test map first. Then add Square and Column. Test narrow gates, diagonal corners, rotated headings, gate closure during a charge and knockback toward a wall. A valid destination on the far side of a wall still requires a traversable route. Assert one impact per armed charge and reflection only inside the frontal brace arc.
5. **v0.6 research.** Use the six pillars in section 6 as the backlog. For the balance harness, record seeds, factions, formations, map, wall intersections, matchup results and era timestamps. Replay failing seeds. Report skirmish pacing separately from campaign timing. Verify Blender sources, exported models, scale, silhouettes and runtime placement before marking manifest entries complete.

### Preview tuning decisions

- A completed Town Hall produces 1 base RP/s. Adjacency uses center-to-center distance of six tiles, extended to ten by a completed Printing Press. The Amphitheater adds 15 percentage points to the Library multiplier. Every 100 cumulative Culture adds one era point.
- Fine Arts Patronage costs 185 RP. The first technology in each branch and era is its keystone. Technologies require the preceding era's branch keystone. Movable Type and Scientific Method can be reached before building the University. Two simultaneous projects split available RP equally. Cancellation refunds the invested amount.
- A hero needs 50 times its current level in XP for each level-up. Tier-one nodes permit two ranks and later nodes permit one. The 19 earned skill points require choices at level 20. Attribute respec returns all earned attribute points. Shrine recruitment currently has no additional resource fee.
- An individual mounted unit arms after four forward tiles above 80% of its reference speed. Stopping, turning sharply or changing formation resets progress. Reflection uses half the bonus component. Release thresholds still need equal-budget matchup bands, economy pacing distributions and victory criteria.

---

### 1. Cultural & Research-Boosting Buildings (Culture → Science Synergy)

In *The Kingdoms v0.5*, **Culture** is no longer cosmetic—it acts as a force multiplier for **Research Points (RP)**, **Border Expansion**, **Hero XP**, and **Golden Age** triggers. Placing Cultural buildings adjacent to a **Library** or **Town Hall** grants an **Adjacency Synergy Bonus (`+15%` RP per adjacent cultural structure, up to `+45%`)**.

| Building | Era Unlock | Tech Prerequisite | Cost | Base RP & Culture Output | Special Synergy & Kingdom Effect |
| --- | --- | --- | --- | --- | --- |
| **Storyteller's Hearth** | Era I (Tribal) | *Oral Tradition* | `35T, 15F` | `+1.0 RP/s`, `+2 Culture/s` | Expands territory borders by `+2` tiles; gives nearby Heroes `+10%` XP gain. |
| **Library** | Era I (Tribal) | *Writing & Scribing* | `45T, 25S` | `+2.5 RP/s`, `+1 Culture/s` | Houses up to 3 Scholar workers (`+1.0 RP/s` each); core anchor for Cultural Adjacency bonuses. |
| **Amphitheater** | Era II (Classical) | *Civic Drama* | `60S, 40T, 25G` | `+1.5 RP/s`, `+5 Culture/s` | Boosts Kingdom Happiness by `+12%`; grants `+15%` RP boost to any **Library** within 6 tiles. |
| **Observatory** | Era II (Classical) | *Astronomy & Optics* | `75S, 30T, 40G` | `+4.0 RP/s`, `+2 Culture/s` | Reveals fog-of-war in a 16-tile radius; reduces **Traveler Expedition** duration by `15%`. |
| **House of Wisdom** *(Bayt al-Hikma)* | Era III (Medieval) | *Scholasticism* | `110S, 70T, 90G` | `+7.0 RP/s`, `+6 Culture/s` | Translates **Expedition Relics** into permanent `+5%` global RP multipliers; unlocks cross-faction tech discounts (`-10%` RP cost). |
| **Scriptorium & Printing Press** | Era IV (Renaissance) | *Movable Type* | `95S, 80T, 110G, 30I` | `+9.5 RP/s`, `+8 Culture/s` | Broadcasts Royal Decrees kingdom-wide; doubles **Cultural Adjacency** radius from 6 to 10 tiles. |
| **Grand Opera & Museum** | Era IV (Renaissance) | *Fine Arts Patronage* | `130S, 90T, 140G` | `+5.0 RP/s`, `+14 Culture/s` | Displays up to 4 **Expedition Relics** (each displayed relic adds `+3 RP/s` and `+4%` Happiness). |
| **National University** | Era IV (Renaissance) | *Scientific Method* | `150S, 100T, 160G, 40I` | `+13.0 RP/s`, `+7 Culture/s` | Unlocks Tier IV–V keystone technologies; allows 2 technologies to be researched simultaneously. |
| **Modern Research Institute** | Era V (Modern) | *Applied Physics* | `200S, 160I, 220G` | `+22.0 RP/s`, `+10 Culture/s` | Powers **Modern Era** military/aether-tech synthesis and accelerates **Science Victory** projects. |

*(Resource Key: `T` = Timber, `S` = Stone, `F` = Food, `G` = Gold, `I` = Iron.)*

---

### 2. Broadened Five-Era Technology Research Tree

Technologies are unlocked by allocating accumulated **Research Points (RP)** across **6 interconnected branches** (`[T]` hotkey). Every Era transition requires completing at least **3 Keystone Techs** from the current Era before upgrading the **Town Hall**.

| Branch | Era I: Tribal Age | Era II: Classical Age | Era III: Medieval Age | Era IV: Renaissance Era | Era V: Modern Era |
| --- | --- | --- | --- | --- | --- |
| **1. Stone & Fortification** | *Timbercraft* (20 RP): Wooden Wall, Gate & Watchtower.<br>*Stone Quarrying* (40 RP): Enables Stone mining. | *Stone Masonry* (60 RP): **Stone Wall, Stone Gate, Stone Tower**.<br>*Stone Torsion* (75 RP): **Stone Ballista Building**. | *Heavy Masonry* (110 RP): `+40%` Stone Wall HP.<br>*Counterweight Siege* (125 RP): **Stone Catapult Building**. | *Star-Fort Geometry* (175 RP): Bastion walls reflect `15%` melee siege dmg.<br>*Reinforced Bastions* (190 RP): Bombard Towers. | *Reinforced Concrete* (250 RP): Concrete Walls & Blast Gates.<br>*Bunker Engineering* (280 RP): Anti-artillery shelters. |
| **2. Military & Formations** | *Tribal Warbands* (20 RP): Militia & Dagger Warriors.<br>*Basic Shieldcraft* (30 RP): Unlocks **Shielded Formation**. | *Stirrups & Cavalry* (65 RP): Mounted units + **Wedge Formation & Charge Attack**.<br>*Skirmish Drills* (55 RP): **Loose Formation**. | *Chivalry & Elites* (120 RP): Tier 1 Elite Promotions + **Phalanx/Square Formation**.<br>*Plate Armor* (115 RP): `+4` Armor to heavy infantry/cavalry. | *Black Powder Chemistry* (180 RP): Arquebusiers & Field Cannons.<br>*Combined Arms* (195 RP): `+15%` formation transition speed & aura stacking. | *Rifled Ordnance* (275 RP): Modern Artillery Battery.<br>*Mechanized Doctrine* (300 RP): Rifle Squads, Anti-Armor & Rapid Deployment. |
| **3. Science & Culture** | *Oral Tradition* (15 RP): Storyteller's Hearth.<br>*Writing & Scribing* (30 RP): **Library**. | *Civic Drama* (60 RP): Amphitheater.<br>*Astronomy & Optics* (70 RP): Observatory. | *Scholasticism* (115 RP): **House of Wisdom**.<br>*Heraldry & Lore* (105 RP): `+20%` Hero XP & Index discovery bonuses. | *Movable Type* (170 RP): Printing Press.<br>*Scientific Method* (200 RP): **National University** (dual-queue research). | *Applied Physics* (280 RP): **Modern Research Institute**.<br>*Global Broadcast* (310 RP): `+35%` Culture & Diplomatic influence. |
| **4. Economy & Logistics** | *Foraging & Axes* (20 RP): `+25%` Timber/Food.<br>*Primitive Barter* (25 RP): Basic Tax Ledger. | *Crop Rotation* (55 RP): `+30%` Farm output.<br>*Currency & Markets* (70 RP): Trade Caravans & Markets. | *Feudal Guilds* (100 RP): `-15%` build time.<br>*Deep Mining* (115 RP): Unlocks Iron extraction & Smelteries. | *Mercantilism & Banking* (165 RP): `+25%` Gold interest & Trade route cap.<br>*Supply Convoys* (175 RP): Field healing/ammo wagons. | *Industrial Metallurgy* (260 RP): `+40%` Iron/Stone.<br>*Mechanized Logistics* (285 RP): `+20%` global move speed & `+30` pop cap. |
| **5. Exploration & Arcana** | *Cartography* (25 RP): **Traveler's Guildhall** & Short Expeditions (30s). | *Compass & Astrolabe* (65 RP): Unlocks **Medium Expeditions (1m)** & `+10%` success.<br>*Elemental Attunement* (75 RP): Arcane/Spirit buildings. | *Outer-Map Charts* (120 RP): Unlocks **Long Expeditions (2m)**.<br>*Relic Binding* (130 RP): Equippable Hero Relics. | *High Arcana* (190 RP): Top-tier Elven/Demon/Spirit/Fairy Elites.<br>*Grand Expedition Fleet* (185 RP): Up to 5 simultaneous Travelers. | *Aether-Tech Synthesis* (320 RP): Hybrid Arcane-Modern units & Wonders.<br>*Planar Telemetry* (310 RP): Reveals entire map & `+25%` Relic rarity. |
| **6. Heroism & Myth** | *Shrine of Legends* (35 RP): Summon 1st **Mythological Hero** (Cap: 1). | *Heroic Oaths* (75 RP): Unlocks Hero **Skill Tree Tier 2** & Stat Respec. | *Pantheon Hall* (135 RP): Hero Cap increased to **2**; unlocks Relic Weapon slots. | *Mythic Ascension* (205 RP): Unlocks Hero **Ultimate Capstones** (Tier 3). | *Immortal Vanguard* (300 RP): Hero Cap increased to **3**; `-40%` Hero revive timer. |

---

### 3. Global Mythological Heroes Roster

Heroes are persistent, levelable champion units summoned at the **Shrine of Legends / Pantheon Hall**. Each Hero belongs to a world mythology, carries a signature **Formation Affinity**, and levels up from **Level 1 to Level 20** through combat, Expeditions, and Era milestones.

| Hero | Mythology / Origin | Combat Archetype | Base Stats *(STR / AGI / INT / VIT / CHA / WIS)* | Signature Passive & Active Abilities |
| --- | --- | --- | --- | --- |
| **Thor** | **Norse** | Frontline Bruiser / Anti-Siege | `16 / 9 / 7 / 15 / 11 / 8` | **Mjölnir's Call (Active):** Hurls lightning hammer in a line dealing heavy AoE shock damage and stunning enemies.<br>**Stormbreaker (Passive):** `+50%` bonus damage vs. Demons, Stone Walls, and Siege engines. |
| **Hermes** | **Greek** | Hyper-Mobile Scout / Expedition Master | `8 / 18 / 12 / 9 / 13 / 10` | **Winged Caduceus (Active):** Grants nearby allies `+45%` movement speed and `25%` evasion for 10s.<br>**Swift Envoy (Passive):** Cuts **Traveler Expedition** time by `25%` and doubles Loose Formation kiting speed. |
| **Athena** | **Greek** | Tactical Commander / Shield Specialist | `10 / 10 / 16 / 12 / 15 / 14` | **Aegis Formation (Active):** Instantly locks nearby infantry into **Shielded Formation** with a temporary `300 HP` damage-absorbing barrier.<br>**Patron of Wisdom (Passive):** `+15%` Library RP generation while stationed near the Town Hall. |
| **Mars** | **Roman** | Cavalry / Charge Warlord | `17 / 12 / 8 / 14 / 14 / 7` | **Imperial Wedge (Active):** Triggers an unstoppable **Wedge Charge** aura (`+60%` charge impact damage & fear).<br>**Legion Discipline (Passive):** Nearby units gain `+12%` attack damage and never suffer morale penalty. |
| **Sinbad** | **Arabian** | Master Explorer / Trade & Relic Hero | `11 / 15 / 13 / 11 / 14 / 11` | **Seven Voyages (Passive):** Expeditions launched while Sinbad is active have `+20%` rare/epic Relic chance and `+30%` Gold yield.<br>**Scimitar Tempest (Active):** Rapid multi-target dash strike that steals Gold on hit. |
| **Al-Hakim** *(Jinn-Bound Sage)* | **Arabian** | Arcane Controller / Science Booster | `7 / 10 / 18 / 9 / 11 / 17` | **Sandstorm Veil (Active):** Summons a swirling desert storm that blinds enemy archers/artillery (`-50%` accuracy).<br>**House of Lore (Passive):** Boosts **House of Wisdom** & **Library** RP output by `+25%`. |
| **Paul Bunyan** | **American (US Folklore)** | Titan / Economy & Siege Breaker | `19 / 6 / 6 / 18 / 10 / 7` | **Timber Cleave (Active):** Sweeping giant axe arc that knocks back squads and deals massive structural damage to walls/gates.<br>**Frontier Legend (Passive):** Workers within 10 tiles gather Timber & Stone `+40%` faster; summons **Babe the Blue Ox** at Ultimate tier. |
| **Thunderbird** | **American (Native / US Myth)** | Sky-Spirit Striker / Weather Shaper | `11 / 16 / 15 / 10 / 9 / 16` | **Tempest Dive (Active):** Calls down twin lightning bolts that shatter **Shielded Formations** and strip armor.<br>**Sky Sovereign (Passive):** Amplifies dynamic storm/night buffs for **Spirits** and **Fairies** *(still respects wall-blocking rules)*. |
| **Sun Wukong** | **Chinese** | Trickster Duelist / Flanker | `15 / 17 / 11 / 12 / 10 / 11` | **72 Transformations (Active):** Spawns 2 illusory clones that draw tower/ballista fire and flank enemy backlines.<br>**Ruyi Jingu Bang (Passive):** Extending staff attacks hit up to 3 enemies in a line. |
| **Anubis** | **Egyptian** | Anti-Demon / Spirit Warden | `12 / 11 / 15 / 13 / 10 / 16` | **Weighing of the Heart (Active):** Marks a high-HP target (Elite/Demon/Hero); if slain within 8s, restores `25%` HP to nearby allies and yields `+25 RP`.<br>**Soul Ward (Passive):** Reduces incoming Dark/Fire damage by `30%`. |

---

### 4. Hero RPG Stat System & Skill Point Tree

#### 4.1 Attribute Point Allocation (Per Hero Level-Up)

Every time a Hero levels up (`Lv 1 → Lv 20`), the player receives **+3 Attribute Points** and **+1 Hero Skill Point**, assignable directly in the **Hero Inspector (`[H]` hotkey)**:

| Attribute | Primary Stat Scaling (Per +1 Point) | Secondary / Strategic Effect |
| --- | --- | --- |
| **STR (Strength)** | `+3.0` Base Melee Damage, `+1.5%` Armor Penetration | `+2.0%` Siege/Wall Damage and higher knockback resistance during **Wedge Charges**. |
| **AGI (Agility)** | `+2.5%` Attack Speed, `+1.5%` Critical Strike Chance | `+0.08` Movement Speed, `+1.0%` Evasion, and faster **Loose Formation** volley cadence. |
| **INT (Intelligence)** | `+3.5` Magic/Ability Power, `+2.0%` Cooldown Reduction | `+2.0%` Passive Research Point (RP) aura when stationed near Libraries or Universities. |
| **VIT (Vitality)** | `+25` Max HP, `+0.4` Base Armor | `+0.6 HP/s` out-of-combat regeneration and `-3%` Hero revival wait time. |
| **CHA (Charisma)** | `+1.5%` Aura Radius & Allied Squad Damage Bonus | `+1.0%` Kingdom Happiness aura, cheaper Diplomatic treaties, and stronger **Formation** stat bonuses. |
| **WIS (Wisdom)** | `+2.5%` Healing & Shield Potency, `+2.0%` Magic Resistance | `+1.5%` Expedition Success Rate & Relic Discovery chance when advising the Guildhall. |

#### 4.2 Hero Personal Skill Tree (3-Branch Matrix)

Each Hero spends **Hero Skill Points** across 3 specialized branches (total 19 points by Level 20):

1. **Warlord Branch (Combat & Formations):**
* *Tier 1:* **Vanguard Strike** (`+15%` Active ability damage) / **Drilled Ranks** (`+15%` stat bonus to current active Army Formation).
* *Tier 2:* **Relentless Momentum** (Kills reset `25%` of active cooldowns) / **Breaker of Gates** (`+35%` squad damage vs. Gates & Siege).
* *Tier 3 Capstone:* **Mythic Avatar** (Activate for 15s: `+40%` STR/AGI/VIT, glowing mythic aura, immune to slow/stun).


2. **Sovereign Branch (Kingdom, Culture & Research):**
* *Tier 1:* **Patron of Scholars** (`+15%` RP in nearby Libraries) / **Inspiring Presence** (`+10%` worker gather speed).
* *Tier 2:* **Diplomatic Immunity** (`+15` relation with Elves/Spirits/Fairies) / **Tax Collector's Favor** (`+15%` Gold from Markets & Trade Caravans).
* *Tier 3 Capstone:* **Golden Decree** (Instantly grants `+150 RP` and triggers a 30s mini-Golden Age for the province).


3. **Pathfinder Branch (Expeditions, Relics & Mobility):**
* *Tier 1:* **Trailblazer** (`-10%` Expedition duration) / **Scout's Eye** (`+4` Hero vision radius).
* *Tier 2:* **Relic Hunter** (`+15%` Rare/Epic Relic drop rate) / **Ambush Mastery** (First attack from fog/forest deals `2.0x` damage).
* *Tier 3 Capstone:* **Mythic Expedition** (Allows the Hero to personally lead a **Long Expedition** with `95%` base success rate and guaranteed **Mythic Relic** drop).


---

### 5. Tactical Army Formations & Charge Mechanics

Players select any squad and toggle formations via the **Formation Bar** (or hotkeys `Z / X / C / V / B`). Formations dynamically compute relative slot offsets around the squad's centroid/leader while **strictly respecting the airtight `NavGrid` wall-blocking and circle-vs-AABB collision rules**.

| Formation | Hotkey | Intended Unit Classes | Movement & Stat Modifiers | Special Combat Mechanic | Hard Counter / Weak Against |
| --- | --- | --- | --- | --- | --- |
| **Wedge Formation** *(Triangle Spearhead)* | `[Z]` | **Cavalry, Horse Archers, Mounted Heroes (Mars)** | `+20%` Charge Speed ramp-up; `-10%` Turn Rate; `+10%` Frontal Armor. | **Charge Bonus & Charge Attack:** After moving unobstructed for `4+` tiles toward a target, cavalry enter **CHARGING** state (dust trail + lance-lower animation). First impact deals **`+120%` Bonus Charge Damage**, **Knocks Back** infantry by `1.5` tiles, and applies **Disrupted** (`-20%` armor for 4s). | **Crushes:** Loose Formation, Archers, Mages, Catapults.<br>**Countered by:** Shielded Formation (Brace), Phalanx/Square, Stone Walls. |
| **Loose Formation** *(Staggered Spread)* | `[X]` | **Archers, Elven Mages, Pixies, Rifle Squads** | `1.6x` spacing between units; `+10%` Movement Speed; `-15%` Melee Defense. | **Anti-Splash Dispersion:** Reduces incoming **AoE splash damage** (Stone Catapults, Modern Artillery, Fireballs) and arrow volleys by **`-40%`**. Allows rapid stutter-step kiting. | **Crushes:** Siege Batteries, Slow Heavy Infantry, AoE Casters.<br>**Countered by:** Cavalry **Wedge Charge** (units are isolated and easily trampled). |
| **Shielded Formation** *(Shield Wall / Testudo)* | `[C]` | **Shielded Infantry, Footmen, Elven Captains, Wardens** | `0.75x` tight spacing; `-35%` Movement Speed; **`+50%` Frontal Armor**. | **Arrow Ward & Anti-Charge Brace:** Reduces frontal ranged/bolt damage by **`-60%`**. When stationary for `1.5s`, activates **BRACE**—completely negating enemy **Wedge Charge** knockback and reflecting `50%` of the Charge Bonus damage back onto attacking horses! | **Crushes:** Archers, Crossbowmen, Frontal Cavalry Wedge Charges.<br>**Countered by:** **Stone Catapult / Artillery AoE**, Flank/Rear attacks, Demons' Burn AoE. |
| **Phalanx / Square** *(360° Anti-Cavalry)* | `[V]` | **Spearmen, Pikemen, Mixed Garrison** | `-45%` Movement Speed; `+30%` All-Around Armor. | **All-Direction Brace:** Eliminates flank vulnerability against circling cavalry and Fairy/Nightblade flankers. | **Crushes:** Flanking Cavalry & Assassins.<br>**Countered by:** Archers in Loose Formation & Catapults. |
| **Column March** *(Logistics)* | `[B]` | **All Units & Trade Escorts** | `+25%` Road/Territory Speed; `-25%` Defense if ambushed. | **Rapid Redeployment:** Narrow 2-wide line engineered to pass cleanly through **Wooden/Stone Gates** and mountain passes without traffic jams. | **Best for:** Reinforcements & Gate transit.<br>**Countered by:** Any combat formation if caught in transit. |

#### Implementation Spec for Formations + Airtight Pathfinding

1. **Virtual Leader + Slot Projection:** Each squad moves using a single A* path computed for its squad anchor (`NavGrid` strictly obeys `CELL_BLOCKED` walls and anti-diagonal rules). Individual unit slots are projected from the anchor's heading vector (`forward`, `right`).


2. **Wall-Safe Slot Clamping:** If a projected formation slot (e.g., wide **Loose Formation**) falls inside a `CELL_BLOCKED` wall tile, that unit's slot dynamically collapses inward to the nearest valid walkable tile—**never** pushing a unit through a wall.
3. **Charge State Machine (`FSM_CHARGE`):** Mounted units in **Wedge Formation** accumulate a `chargeMeter` (`0.0 → 1.0`) while moving at `>80%` max speed along an unobstructed vector. Reaching `chargeMeter >= 0.75` arms the **Charge Attack**; colliding with an enemy triggers the burst damage + knockback (or triggers **Brace Reflection** if the target is in stationary **Shielded Formation** facing within `±60°` of the impact vector).

---

### 6. Next-Phase Research Plan & Engineering Roadmap (v0.5 → v0.6)

To keep development disciplined, verifiable, and scalable for the repository, the next PRD/Research phase should focus on six high-leverage pillars:

1. **Hero Relic & Equipment System (Closing the Expedition Loop):**
* *Research Goal:* Define 24 tiered Relics (Common → Mythic) dropped exclusively by **Short/Medium/Long Expeditions** and **Mythic Hero Quests**.
* *Mechanics:* Each Hero gets **3 Relic Slots** (*Weapon, Artifact, Banner*) that visually tint/augment their aura and stack with STR/AGI/INT/VIT/CHA/WIS.


2. **Multiple 4X Victory Conditions (True Civilization Depth):**
* **Domination Victory:** Capture/raze all rival Town Halls.
* **Science Victory:** Reach Modern Era, build the **Modern Research Institute**, and complete the 3-stage *Aether-Tech Synthesis Project*.
* **Cultural Victory:** Accumulate dominant Culture via **Amphitheaters, House of Wisdom, Opera/Museums**, and **World Wonders** until rival borders flip.
* **Diplomatic Victory:** Forge alliances with at least 3 factions (Humans, Elves, Spirits, Fairies) and pass the *Continental Accord*.


3. **Terrain Elevation, Rivers & Bridge Chokepoints:**
* *Research Goal:* Add high-ground ranged bonuses (`+15%` range/damage for Archers & Stone Ballistae on hills) and destructible/buildable **Stone Bridges** so **Shielded Formations** and **Wedge Charges** become deeply terrain-dependent.


4. **Espionage & Sabotage (Late Medieval → Modern Era):**
* *Research Goal:* Introduce **Spy / Scout** actions usable by **Travelers** or **Nightblades**: *Steal Research Points*, *Sabotage Stone Gate* (briefly forces an enemy gate open for 8s), or *Incite Unrest* (drops enemy Happiness by `-20%`).


5. **Automated Combat & Economy Balance Telemetry:**
* *Engineering Plan:* Build a headless simulation test harness (`npm run sim:balance`) that runs 100 fast-forwarded AI-vs-AI skirmishes verifying:
* Zero wall-clipping violations across all 6 factions & 5 formations.
* Fair rock-paper-scissors win rates: **Wedge Charge > Loose Archers > Shielded Infantry > Wedge Charge**.
* Pacing curves ensuring Tribal → Modern progression lands smoothly within 20–30 minutes in Skirmish.


6. **Blender 3D Asset Pipeline Expansion (`v0.5` Models):**
* Extend the Blender `.blend → .glb` asset manifest to include the **10 Mythological Heroes** (with distinct weapon silhouettes like Mjölnir, Caduceus, Giant Axe, and Ruyi Staff), **9 Cultural/Research Buildings** (Library, Amphitheater, House of Wisdom, Observatory, Museum), and **Formation Banner Decals** floating cleanly above squad leaders.
