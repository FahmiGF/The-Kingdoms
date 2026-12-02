export const PALETTE_CATEGORIES = Object.freeze([
  { id: 'all', label: 'All', icon: '✨' },
  { id: 'human', label: 'Human', icon: '🛡️' },
  { id: 'goblin', label: 'Goblin', icon: '🗡️' },
  { id: 'nature', label: 'Nature', icon: '🐑' },
  { id: 'structure', label: 'Structures', icon: '🏚️' },
  { id: 'terrain', label: 'Terrain', icon: '🗺️' },
  { id: 'item', label: 'Items', icon: '🥩' },
  { id: 'effect', label: 'Effects', icon: '☄️' }
]);

export const PALETTE_ITEMS = Object.freeze([
  { tool: 'human_soldier', label: 'Soldier ♂', icon: '🛡️', category: 'human', color: 'text-sky-200', keywords: 'man male guard' },
  { tool: 'soldier_f', label: 'Soldier ♀', icon: '🛡️', category: 'human', color: 'text-pink-300', keywords: 'woman female guard' },
  { tool: 'human_leader', label: 'Captain', icon: '👑', category: 'human', color: 'text-sky-100', keywords: 'leader commander' },
  { tool: 'human_medic', label: 'Medic', icon: '🩹', category: 'human', color: 'text-cyan-200', keywords: 'healer heal' },
  { tool: 'villager_m', label: 'Villager ♂', icon: '🧑', category: 'human', color: 'text-amber-100', keywords: 'man male civilian' },
  { tool: 'villager_f', label: 'Villager ♀', icon: '👩', category: 'human', color: 'text-pink-200', keywords: 'woman female civilian' },
  { tool: 'elf_mage_f', label: 'Elf Mage ♀', icon: '✦', category: 'human', color: 'text-violet-200', keywords: 'elf female mage spell arcane ranged' },
  { tool: 'devotee_m', label: 'Laborer ♂', icon: '⛓️', category: 'human', color: 'text-stone-200', keywords: 'male devotee captive labor builder' },

  { tool: 'goblin_raider', label: 'Goblin', icon: '🗡️', category: 'goblin', color: 'text-emerald-200', keywords: 'raider enemy' },
  { tool: 'goblin_chieftain', label: 'Chieftain', icon: '👹', category: 'goblin', color: 'text-emerald-100', keywords: 'boss leader goblin' },
  { tool: 'goblin_engineer', label: 'Engineer', icon: '🔨', category: 'goblin', color: 'text-amber-200', keywords: 'builder architect structure labor hammer' },
  { tool: 'goblin_den', label: 'Goblin Den', icon: '🏚️', category: 'structure', color: 'text-lime-200', keywords: 'lair home settlement growth food' },
  { tool: 'town_hall', label: 'Town Hall', icon: '🏛️', category: 'structure', color: 'text-amber-200', keywords: 'civic center settlement population cap' },
  { tool: 'farm', label: 'Farm', icon: '🌾', category: 'structure', color: 'text-lime-200', keywords: 'crops harvest food growth' },
  { tool: 'goblin_hut', label: 'Goblin Hut', icon: '🛖', category: 'structure', color: 'text-amber-200', keywords: 'housing home population capacity' },
  { tool: 'prison', label: 'Prison', icon: '⛓️', category: 'structure', color: 'text-zinc-300', keywords: 'cage captivity hostage settlement' },
  { tool: 'palisade_gate', label: 'Palisade Gate', icon: '🚪', category: 'structure', color: 'text-amber-200', keywords: 'barrier allied gate' },
  { tool: 'wall', label: 'Timber Wall', icon: '🧱', category: 'structure', color: 'text-amber-200', keywords: 'cover defense building constructed' },
  { tool: 'palisade', label: 'Palisade Ring', icon: '🏯', category: 'structure', color: 'text-orange-200', keywords: 'base wall gate barrier siege palisade ring' },
  { tool: 'archer_tower', label: 'Archer Tower', icon: '🏹', category: 'structure', color: 'text-orange-200', keywords: 'ranged guard cover building' },
  { tool: 'totem', label: 'Totem', icon: '🗿', category: 'structure', color: 'text-lime-200', keywords: 'goblin morale' },

  { tool: 'sheep', label: 'Sheep', icon: '🐑', category: 'nature', color: 'text-slate-100', keywords: 'prey food meat wool' },
  { tool: 'wolf', label: 'Wolf', icon: '🐺', category: 'nature', color: 'text-slate-300', keywords: 'predator hunter' },

  { tool: 'campfire', label: 'Campfire', icon: '🔥', category: 'structure', color: 'text-orange-200', keywords: 'warmth fire light' },
  { tool: 'tall_grass', label: 'Tall Grass', icon: '🌿', category: 'structure', color: 'text-green-300', keywords: 'stealth flammable wood material' },
  { tool: 'tree', label: 'Forest Tree', icon: '🌲', category: 'structure', color: 'text-emerald-300', keywords: 'wood material harvest forest' },
  { tool: 'wood', label: 'Wood Pile', icon: '🪵', category: 'item', color: 'text-amber-200', keywords: 'material construction lumber' },
  { tool: 'rocks', label: 'Rocks', icon: '🪨', category: 'structure', color: 'text-stone-300', keywords: 'throwable rock projectile' },

  { tool: 'terrain_grass', label: 'Paint Grass', icon: '🌱', category: 'terrain', color: 'text-green-200', keywords: 'terrain paint flat grass' },
  { tool: 'terrain_forest', label: 'Paint Forest', icon: '🌲', category: 'terrain', color: 'text-emerald-300', keywords: 'terrain paint forest wood' },
  { tool: 'terrain_water', label: 'Paint Water', icon: '💧', category: 'terrain', color: 'text-blue-200', keywords: 'terrain paint water impassable' },
  { tool: 'terrain_stone', label: 'Paint Stone', icon: '🪨', category: 'terrain', color: 'text-zinc-200', keywords: 'terrain paint stone high ground' },

  { tool: 'loot', label: 'Loot', icon: '💰', category: 'item', color: 'text-amber-300', keywords: 'treasure gold scavenge' },
  { tool: 'raw_meat', label: 'Raw Meat', icon: '🥩', category: 'item', color: 'text-rose-300', keywords: 'food eat heal health sheep' },
  { tool: 'sword', label: 'Sword', icon: '🗡️', category: 'item', color: 'text-slate-200', keywords: 'gear weapon melee soldier' },
  { tool: 'spear', label: 'Spear', icon: '🔱', category: 'item', color: 'text-stone-200', keywords: 'gear weapon reach melee soldier' },
  { tool: 'bow', label: 'Bow', icon: '🏹', category: 'item', color: 'text-amber-200', keywords: 'gear weapon ranged arrows soldier' },
  { tool: 'arrow', label: 'Arrows', icon: '➶', category: 'item', color: 'text-yellow-200', keywords: 'ammo quiver bow finite' },
  { tool: 'shield', label: 'Shield', icon: '🛡️', category: 'item', color: 'text-sky-200', keywords: 'gear armor defense soldier' },
  { tool: 'armor', label: 'Armor', icon: '🥋', category: 'item', color: 'text-zinc-300', keywords: 'gear defense soldier' },
  { tool: 'staff', label: 'Staff', icon: '✦', category: 'item', color: 'text-violet-200', keywords: 'mage caster gear melee goblin' },
  { tool: 'fireball', label: 'Fireball', icon: '☄️', category: 'effect', color: 'text-orange-200', keywords: 'fire bomb explosion' }
]);
