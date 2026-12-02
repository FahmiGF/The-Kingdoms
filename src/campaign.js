import { STRUCTURE, structureConfig, structureDef } from './structures.js';
import { ROLE } from './roles.js';

export const buildingCosts = Object.freeze({
  [STRUCTURE.TOWN_HALL]: { timber: 60, food: 20, seconds: 25 },
  [STRUCTURE.DEN]: { timber: 45, food: 15, seconds: 20 },
  [STRUCTURE.HUT]: { timber: 25, food: 0, seconds: 12 },
  [STRUCTURE.FARM]: { timber: 20, food: 0, seconds: 10 },
  [STRUCTURE.GATE]: { timber: 15, food: 0, seconds: 6 },
  [STRUCTURE.WALL]: { timber: 5, food: 0, seconds: 3 }
});

export function startFoothills(world) {
  world.clearMap();
  world.campaign = { timber: 40, florins: 0 };
  world.settlementFood = 10;
  world.addSmartObject(structureConfig(STRUCTURE.TOWN_HALL, -4, 0));
  world.addSmartObject(structureConfig(STRUCTURE.DEN, 4, 0));
  world.spawnEntity('goblin', 'raider', 0, 2);
  for (const [x, z] of [[-30, 22], [28, -24]]) {
    world.spawnEntity('sheep', 'boar', x, z).name = 'Carpathian Boar';
  }
}

export function placeCampaignBuilding(world, type, pos) {
  const cost = buildingCosts[type];
  if (!world.campaign || !cost) return 'Building unavailable';
  if (world.campaign.timber < cost.timber || world.settlementFood < cost.food)
    return 'Insufficient Food or Timber';
  const radius = structureDef(type).radius;
  if (!Number.isFinite(pos.x) || !Number.isFinite(pos.z) ||
      Math.max(Math.abs(pos.x), Math.abs(pos.z)) + radius > world.bounds ||
      world.terrain.typeAt(pos.x, pos.z) === 'water') return 'Choose dry ground inside the map';
  if (world.smartObjects.some(o => Math.hypot(pos.x - o.pos.x, pos.z - o.pos.z) < radius + o.radius))
    return 'Choose open ground';
  const worker = world.entities.find(e => e.alive && e.faction === 'goblin' &&
    e.role !== ROLE.SPAWN && e.buildOrderSiteId == null && world.computePath(e.pos, pos, true));
  if (!worker) return 'Waiting for a free adult goblin with a route to the site';
  const site = world.createBuildSite(worker, type, pos);
  site.materialsRequired = {};
  site.workRequired = cost.seconds;
  world.orderLabor(worker, worker, site);
  world.campaign.timber -= cost.timber;
  world.settlementFood -= cost.food;
  return 'Construction started';
}

export function fellTree(world, tree) {
  if (!world.campaign || tree?.type !== 'tree' || !world.smartObjects.includes(tree)) return 'Select a forest tree';
  const timber = tree.charges;
  world.removeSmartObject(tree);
  world.campaign.timber += timber;
  return '+' + timber + ' Timber';
}
