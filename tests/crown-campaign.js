import assert from 'node:assert/strict';
import {crownActs} from '../src/data/aethelgard.ts';
import {court, grievances, negotiate} from '../src/sim/DiplomacyEngine.ts';
import {chooseCrownEnding, crownEndingAvailable, gateBossDamage, investigateSylvanis, redeemSylvanis} from '../src/modes/campaign/CrownCampaign.ts';
import {newGame, nextEra, place, tick} from '../src/kingdoms/sim.js';
import {decode} from '../src/kingdoms/saves.js';

let game = newGame({campaign: 'aethelgard', neutralDensity: 'Off'});
const save = () => JSON.stringify(game);
const roundtrip = () => { game = decode(save()); };
const step = () => tick(game, .08);
const moveArmy = (x, z) => {
  for (const [i, unit] of game.units.filter(u => u.owner === game.faction).entries()) {
    Object.assign(unit, {x: x + i * .17, z, route: [], goal: null});
  }
};
const boss = () => game.units.find(unit => unit.id === game.saga.boss);
const remove = ids => { game.units = game.units.filter(unit => !ids.includes(unit.id)); };

assert.equal(game.seaMap, 'Aethelgard Basin');
assert.equal(game.landmarks.length, 5);
assert.equal(game.saga.phase, 'Prepare');
assert.match(nextEra(game), /Fortify/);
game.free = true;
assert.match(place(game, 'Wooden Wall', 8, 8), /placed/);
for (let wave = 1; wave <= 2; wave++) {
  game.time = game.saga.next;
  step();
  assert.equal(game.saga.waves, wave);
  assert.equal(game.saga.raiders.length, wave + 1);
  remove(game.saga.raiders);
}
game.time = game.saga.next;
step();
assert.equal(boss().name, crownActs[0].boss);
roundtrip();
remove([game.saga.boss]);
step();
moveArmy(crownActs[0].x, crownActs[0].z);
step();
assert.deepEqual(game.saga.shards, [1]);
nextEra(game);
assert.equal(game.era, 2);

moveArmy(crownActs[1].x, crownActs[1].z);
step();
assert.equal(boss().name, crownActs[1].boss);
assert.match(redeemSylvanis(game), /Hidden Agenda/);
assert.match(investigateSylvanis(game), /shadow cult/);
assert.match(redeemSylvanis(game), /hold is broken/);
step();
assert.equal(game.treaties.Elves, 'Alliance');
assert.deepEqual(game.saga.shards, [1, 2]);
nextEra(game);
assert.equal(game.era, 3);
assert(game.fleet.some(ship => ship.owner === game.faction && ship.name === 'Galleon Ship'));
assert.equal(game.treaties['Undead Legion'], 'Alliance');

const reliability = court(game).trust;
game.time = game.saga.next;
moveArmy(crownActs[2].x, crownActs[2].z);
step();
assert.equal(game.treaties['Undead Legion'], 'War');
assert.equal(court(game).trust, reliability);
assert(grievances(game, game.faction, 'Undead Legion') >= 40);
assert.equal(game.house.nobles.find(noble => noble.id === game.saga.successor).parents.length, 2);
assert.equal(boss().name, crownActs[2].boss);
assert.equal(game.saga.blockade.length, 2);
roundtrip();
remove([game.saga.boss]);
step();
assert.equal(game.saga.phase, 'Battle');
game.fleet = game.fleet.filter(ship => !game.saga.blockade.includes(ship.id));
step();
assert.deepEqual(game.saga.shards, [1, 2, 3]);
nextEra(game);

moveArmy(crownActs[3].x, crownActs[3].z);
step();
assert.equal(game.saga.phase, 'Prepare');
assert.match(place(game, 'Spell Factory', 27, 9), /placed/);
step();
assert.equal(boss().name, crownActs[3].boss);
remove([game.saga.boss]);
step();
assert.deepEqual(game.saga.shards, [1, 2, 3, 4]);
nextEra(game);
assert(game.fleet.some(ship => ship.name === 'Battleship'));
assert(game.fleet.some(ship => ship.name === 'Submarine'));
assert(game.air.some(air => air.name === 'Fighter Jet'));

moveArmy(crownActs[4].x, crownActs[4].z);
step();
assert.equal(boss().name, crownActs[4].boss);
for (let phase = 2; phase <= 3; phase++) {
  const target = boss();
  target.hp -= gateBossDamage(game, target, 2000);
  assert.equal(target.bossPhase, phase);
  assert(target.hp > 0);
  roundtrip();
}
remove([game.saga.boss]);
step();
assert.equal(game.saga.phase, 'Choice');
assert(!crownEndingAvailable(game, 'order'));
assert.equal(negotiate(game, 'Dwarves', 'Marriage'), 'Marriage accepted');
assert.equal(negotiate(game, 'Dwarves', 'Military Alliance'), 'Military Alliance accepted');
const endingSave = save();
for (const ending of ['order', 'freedom', 'dominion']) {
  const match = decode(endingSave);
  assert(crownEndingAvailable(match, ending), ending);
  assert(chooseCrownEnding(match, ending), ending);
  assert.equal(decode(JSON.stringify(match)).saga.ending, ending);
}
assert.deepEqual(decode(JSON.stringify(newGame())).mission.phase, 'Prepare');
assert.throws(() => decode(JSON.stringify({...game, saga:{...game.saga, shards:[1, 2, 2, 4, 5]}})), /Invalid/);
console.log('All five encounters, Sylvanis redemption, the Ironwater blockade and succession, Malakor’s phases, match saves, and all three endings passed.');
