# The Kingdoms v0.9 — "The Air Update" Production PRD & Engineering Masterplan (Codex Ready)

> **Repository Target:** `https://github.com/FahmiGF/The-Kingdoms`  
> **Single Canonical Entry URL:** `http://127.0.0.1:5173/`  
> **Core Pillars:** Dedicated 3D Air Altitude Layer (`AirNavLayer`), Five-Era Aerial Roster (Tribal Birds → Classical Armored Eagles & Night-Stealth Owls → Medieval Iron Eagles, Oily Fiery Napalm Eagles & Wooden Wright Brothers Planes → Renaissance Iron/Heavy Planes → Modern Helicopters, Apaches, Fighter Jets & Stealth Bombers), 5 New Map Mineral Veins (**Copper, Bronze, Iron, Gold, Aluminium**), Air Infrastructure & Anti-Air Defenses, and Blender 3D Asset Pipeline.

---

## 1. Map Mineral Veins & Metallurgy Economy Expansion

To fuel both the **v0.8 Naval Fleet** (Copper/Iron ships) and the **v0.9 Air Force** (Bronze/Iron eagles and Aluminium modern aircraft), every map generator (Standard, Campaign, Endless, Wave Defense, and Sea Maps) spawns **5 distinct visible 3D mineral veins** with shimmering ore shaders and dedicated mining rates.

| Mineral Vein | Map Spawn & Visual Identity | Era Extraction Unlock | Extraction Building | Base Yield & Strategic Role |
| :--- | :--- | :--- | :--- | :--- |
| **Copper Vein** (`Cu`) | Reddish-orange metallic rock outcrops near foothills and coastal cliffs. | **Era I (Tribal)** *(Basic)* / **Era II** *(Full)* | *Copper Mine / Quarry* (`40T, 20S`) | `+3.0 Copper/s`. Essential for Classical **Copper Boats/Warships**, **Copper Bomber Ships**, and smelting **Bronze**. |
| **Bronze Vein** (`Bz`) | Warm golden-brown alloy-rich ancient seams found near river basins and central atolls. | **Era II (Classical Age)** — *Bronze Metallurgy* | *Bronze Foundry / Vein Mine* (`50T, 35S`) | `+2.5 Bronze/s` *(also craftable at Smeltery from Copper + Timber)*. Required for **Bronze Plated Eagles**, Classical elite weapons, and armor upgrades. |
| **Iron Vein** (`Fe`) | Dark gunmetal-grey jagged seams in highlands and inner islands. | **Era III (Medieval Age)** — *Deep Mining* | *Iron Mine / Smeltery* (`70S, 50T, 45G`) | `+2.5 Iron/s`. Core resource for **Iron Plated Eagles**, **Iron Planes**, **Heavy Planes**, **Iron Ships**, **Galleons**, and plate armor. |
| **Gold Vein** (`Au`) | Bright gleaming gold-flecked quartz deposits in contested central zones & volcanic atolls. | **Era I–II** — *Surface Panning / Mining* | *Gold Mine* (`55T, 40S`) | `+3.5 Gold/s`. High-value treasury income fueling **Trading Outposts**, **Hero upgrades**, **Rare Relics**, and high-tier aircraft/battleships. |
| **Aluminium Vein** (`Al`) | Silvery-white bauxite plateaus that appear on outer ridges and late-game industrial sectors. | **Era V (Modern Era)** — *Bauxite Refining* | *Aluminium Refinery* (`110S, 90I, 100G`) | `+3.0 Aluminium/s`. Mandatory lightweight aerospace metal for **Helicopters**, **Apaches**, **Fighter Jets**, **Stealth Bombers**, and **Aircraft Carriers**. |

*(Resource Bar Update: Add compact hover-expandable **Metals Tray** in the Top Resource Bar displaying `Cu`, `Bz`, `Fe`, `Al` alongside `Food`, `Timber`, `Stone`, `Gold`, and `RP` so the top bar stays clean and uncluttered.)*

---

## 2. Air Infrastructure & Anti-Air Defense Buildings

| Building | Era & Tech Requirement | Cost (`T/S/G/Cu/Bz/Fe/Al`) | HP / Arm | Function & Role |
| :--- | :--- | :--- | :--- | :--- |
| **Tribal Roost / Aviary** | Era I (*Avian Taming*) | `35T, 15F` | `280 / 2` | Trains **Pigeons**, **Hawks**, and **Eagles**. |
| **Classical Falconry Hall** | Era II (*Bronze Metallurgy*) | `55T, 35S, 20Bz` | `460 / 5` | Trains **Bronze Plated Eagles** and **Swift Leather Owls**; heals perched air units (`+10 HP/s`). |
| **Medieval Timber Airstrip** | Era III (*Early Aerodynamics*) | `80T, 60S, 35Fe` | `640 / 7` | Trains **Iron Plated Eagles**, **Trained Oily Fiery Eagles**, and **Wooden Wrights Brother Planes**. |
| **Renaissance Hangar** | Era IV (*Propeller Engineering*) | `100T, 90S, 60Fe, 40G` | `880 / 10` | Trains **Iron Planes** and **Heavy Planes**; increases global air unit speed by `+10%`. |
| **Modern Airbase & Helipad** | Era V (*Jet Propulsion & Bauxite Refining*) | `140S, 120Fe, 100Al, 160G` | `1,850 / 15` | Trains **Helicopters**, **Apaches**, **Fighter Jets**, and **Stealth Bombers**; houses integrated **Air-Defense Radar** (reveals **Stealth Bombers** within 10 tiles). |
| **Anti-Air Flak Tower / SAM Site** | Era IV (*Flak*) → Era V (*SAM*) | `85S, 60Fe, 50G` (IV) / `110S, 80Al, 90G` (V) | `780 / 9` → `1,300 / 14` | Dedicated anti-air defense (Range `12→16`, `+120%` bonus dmg vs. Air units). Era V SAM upgrade detects Stealth units within 11 tiles. |

---

## 3. Five-Era Aerial Unit Roster & Stats

All true Air units operate on the **Air Altitude Layer (`y = 4.5` to `8.5` tiles above ground)**, allowing them to fly smoothly over **Wooden/Stone/Concrete Walls**, rivers, cliffs, and oceans. They can be targeted by **Arrow Towers, Fortresses, Archers, Elven Mages, Stone Ballistae, Cruisers, Anti-Air Flak/SAM Towers, and enemy Air units**.

| Era | Air Unit | Role / Class | Cost | HP / Arm / Spd | Attack, Range & Signature Mechanics |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Era I: Tribal Age** | **Pigeon** | Cheap Air Harasser / Debuffer | `15F, 10T` | `45 / 0 / 5.2` | **Poop Drop:** Drops messy droppings from above (`6 dmg / 1.8s`, Range `1.5` directly beneath). Applies **Blinded / Grossed Out** (`-20%` enemy accuracy & `-15%` move speed for `3.5s`). Great for disrupting early archers and workers. |
| **Era I: Tribal Age** | **Hawk** | Fast Claw Skirmisher | `25F, 15T` | `75 / 1 / 5.8` | **Talon Dive:** Fast swooping claw strike (`14 dmg / 1.2s`, Melee Air). `+40%` bonus damage vs. enemy **Pigeons**, scouts, and unarmored workers. |
| **Era I: Tribal Age** | **Eagle** | Heavy Tribal Air Striker | `35F, 20T, 10G` | `110 / 2 / 5.0` | **Raptor Claws:** Powerful diving talon rend (`20 dmg / 1.5s`, Melee Air). Ignores `25%` light armor; strong all-purpose early air superiority unit. |
| **Era II: Classical Age** | **Bronze Plated Eagle** | Armored Offensive Striker | `45F, 25Bz, 20G` | `210 / 6 / 4.8` | **Bronze-Clad Dive:** Armored chest & talon guards reduce incoming arrow damage by `30%`. Deals `32 dmg / 1.4s` with **`+50%` bonus vs. archers and enemy birds**. |
| **Era II: Classical Age** | **Swift Leather Owl** | Night-Stealth Scout / Light Harasser | `30F, 20T, 15G` | `95 / 2 / 6.4` | **Nocturnal Shroud:** Deals tiny claw damage (`9 dmg / 1.5s`), provides huge `14`-tile vision radius. **Hides invisibly during Dusk/Night cycles**—completely undetectable unless an enemy unit, Watchtower, or Radar is within a **close `3.5`-tile reveal radius**. |
| **Era III: Medieval Age** | **Iron Plated Eagle** | Heavy Armored Air Bruiser | `55F, 35Fe, 35G` | `340 / 10 / 4.5` | **Iron Talon Rend:** Heavy iron-forged plating resists arrow towers (`-40%` ranged arrow dmg). Deals `46 dmg / 1.5s` and shreds medium infantry & rival air units. |
| **Era III: Medieval Age** | **Trained Oily Fiery Eagle** | Close-Range Napalm Bomber | `50F, 30T, 30G, 15Cu` | `185 / 3 / 5.1` | **Oily Napalm Drop:** Swoops low (`Range 2.0`) to ignite oil pouches, triggering an initial `28` fire burst plus a **continuous Napalm Burn Zone (`14 fire dmg/s` for `6 seconds` in a `2.2`-tile radius)**. Melts tight **Shielded Formations**, wooden walls, and siege crews. |
| **Era III: Medieval Age** | **Wooden Wrights Brother Plane** | Early Biplane Skirmisher / Bomb Dropper | `75T, 30Fe, 50G` | `290 / 4 / 6.2` | **Continuous Flight Pass:** Circles targets in smooth banked turns, dropping hand-tossed grenades/darts (`34` AoE splash dmg / `2.4s`, Range `4.5`). Fragile against fire and flak, but outruns all birds. |
| **Era IV: Renaissance Era** | **Iron Plane** | Armored Prop Fighter / Strafer | `85Fe, 55T, 80G` | `480 / 9 / 7.2` | **Twin-Gun Strafe:** High-speed armored propeller aircraft firing rapid forward machine-gun/swivel bursts (`48 dmg / 1.3s`, Range `7`). Excels at intercepting **Heavy Planes** and strafing exposed lines. |
| **Era IV: Renaissance Era** | **Heavy Plane** | Heavy Twin-Prop Bomber | `120Fe, 70T, 115G` | `760 / 12 / 5.4` | **Carpet Bombing Run:** Drops a line of 3 heavy iron bombs (`65` AoE splash dmg each / `4.2s`, `2.8`-tile radius). **`+125%` bonus damage vs. Stone Walls, Fortresses, Ports, and Battleships**. |
| **Era V: Modern Era** | **Helicopter** | Utility Transport & Light Support | `80Al, 50Fe, 100G` | `720 / 10 / 6.8` | **Airborne Deployment:** Can hover stationary, carries up to **8 modern infantry/Heroes** over walls/oceans, and provides door-gunner suppression (`32 dmg / 1.1s`, Range `8`). |
| **Era V: Modern Era** | **Apache** | Heavy Attack Gunship Helicopter | `130Al, 80Fe, 165G` | `1,050 / 14 / 7.0` | **Hellfire & 30mm Chain Gun:** Hovers and strafes smoothly. Fires rapid 30mm bursts (`42 dmg / 1.0s`, Range `10`) plus **Anti-Armor Missiles** (`115 dmg / 4.0s`, **`+100%` bonus vs. Tanks, Fortresses, Artillery & Battleships**). |
| **Era V: Modern Era** | **Fighter Jet** | Supersonic Air-Superiority Interceptor | `145Al, 70Fe, 190G` | `840 / 11 / 11.5` | **Afterburner & Air-to-Air Missiles:** Fastest unit in the game. Fires lock-on missiles (`95 dmg / 2.2s`, Range `13`, **`+150%` bonus vs. Air units**) and auto-detects **Stealth Bombers** within `8` tiles. |
| **Era V: Modern Era** | **Stealth Bomber** | Strategic Stealth Heavy Bomber *(Cap: 3 per Faction)* | `220Al, 110Fe, 280G` | `1,100 / 12 / 8.8` | **Radar-Absorbing Cloak:** Invisible to standard units, towers, and ships until it opens bomb bay doors (`2s` reveal) or enters close **Airbase Radar / SAM (`10–11` tiles)** or **Fighter Jet (`8` tiles)** range. Drops precision bunker-buster payload (`220` massive AoE dmg, `4.0`-tile radius / `6.5s`, **`+150%` vs. Concrete Walls, Wonders & Command HQs**). |

---

## 4. Fluid Air Flight & Combat Animations (`AirAnimSystem.ts`)

* **Avian Units (Pigeon, Hawk, Eagle, Bronze/Iron/Fiery Eagles, Swift Leather Owl):** Continuous wing-flap cycles (`sin(t * flapFreq)`), gliding soar intervals when cruising at top speed, steep nose-down **Talon Dive** swoops on attack, shimmering translucent silhouette for the **Swift Leather Owl** at night, and trailing orange embers + burning oil ground decals for the **Trained Oily Fiery Eagle**.
* **Fixed-Wing Aircraft (Wooden Wrights Brother Plane, Iron Plane, Heavy Plane, Fighter Jet, Stealth Bomber):** Never freeze in mid-air—maintain forward airspeed with smooth **banked roll turns** (`roll = clamp(-turnRate * 1.4, -0.75, 0.75)`), spinning propellers (Eras III–IV), glowing blue/orange jet afterburner cones + wingtip contrails (Era V), and visible falling bomb arcs with explosion shockwaves.
* **Rotorcraft (Helicopter & Apache):** High-speed spinning main & tail rotor discs, forward pitch tilt (`rotX = +0.22`) when accelerating, gentle hover bob when firing, muzzle flashes on chin cannons, and smoking missile trails.

---

## 5. Codex Implementation & Verification Directive (v0.9)

1. **Map Mineral Veins (`src/sim/MapGenerator.ts` & `src/data/resources.ts`):** Add **Copper, Bronze, Iron, Gold, and Aluminium** veins with distinct 3D ore meshes, mining buildings, and a compact Metals Tray in the Top Resource Bar.
2. **Dedicated Air Layer (`src/sim/AirNavLayer.ts` & `src/render/AirAnimSystem.ts`):** Implement altitude-layered flight (`y = 4.5–8.5`), banked fixed-wing orbiting, hovering rotorcraft, avian swoop-dives, Night Stealth + close-radius (`3.5`-tile) reveal for **Swift Leather Owl**, Radar/Jet reveal for **Stealth Bomber**, and continuous **Napalm DoT** ground fire zones for **Trained Oily Fiery Eagle**.
3. **Complete Five-Era Air Roster & Buildings (`src/data/airUnits.ts`):** Register all 14 air units (**Pigeon, Hawk, Eagle, Bronze Plated Eagle, Swift Leather Owl, Iron Plated Eagle, Trained Oily Fiery Eagle, Wooden Wrights Brother Plane, Iron Plane, Heavy Plane, Helicopter, Apache, Fighter Jet, Stealth Bomber**) and all 6 Air/Anti-Air buildings, syncing automatically with **Index/Collection**, **Official Fandom**, and **NPC Advisor** hints.
4. **Blender 3D Pipeline & Mandatory Disclosure Rule:** Author and export `.blend → .glb` avian rigs, biplanes, prop planes, helicopters, jets, and mineral veins into `/public/assets/models/air/` via Three.js `GLTFLoader`. **CRITICAL DISCLOSURE RULE:** If Blender is unavailable in your environment and real `.blend/.glb` assets cannot be generated and imported, you **MUST explicitly state this on the VERY LAST LINE of your final response**.
5. **Verification & GitHub Push:** Run build + automated tests verifying: (a) all 5 mineral veins spawn and extract properly, (b) Night Stealth + `3.5`-tile close reveal on Swift Leather Owl, (c) continuous Napalm DoT ticking on Trained Oily Fiery Eagle, (d) Air units flying cleanly over walls while Anti-Air/Fighter Jets counter them, and (e) zero regression on ground wall-blocking and sea navigation. Commit cleanly and push directly to **`https://github.com/FahmiGF/The-Kingdoms`**.