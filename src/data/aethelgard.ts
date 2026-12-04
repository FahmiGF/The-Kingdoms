export const crownTitle = 'The Shattered Crown of Aethelgard';

export const crownPrelude = 'The First Sovereign bound Aethelgard’s ley-lines into the Aether Crown and sealed the Abyssal Rift beneath the volcanic sea. The Crown broke into five shards. Mortal realms turned to stone, trade and industry while the elven and astral domains reclaimed their old lands. Malakor now gathers the shards to open the Rift for good.';

export const crownActs = [
  {
    era: 'Tribal Age', title: 'Embers of the Frontier', boss: 'Grimjaw the Iron-Tusk',
    epithet: 'Goblin Raider Chieftain', faction: 'Goblins', hp: 285, armor: 5, attack: 22, speed: 3.1,
    color: 0xdba16d, fog: 0x7f6661, clip: 'Boss_Roar', seconds: 5.5,
    story: 'Your newly founded Noble House guards the frontier crossing. When miners uncover the first Aether Shard in a highland quarry, Grimjaw sends his raiders down the trade road.',
    objective: 'Fortify the crossing with a Wooden Wall and repel both raids.',
    field: 'Recover the First Shard from the Highland Quarry.',
    site: 'Highland Quarry', x: 12, z: 10,
    lines: ['That is Grimjaw. He came for the light in the quarry.', 'Hold the crossing. The First Shard stays with us.'],
  },
  {
    era: 'Classical Age', title: 'The Sylvan Accord', boss: 'Arch-Warden Sylvanis',
    epithet: 'Corrupted Elven General', faction: 'Elves', hp: 440, armor: 7, attack: 32, speed: 3.4,
    color: 0x86d6b4, fog: 0x527c79, clip: 'Boss_Roar', seconds: 5.7,
    story: 'The trade road reaches the river basin. Elven scouts blame the Dwarves for the border fires, but a shadow cult has been leaving false orders for both sides. The Second Shard is bound to Sylvanis.',
    objective: 'Reach the Sylvan Crossing to confront Sylvanis.',
    field: 'Defeat Sylvanis or reveal the cult’s agenda and redeem him through diplomacy.',
    site: 'Sylvan Crossing', x: 19, z: 8,
    lines: ['Sylvanis bears the shard. See the sigil.', 'Expose the cult and break its hold on him.'],
  },
  {
    era: 'Medieval Age', title: 'Iron, Sea & Betrayal', boss: 'Lord Vaelen the Oathbreaker',
    epithet: 'Admiral of the Blockade', faction: 'Undead Legion', hp: 640, armor: 11, attack: 45, speed: 3.05,
    color: 0x9bbadc, fog: 0x475977, clip: 'Fleet_Broadside_Salute', seconds: 6,
    story: 'Vaelen repudiates his sworn alliance and blockades the port with Galleons. Your successor takes command of the landing force as the Third Shard disappears into Vaelen’s fortress.',
    objective: 'Endure Vaelen’s betrayal and muster a landing force at Ironwater Port.',
    field: 'Break the blockade and defeat Vaelen.',
    site: 'Ironwater Port', x: 13, z: 19,
    lines: ['Vaelen broke his oath. Those were our allies.', 'The heir commands now. Break the blockade.'],
  },
  {
    era: 'Renaissance Era', title: 'Black Powder & High Arcana', boss: 'Ignis-Vex, Herald of the Rift',
    epithet: 'Abyssal Demon Warlord', faction: 'Demons', hp: 840, armor: 14, attack: 58, speed: 3.2,
    color: 0xff8353, fog: 0x8a4f56, clip: 'Boss_Roar', seconds: 6,
    story: 'Factoriums and Spell Factories shake the basin as the Abyssal Rift opens above the sea. The old rivalries give way to a confederation against Ignis-Vex and the Fourth Shard.',
    objective: 'Make an alliance or confederate a minor faction, build a Spell Factory or Factorium, and reach the Rift Watch.',
    field: 'Drive Ignis-Vex back through the Rift.',
    site: 'Rift Watch', x: 25, z: 12,
    lines: ['The Rift is open. Those sparks are falling upward.', 'Bring the engines and the wardens together at the breach.'],
  },
  {
    era: 'Modern Era', title: 'The Aether Singularity', boss: 'Malakor, the Ashen Overlord',
    epithet: 'Harbinger of the Abyssal Rift', faction: 'Demons', hp: 1440, armor: 17, attack: 72, speed: 3.25,
    color: 0xff775c, fog: 0x6b2842, clip: 'Boss_Roar', seconds: 6.6,
    story: 'The final shard draws every power to the Shattered Throne. Battleships and fighters contest the sea as the armies close on Malakor. The Crown will answer to whoever stands in its ruin.',
    objective: 'Rally your army at the Shattered Throne.',
    field: 'Defeat Malakor through all three phases, then decide the Crown’s fate.',
    site: 'Shattered Throne', x: 30, z: 25,
    lines: ['There is Malakor. The last shard is keeping him alive.', 'We choose what happens to the Crown when he falls.'],
  },
] as const;

export const crownEndings = {
  order: {
    title: 'The Order Ending', choice: 'Reforge the Crown',
    text: 'The allied council reforges the Crown. Together they bind the Rift and share stewardship of the ley-lines. Aethelgard enters a Golden Age under the accords signed at the throne.',
  },
  freedom: {
    title: 'The Freedom Ending', choice: 'Shatter the Crown',
    text: 'The five shards are broken at the mouth of the Rift. The noble houses surrender their hold on the ley-lines and charter a mortal Industrial Republic.',
  },
  dominion: {
    title: 'The Dominion Ending', choice: 'Claim the Throne',
    text: 'Your dynasty takes the power of the Crown into its blood. The Rift closes beneath the Shattered Throne, the seat of the immortal Aether-Empire.',
  },
} as const;

export const cinematicCallouts = {
  'boss-entry': ['The enemy champion has reached our lines.', 'Stand together. Keep the way to the town clear.'],
  'hero-entry': ['A champion has answered the call.', 'Make a path. Our lines are about to move.'],
} as const;

export type CrownEnding = keyof typeof crownEndings;
