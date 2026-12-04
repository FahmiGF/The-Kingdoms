import {crownActs, crownEndings, type CrownEnding} from '../../data/aethelgard.ts';
import {catalog} from '../../data/buildings.ts';
import {court, grievance, grievances, ruler, spy, treatyChange} from '../../sim/DiplomacyEngine.ts';
import {appoint, heir, house, marry} from '../../sim/DynastySystem.ts';
import {awardGear} from '../../sim/EquipmentSystem.ts';
import {commissionAircraft} from '../../sim/AirNavLayer.ts';
import {newHeroProgress} from '../../kingdoms/heroes.js';
import {commission} from '../../sim/NavalSystem.ts';
import {clearSegment, distance, routeOrder} from '../../sim/Pathfinding.ts';
import {neighbors, navigable, seaCell, seaPath} from '../../sim/SeaNavGrid.ts';

const COMPLETE = 'Complete';
const near = (s, place, radius) => s.units.some(u => u.owner === s.faction && !u.young && distance(u, place) <= radius);
const allies = s => Object.values(s.treaties).filter(treaty => treaty === 'Alliance').length
  + Object.values<{joined?:boolean}>(court(s).minor).filter(faction => faction.joined).length;

export function startCrownCampaign(s, spawn, structure) {
  const hall = s.buildings.find(b => b.id === s.primaryHall);
  for (const dx of [-2, -1, 0, 1]) spawn(s, 'Gatherer', hall.x + dx, hall.z - 2, s.faction);
  for (const dx of [-1, 0, 1]) spawn(s, 'Militia', hall.x + dx, hall.z + 2, s.faction);
  structure(s, 'Market', 22, 6, 'Elves');
  structure(s, 'Market', 9, 15, 'Dwarves');
  s.relations.Dwarves = 18;
  s.stock.T += 45;
  s.stock.F += 45;
  s.saga = {phase: 'Prepare', shards: [], raiders: [], next: 0, waves: 0};
  s.landmarks = crownActs.map(act => ({name: act.site, x: act.x, z: act.z}));
  s.news = crownActs[0].objective;
}

function setTreaty(s, faction, treaty) {
  if (s.treaties[faction] === treaty) return;
  treatyChange(s, faction, treaty);
  s.treaties[faction] = treaty;
  s.navVersion++;
}

function openContact(s, faction) {
  s.contacts ??= [];
  if (!s.contacts.includes(faction)) s.contacts.push(faction);
  ruler(s, faction);
}

function spawnNear(s, spawn, name, owner, center) {
  for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1], [2, 1], [-2, 1], [1, 2], [1, -2]]) {
    const p = {x: center.x + dx, z: center.z + dz};
    if (!clearSegment(s, owner, p, p) || s.units.some(unit => distance(unit, p) < .65)) continue;
    return spawn(s, name, p.x, p.z, owner);
  }
}

function moveAttackers(s, units, hostile) {
  const hall = s.buildings.find(b => b.id === s.primaryHall);
  if (!hall) return;
  for (const unit of units) {
    if (s.time < (unit.sagaOrderAt ?? 0) || unit.route.length) continue;
    unit.sagaOrderAt = s.time + 4;
    routeOrder(s, unit, {x: hall.x, z: hall.z + 1}, faction => hostile(s, unit.owner, faction));
  }
}

function launchBlockade(s) {
  const saga = s.saga;
  const coast = s.terrain.flatMap((_, i) => {
    const p = {x: i % s.size, z: Math.floor(i / s.size)};
    return navigable(s, {name: 'Galleon Ship'}, p.x, p.z) ? [p] : [];
  });
  const target = coast.slice().sort((a, b) => distance(a, crownActs[2]) - distance(b, crownActs[2]))[0];
  const west = coast.filter(p => p.x <= 20 && distance(p, target) >= 4);
  for (const point of [west[3], west[8]].filter(Boolean)) {
    const ship = commission(s, 'Galleon Ship', 'Undead Legion', point);
    if (ship) {
      saga.blockade.push(ship.id);
      ship.route = seaPath(s, ship, target) || [];
    }
  }
}

function openIronwater(s, structure) {
  const act = crownActs[2];
  const ports = s.terrain.flatMap((_, i) => {
    const p = {x: i % s.size, z: Math.floor(i / s.size)};
    return seaCell(s,p.x,p.z) === 's' && distance(act,p) < 5
      && !s.navgrid[p.x+','+p.z] && neighbors(p).some(tile => seaCell(s,tile.x,tile.z) === 'l') ? [p] : [];
  }).sort((a,b) => distance(a,act)-distance(b,act));
  const dock = ports[0];
  if (!dock) return;
  structure(s, 'Maritime Port', dock.x, dock.z, s.faction);
  const berths = neighbors(dock).filter(p => navigable(s, {name:'Galleon Ship'}, p.x, p.z));
  for (const [index, point] of berths.entries()) commission(s, index === 0 ? 'Galleon Ship' : 'Wooden Plated Copper Boat', s.faction, point);
}

function mobilizeFinalSiege(s, spawn) {
  const harbor = s.buildings.find(b => b.owner === s.faction && b.name === 'Maritime Port' && b.hp > 0) ?? crownActs[2];
  const sea = s.terrain.flatMap((tile, i) => {
    const p = {x:i%s.size,z:Math.floor(i/s.size)};
    return tile === 'water' && distance(p,{x:20,z:23}) < 8 && navigable(s,{name:'Battleship'},p.x,p.z)
      && s.fleet.every(ship => distance(ship,p) > 1) ? [p] : [];
  }).sort((a,b) => distance(a,harbor)-distance(b,harbor));
  if (sea.length > 2) {
    commission(s,'Battleship',s.faction,sea[0]);
    commission(s,'Submarine','Demons',sea.at(-1));
  }
  commissionAircraft(s,'Fighter Jet',s.faction,{x:harbor.x,z:harbor.z});
  commissionAircraft(s,'Fighter Jet','Demons',{x:31,z:27});
  if (!s.units.some(u => u.name === 'Thor' && u.owner === s.faction)) {
    const hero = spawnNear(s,spawn,'Thor',s.faction,crownActs[3]);
    if (hero) hero.hero = newHeroProgress();
  }
}

function inheritCommand(s) {
  const family = house(s);
  let successor = family.nobles.find(noble => noble.parents.length && noble.profession === 'General')
    ?? family.nobles.find(noble => noble.parents.length);
  if (!successor) {
    const [founder, partner] = family.nobles;
    if (!founder.spouse) marry(s, founder.id, partner.id);
    successor = heir(s, founder.id);
  }
  if (successor) {
    appoint(s, successor.id, 'General');
    s.saga.successor = successor.id;
  }
}

function ready(s, spawn) {
  const saga = s.saga;
  const act = crownActs[s.era - 1];
  switch (s.era) {
    case 1: {
      if (!s.buildings.some(b => b.owner === s.faction && !b.ready && b.name === 'Wooden Wall')) return false;
      saga.raiders = saga.raiders.filter(id => s.units.some(u => u.id === id && u.hp > 0));
      if (saga.raiders.length || s.time < saga.next) return false;
      if (saga.waves === 2) return true;
      setTreaty(s, act.faction, 'War');
      for (let i = 0; i < 2 + saga.waves; i++) {
        const unit = spawnNear(s, spawn, 'Militia', act.faction, act);
        if (unit) saga.raiders.push(unit.id);
      }
      if (saga.raiders.length) saga.waves++;
      saga.next = s.time + 9;
      return false;
    }
    case 2:
      return near(s, act, 5);
    case 3:
      if (!saga.betrayed && s.time >= saga.next) {
        saga.betrayed = true;
        s.treaties[act.faction] = 'War';
        ruler(s, act.faction).alliances = {};
        court(s).pacts[act.faction] = s.time;
        s.navVersion++;
        grievance(s, s.faction, act.faction, 48, 'Vaelen broke the Ironwater alliance');
        inheritCommand(s);
        launchBlockade(s);
        s.news = 'Vaelen broke the alliance. The ruling house passes command to its heir.';
      }
      return saga.betrayed && near(s, act, 6);
    case 4:
      return near(s, act, 6) && allies(s) >= 1 && s.buildings.some(b => b.owner === s.faction
        && !b.ready && (b.name === 'Spell Factory' || /Factorium/.test(b.name)));
    case 5:
      return near(s, act, 6);
  }
}

function defeatAct(s, resolution) {
  s.saga.resolution = resolution;
  s.saga.phase = 'Shard';
  s.bossUntil = 0;
}

export function tickCrownCampaign(s, spawn, hostile) {
  const saga = s.saga;
  const act = crownActs[s.era - 1];
  if (saga.phase === 'Prepare') {
    if (!ready(s, spawn)) {
      if (s.era === 1) moveAttackers(s, s.units.filter(u => saga.raiders.includes(u.id)), hostile);
      return;
    }
    const boss = spawnNear(s, spawn, act.boss, act.faction, act);
    if (!boss) return;
    openContact(s, act.faction);
    if (s.era === 2) ruler(s, act.faction).agenda = ['Guard the Sylvan Crossing', 'Bind the Second Shard to the shadow cult'];
    setTreaty(s, act.faction, 'War');
    Object.assign(boss, {boss: true, crownAct: s.era, bossPhase: 1, maxHP: act.hp, title: act.boss});
    if (s.era === 3) saga.blockade = saga.blockade.filter(id => s.fleet.some(ship => ship.id === id));
    saga.boss = boss.id;
    saga.phase = 'Battle';
    s.bossUntil = s.time + 180;
    s.news = act.field;
    return;
  }
  if (saga.phase === 'Battle') {
    const boss = s.units.find(u => u.id === saga.boss && u.hp > 0);
    if (boss) {
      if (s.era === 1) moveAttackers(s, [boss], hostile);
      return;
    }
    if (s.era === 3 && saga.blockade.some(id => s.fleet.some(ship => ship.id === id && ship.hp > 0))) return;
    defeatAct(s, 'defeated');
  }
  if (saga.phase === 'Shard' && near(s, act, 3.2)) {
    saga.shards.push(s.era);
    saga.phase = s.era === 5 ? 'Choice' : COMPLETE;
    s.news = s.era === 5 ? 'All five Aether Shards recovered. Decide the fate of the Crown.' : act.site + ' secured. Aether Shard recovered.';
    awardGear(s, s.era === 5 ? 4 : 2);
  }
}

export function gateBossDamage(s, boss, damage) {
  if (boss.crownAct !== 5 || boss.bossPhase >= 3) return damage;
  const floor = boss.maxHP * (boss.bossPhase === 1 ? 2 / 3 : 1 / 3);
  if (boss.hp - damage > floor) return damage;
  const available = Math.max(0, boss.hp - floor);
  boss.bossPhase++;
  boss.cool = 0;
  boss.rageUntil = s.time + 8;
  s.bossUntil = s.time + 120;
  s.news = boss.bossPhase === 2 ? 'Malakor draws the Rift into his armor.' : 'Malakor’s last shield breaks. Finish the siege.';
  return available;
}

export function redeemSylvanis(s) {
  if (s.era !== 2 || s.saga?.phase !== 'Battle') return 'Sylvanis can only be redeemed at the crossing.';
  const boss = s.units.find(u => u.id === s.saga.boss && u.hp > 0);
  if (!boss || !near(s, crownActs[1], 6)) return 'Bring a delegation to the Sylvan Crossing.';
  if (ruler(s, 'Elves').intel < 2) return 'Reveal the Hidden Agenda in Diplomacy first.';
  if (court(s).trust < 65) return 'Redeeming Sylvanis requires Reliability of at least 65.';
  setTreaty(s, 'Elves', 'Alliance');
  ruler(s, 'Elves').alliances['Military Alliance'] = 1;
  s.relations.Elves = Math.max(26, s.relations.Elves);
  s.units = s.units.filter(u => u !== boss);
  defeatAct(s, 'redeemed');
  return 'The cult’s hold is broken. Sylvanis leaves the Second Shard in your care.';
}

export function investigateSylvanis(s) {
  return s.era === 2 && s.saga?.phase === 'Battle' ? spy(s, 'Elves') : 'There is no active cult investigation.';
}

export function advanceCrownAct(s, spawn, structure) {
  if (s.saga.phase !== COMPLETE) return crownObjective(s);
  const next = s.era + 1;
  Object.assign(s.saga, {phase: 'Prepare', boss: null, next: s.time + 14, resolution: null});
  s.era = next;
  s.rp += 60 + 30 * next;
  s.stock.F += 50 * next;
  s.stock.G += 25 * next;
  s.score = 5;
  if(next===2){openContact(s,'Dwarves');ruler(s,'Elves').intel=0;}
  if (next === 3) {
    s.saga.blockade = [];
    openContact(s, 'Undead Legion');
    setTreaty(s, 'Undead Legion', 'Alliance');
    openIronwater(s, structure);
  }
  if(next===5)mobilizeFinalSiege(s,spawn);
  s.news = crownActs[next - 1].objective;
  return s.news;
}

export function crownEndingAvailable(s, ending: CrownEnding) {
  if (s.saga?.phase !== 'Choice' || s.saga.shards.length !== 5) return false;
  if (ending === 'order') return court(s).trust >= 80 && allies(s) >= 2;
  if (ending === 'dominion') return !!s.saga.successor
    && (grievances(s, s.faction, 'Undead Legion') >= 20 || (s.enemiesDefeated ?? 0) >= 12);
  return ending === 'freedom';
}

export function chooseCrownEnding(s, ending: CrownEnding) {
  if (!Object.hasOwn(crownEndings, ending) || !crownEndingAvailable(s, ending)) return false;
  s.saga.ending = ending;
  if (ending === 'freedom') s.saga.shards = [];
  s.saga.phase = 'Ended';
  s.victory = true;
  s.news = crownEndings[ending].title;
  return true;
}

export function crownObjective(s) {
  const act = crownActs[s.era - 1];
  const saga = s.saga;
  if (saga.phase === COMPLETE) return 'Shard recovered · Continue to ' + crownActs[s.era].title;
  if (saga.phase === 'Choice' || saga.phase === 'Ended') return 'Decide the Crown’s fate';
  if (saga.phase === 'Shard') return 'Recover the Aether Shard from the ' + act.site;
  if (saga.phase === 'Battle') {
    const boss = s.units.find(unit => unit.id === saga.boss);
    return boss ? act.boss + ' · ' + Math.ceil(boss.hp) + ' HP' + (s.era === 5 ? ' · Phase ' + boss.bossPhase + '/3' : '') : act.field;
  }
  return s.era === 1 && saga.waves > 0 ? 'Frontier raids · ' + saga.waves + ' / 2' : act.objective;
}
