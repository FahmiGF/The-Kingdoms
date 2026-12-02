import { buildingCosts, placeCampaignBuilding, fellTree } from './campaign.js';
import { Vec, FACTION_LABEL } from './core.js';
import { ITEM, FOOD, gearForItem } from './items.js';
import { TERRAIN } from './terrain.js';
import { SIM_CONFIG, SETTLEMENT_GROWTH } from './config.js';
import { ageStage } from './lifespan.js';
import { STRUCTURE, structureConfig, structureDef, materialsMet } from './structures.js';
import { PALETTE_CATEGORIES, PALETTE_ITEMS } from './palette.js';
import { scatterNature } from './nature.js';

const SMART_LABELS = Object.freeze({
  tree: 'Forest Tree',
  tall_grass: 'Tall Grass',
  campfire: 'Campfire',
  totem: 'Totem',
  rocks: 'Rocks',
  loot: 'Loot',
  raw_meat: 'Raw Meat',
  [ITEM.WOOD]: 'Wood Pile'
});
const ITEM_LABELS = Object.freeze({
  [ITEM.WOOD]: 'Wood',
  [ITEM.RAW_MEAT]: 'Raw Meat',
  [ITEM.ARROW]: 'Arrows'
});
const BADGE_STYLES = Object.freeze({
  build: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
  structure: 'bg-lime-500/20 text-lime-200 border-lime-400/30',
  tag: 'bg-slate-500/20 text-slate-200 border-slate-400/30',
  danger: 'bg-red-500/25 text-red-200 border-red-400/40'
});

export function describeSmartObject(obj, world) {
  const def = structureDef(obj.buildSite ? obj.structureType : obj.type);
  const label = def?.label || SMART_LABELS[obj.type] || obj.type;
  const title = obj.buildSite ? `${label} (Under Construction)` : label;
  const tags = [...obj.tags];
  const subtitle = `#${obj.id} • ${obj.pos.x.toFixed(1)}, ${obj.pos.z.toFixed(1)} • ${tags.join(', ') || 'object'}`;
  const hpMax = obj.maxHp || 100;
  const hp = `${Math.ceil(obj.hp)}/${hpMax}`;
  const required = obj.materialsRequired || def?.materials || {};
  const delivered = obj.materialsDelivered || {};
  const supply = [];
  for (const [item, need] of Object.entries(required)) {
    supply.push(`${ITEM_LABELS[item] || item} ${delivered[item] || 0}/${need}`);
  }
  if (Object.keys(required).length === 0 && obj.item) {
    supply.push(`${ITEM_LABELS[obj.item] || obj.item}${obj.count ? ` x${obj.count}` : ''}`);
  }
  if (!def && obj.charges > 0) supply.push(`Charges ${obj.charges}`);
  if (def?.populationCapacity) supply.push(`+${def.populationCapacity} population capacity`);
  if (def?.foodInterval) supply.push(`1 Food every ${def.foodInterval}s`);
  let growth = null;
  if (obj.type === STRUCTURE.DEN && !obj.buildSite && !obj.destroyed) {
    const { population, adults, capacity, hasTownHall } = world.settlementPopulation();
    const { interval, foodCost } = SETTLEMENT_GROWTH;
    if (obj.isOnFire) growth = 'On fire';
    else if (!hasTownHall) growth = 'Build a Town Hall to enable growth';
    else if (!adults) growth = 'Waiting for an adult goblin';
    else if (population >= capacity) growth = 'Population cap reached';
    else if (world.settlementFood < foodCost) growth = `Waiting for ${foodCost} Food`;
    else growth = `New goblin in ${Math.max(0, Math.ceil(interval - (obj.growthProgress || 0)))}s · ${foodCost} Food`;
  }
  const reserved = obj.reservedBy || [];
  const used = reserved.filter(id => id !== null).length;
  const workers = reserved.filter(id => id !== null).map(id => world.getEntityById(id)?.name || `#${id}`).join(', ') || 'None';
  const badges = [];
  if (obj.buildSite) badges.push(['🔨 Under Construction', BADGE_STYLES.build]);
  if (def) badges.push([`🏗️ ${def.label}`, BADGE_STYLES.structure]);
  for (const tag of ['Den', 'TownHall', 'Housing', 'Farm', 'Prison', 'Tower', 'Palisade', 'Gate', 'Cover', 'Material', 'Flammable', 'Stealth', 'Warmth', 'Totem', 'Loot', 'Food']) {
    if (obj.hasTag(tag)) badges.push([tag, BADGE_STYLES.tag]);
  }
  if (obj.isOnFire) badges.push(['🔥 On Fire', BADGE_STYLES.danger]);
  const ratio = value => Math.min(1, Math.max(0, value || 0));
  const damaged = obj.hp < hpMax;
  const integrity = damaged ? [{ label: 'Integrity', value: ratio(obj.hp / hpMax) }] : [];
  const bars = obj.buildSite
    ? [
      { label: 'Work', value: ratio(obj.workRequired ? obj.workDone / obj.workRequired : 0) },
      { label: 'Materials', value: ratio(Object.keys(required).length
        ? Object.entries(required).reduce((sum, [item, need]) => sum + Math.min(1, (delivered[item] || 0) / need), 0) / Object.keys(required).length
        : 1) },
      { label: 'Labor', value: ratio(obj.maxSlots ? used / obj.maxSlots : 0) }
    ]
    : def
      ? [...integrity, ...(obj.maxSlots ? [{ label: 'Slots Used', value: ratio(used / obj.maxSlots) }] : [])]
      : integrity;
  return {
    title,
    subtitle,
    hp,
    damaged,
    hpRatio: ratio(obj.hp / hpMax),
    phase: obj.buildSite ? (materialsMet(obj) ? 'BUILD' : 'GATHER') : 'COMPLETE',
    growth,
    materials: supply.join(' • ') || '—',
    slots: `${used}/${obj.maxSlots || 0}`,
    workers,
    badges,
    bars
  };
}

// 7. WEB AUDIO & SIMPLE SANDBOX UI
  // ==========================================================================
  class SoundFX {
    constructor() { this.ctx = null; this.muted = false; }
    unlock() {
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }
    playClick() {
      if (this.muted || !this.ctx) return;
      const n = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(520, n); o.frequency.exponentialRampToValueAtTime(300, n + 0.06);
      g.gain.setValueAtTime(0.06, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.07);
      o.connect(g); g.connect(this.ctx.destination); o.start(n); o.stop(n + 0.08);
    }
    playExplosion() {
      if (this.muted || !this.ctx) return;
      const n = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(110, n); o.frequency.exponentialRampToValueAtTime(24, n + 0.45);
      g.gain.setValueAtTime(0.2, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.48);
      o.connect(g); g.connect(this.ctx.destination); o.start(n); o.stop(n + 0.5);
    }
  }

  class SandboxUI {
    constructor(world, renderer, sfx) {
      this.world = world;
      this.renderer = renderer;
      this.sfx = sfx;
      this.activeTool = 'inspect';
      this.paletteCategory = 'all';
      this.paletteQuery = '';
      this.keys = new Set();
      this.isDragging = false;
      this.dragMoved = false;
      this.lastMouse = { x: 0, y: 0 };
      this.uiTimer = 0;

      if (world.campaign) {
        document.querySelector('h1').textContent = 'Carpathian Foothills';
        document.querySelector('h1 + p').textContent = 'Build two Farms to feed the Den';
        const link = document.getElementById('mode-link');
        link.textContent = 'Open sandbox';
        link.href = '?';
        for (const selector of ['#btn-clear', '#world-panel', '#settings-panel', '[data-tool="delete"]', '#palette-tabs'])
          document.querySelector(selector).hidden = true;
        document.getElementById('campaign-ledger').hidden = false;
        const prey = document.getElementById('count-sheep').parentElement;
        prey.title = 'Carpathian boars';
        prey.firstChild.textContent = '🐗 ';
        document.getElementById('toast').textContent = 'Choose a Farm and click open ground. Fell trees for more Timber.';
      }
      this.bindDOM();
      this.bindInput();
      setTimeout(() => { document.getElementById('toast').style.opacity = '0'; }, 3500);
    }

    showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg; el.style.opacity = '1';
      clearTimeout(this._t);
      this._t = setTimeout(() => { el.style.opacity = '0'; }, 1600);
    }

    selectTool(tool, btn) {
      this.sfx.unlock(); this.sfx.playClick();
      this.activeTool = tool;
      document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b === btn));
      document.getElementById('canvas-container').classList.toggle('placing', tool !== 'inspect');
    }

    renderPalette() {
      const tabs = document.getElementById('palette-tabs');
      tabs.innerHTML = PALETTE_CATEGORIES.map(c => `
        <button data-category="${c.id}" class="palette-tab px-2 py-1 rounded-lg border border-white/10 text-[11px] whitespace-nowrap ${c.id === this.paletteCategory ? 'active' : ''}">${c.icon} ${c.label}</button>
      `).join('');
      tabs.querySelectorAll('[data-category]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.sfx.unlock(); this.sfx.playClick();
          this.paletteCategory = btn.dataset.category;
          tabs.querySelectorAll('[data-category]').forEach(b => b.classList.toggle('active', b === btn));
          this.renderPaletteItems();
        });
      });
      const search = document.getElementById('palette-search');
      search.addEventListener('input', () => {
        this.paletteQuery = search.value.trim().toLowerCase();
        this.renderPaletteItems();
      });
      this.renderPaletteItems();
    }

    renderPaletteItems() {
      const list = document.getElementById('palette-items');
      const catalog = this.world.campaign ? [
        ...PALETTE_ITEMS.filter(item => buildingCosts[item.tool]).map(item => {
          const cost = buildingCosts[item.tool];
          return { ...item, label: item.label + ' · ' + cost.timber + 'T' +
            (cost.food ? ' ' + cost.food + 'F' : '') + ' · ' + cost.seconds + 's' };
        }),
        { tool: 'fell_tree', label: 'Fell tree', icon: '🪓', category: 'nature', color: 'text-lime-200', keywords: 'timber' }
      ] : PALETTE_ITEMS;
      const items = catalog.filter(item => {
        const categoryOk = this.paletteCategory === 'all' || item.category === this.paletteCategory;
        const haystack = `${item.label} ${item.icon} ${item.keywords} ${item.category}`.toLowerCase();
        return categoryOk && (!this.paletteQuery || haystack.includes(this.paletteQuery));
      });
      list.innerHTML = items.length
        ? items.map(item => `
          <button data-tool="${item.tool}" class="palette-item tool-btn px-2 py-1 rounded-lg border border-white/10 text-[11px] ${item.color}">${item.icon} ${item.label}</button>
        `).join('')
        : '<div class="col-span-full text-[11px] text-slate-500 px-1 py-2">No palette items match.</div>';
      list.querySelectorAll('[data-tool]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tool === this.activeTool);
      });
    }

    bindDOM() {
      document.querySelectorAll('.speed-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.sfx.unlock(); this.sfx.playClick();
          this.world.simSpeed = Number(btn.dataset.speed);
          document.querySelectorAll('.speed-btn').forEach(b => b.classList.toggle('active', b === btn));
        });
      });

      document.getElementById('btn-mute').addEventListener('click', (e) => {
        this.sfx.unlock(); this.sfx.muted = !this.sfx.muted;
        e.currentTarget.textContent = this.sfx.muted ? '🔇' : '🔊';
      });

      document.getElementById('btn-clear').addEventListener('click', () => {
        this.sfx.unlock(); this.sfx.playClick();
        this.world.clearMap();
        this.renderer.selectedEntityId = null;
        this.renderer.selectedSmartObjId = null;
        this.renderer.followEntityId = null;
        document.getElementById('inspector-panel').classList.add('hidden');
        this.showToast('Map cleared');
      });

      document.getElementById('btn-apply-settings').addEventListener('click', () => {
        this.sfx.unlock(); this.sfx.playClick();
        const val = (id, fallback, min, max) => {
          const n = Number(document.getElementById(id).value);
          return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
        };
        SIM_CONFIG.yearsPerMinute = val('set-years-per-minute', 4, 1, 240);
        SIM_CONFIG.lifespans.human = val('set-lifespan-human', 60, 10, 500);
        SIM_CONFIG.lifespans.goblin = val('set-lifespan-goblin', 13, 2, 200);
        SIM_CONFIG.lifespans.elf = val('set-lifespan-elf', 1000, 100, 5000);
        SIM_CONFIG.ageEffectsEnabled = document.getElementById('set-age-effects').checked;
        this.world.applyLifespanSettings();
        this.showToast('Lifespan settings applied');
        this.updateInspector();
      });

      const readWorldOptions = () => {
        const num = (id, fallback, min = -Infinity, max = Infinity) => {
          const n = Number(document.getElementById(id).value);
          return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
        };
        return {
          seed: Math.round(num('set-world-seed', 1337, 0, 999999)),
          scale: num('set-terrain-scale', 16, 8, 28),
          waterLevel: num('set-water-level', 34, 10, 55) / 100,
          forestPercent: num('set-forest-level', 55, 0, 100),
          density: num('set-nature-density', 1, 0, 2)
        };
      };
      const terrainOptions = (opts) => ({
        seed: opts.seed,
        scale: opts.scale,
        waterLevel: opts.waterLevel,
        forestLevel: 0.9 - 0.6 * (opts.forestPercent / 100)
      });
      const syncWorldLabels = () => {
        const opts = readWorldOptions();
        document.getElementById('lbl-terrain-scale').textContent = String(Math.round(opts.scale));
        document.getElementById('lbl-water-level').textContent = `${Math.round(opts.waterLevel * 100)}%`;
        document.getElementById('lbl-forest-level').textContent = `${Math.round(opts.forestPercent)}%`;
        document.getElementById('lbl-nature-density').textContent = `${opts.density.toFixed(1)}×`;
      };
      ['set-world-seed', 'set-terrain-scale', 'set-water-level', 'set-forest-level', 'set-nature-density']
        .forEach(id => document.getElementById(id).addEventListener('input', syncWorldLabels));
      syncWorldLabels();

      const clearSelection = () => {
        this.renderer.selectedEntityId = null;
        this.renderer.selectedSmartObjId = null;
        this.renderer.followEntityId = null;
        document.getElementById('inspector-panel').classList.add('hidden');
      };

      document.getElementById('btn-seed-random').addEventListener('click', () => {
        this.sfx.unlock(); this.sfx.playClick();
        const seedInput = document.getElementById('set-world-seed');
        seedInput.value = String(Math.floor(Math.random() * 1000000));
        this.showToast(`Seed ${seedInput.value}`);
      });

      document.getElementById('btn-gen-terrain').addEventListener('click', () => {
        this.sfx.unlock(); this.sfx.playClick();
        const opts = readWorldOptions();
        this.world.terrain.configure(terrainOptions(opts));
        this.world.resettleOnTerrain();
        this.showToast(`Terrain generated • seed ${opts.seed}`);
      });

      document.getElementById('btn-populate-nature').addEventListener('click', () => {
        this.sfx.unlock(); this.sfx.playClick();
        const opts = readWorldOptions();
        const placed = scatterNature(this.world, { seed: opts.seed, density: opts.density });
        this.showToast(`Scattered ${placed} natural objects`);
      });

      document.getElementById('btn-new-world').addEventListener('click', () => {
        this.sfx.unlock(); this.sfx.playClick();
        const opts = readWorldOptions();
        this.world.clearMap();
        this.world.terrain.configure(terrainOptions(opts));
        const placed = scatterNature(this.world, { seed: opts.seed, density: opts.density });
        clearSelection();
        this.showToast(`New world • seed ${opts.seed} • ${placed} natural objects`);
      });

      document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-tool]');
        if (btn) this.selectTool(btn.dataset.tool, btn);
      });
      this.renderPalette();

      document.querySelectorAll('.gizmo-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.sfx.unlock(); this.sfx.playClick();
          const k = btn.dataset.gizmo;
          this.renderer.gizmos[k] = !this.renderer.gizmos[k];
          btn.classList.toggle('active', this.renderer.gizmos[k]);
        });
      });

      document.getElementById('btn-follow').addEventListener('click', () => {
        this.sfx.playClick();
        this.renderer.followEntityId = (this.renderer.followEntityId === this.renderer.selectedEntityId)
          ? null : this.renderer.selectedEntityId;
      });

      document.getElementById('btn-close-insp').addEventListener('click', () => {
        this.renderer.selectedEntityId = null; this.renderer.selectedSmartObjId = null; this.renderer.followEntityId = null;
        document.getElementById('inspector-panel').classList.add('hidden');
      });
    }

    bindInput() {
      const el = this.renderer.renderer.domElement;
      window.addEventListener('keydown', e => {
        if (e.target instanceof HTMLInputElement) {
          if (e.key === 'Escape') {
            e.target.value = '';
            this.paletteQuery = '';
            this.renderPaletteItems();
            e.target.blur();
          }
          return;
        }
        this.keys.add(e.key.toLowerCase());
        if (e.key === ' ') {
          this.world.simSpeed = this.world.simSpeed === 0 ? 1 : 0;
          document.querySelectorAll('.speed-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.speed) === this.world.simSpeed));
        }
      });
      window.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));

      el.addEventListener('wheel', e => {
        e.preventDefault();
        this.renderer.zoom = Vec.clamp(this.renderer.zoom * (e.deltaY > 0 ? 0.92 : 1.09), 0.38, 2.5);
      }, { passive: false });

      el.addEventListener('pointerdown', e => {
        this.sfx.unlock();
        this.isDragging = true; this.dragMoved = false;
        this.lastMouse = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener('pointermove', e => {
        if (!this.isDragging) return;
        const dx = e.clientX - this.lastMouse.x, dy = e.clientY - this.lastMouse.y;
        if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
        this.lastMouse = { x: e.clientX, y: e.clientY };
        if (this.dragMoved) {
          this.renderer.followEntityId = null;
          const ps = 0.055 / this.renderer.zoom;
          this.renderer.camTarget.x = Vec.clamp(this.renderer.camTarget.x - (dx + dy) * ps, -30, 30);
          this.renderer.camTarget.z = Vec.clamp(this.renderer.camTarget.z - (dy - dx) * ps, -30, 30);
        }
      });

      window.addEventListener('pointerup', e => {
        if (!this.isDragging) return;
        this.isDragging = false;
        if (this.dragMoved || e.target !== el) return;
        this.handleCanvasClick(e.clientX, e.clientY);
      });
    }

    handleCanvasClick(x, y) {
      const hit = this.renderer.pickAt(x, y);
      if (!hit.pt) return;
      const t = this.activeTool;

      if (t === 'inspect') {
        const target = hit.entity || hit.smartObj;
        if (target) {
          this.sfx.playClick();
          this.renderer.selectedEntityId = hit.entity ? hit.entity.id : null;
          this.renderer.selectedSmartObjId = hit.smartObj ? hit.smartObj.id : null;
          this.renderer.followEntityId = null;
          const p = document.getElementById('inspector-panel');
          p.classList.remove('hidden'); p.classList.add('flex');
          this.updateInspector();
        }
        return;
      }

      if (this.world.campaign) {
        this.showToast(t === 'fell_tree' ? fellTree(this.world, hit.smartObj) :
          placeCampaignBuilding(this.world, t, hit.pt));
        return;
      }

      if (t === 'delete') {
        if (hit.entity) { this.world.removeEntity(hit.entity); this.sfx.playClick(); }
        else if (hit.smartObj) { this.world.removeSmartObject(hit.smartObj); this.sfx.playClick(); }
        if (hit.entity && this.renderer.selectedEntityId === hit.entity.id) this.renderer.selectedEntityId = null;
        if (hit.smartObj && this.renderer.selectedSmartObjId === hit.smartObj.id) this.renderer.selectedSmartObjId = null;
        return;
      }

      this.sfx.playClick();
      const { x: px, z: pz } = hit.pt;
      if (t.startsWith('terrain_')) {
        const type = t.replace('terrain_', '').toUpperCase();
        if (TERRAIN[type]) {
          this.world.terrain.paint(px, pz, TERRAIN[type], 3.2);
          this.showToast(`Painted ${TERRAIN[type]}`);
        }
        return;
      }
      if (t === 'human_soldier') this.world.spawnEntity('human', 'soldier', px, pz);
      else if (t === 'soldier_f') this.world.spawnEntity('human', 'soldier_f', px, pz);
      else if (t === 'elf_mage_f') this.world.spawnEntity('human', 'elf_mage_f', px, pz);
      else if (t === 'human_leader') this.world.spawnEntity('human', 'leader', px, pz);
      else if (t === 'human_medic') this.world.spawnEntity('human', 'medic', px, pz);
      else if (t === 'goblin_raider') this.world.spawnEntity('goblin', 'raider', px, pz);
      else if (t === 'goblin_chieftain') this.world.spawnEntity('goblin', 'chieftain', px, pz);
      else if (t === 'goblin_engineer') this.world.spawnEntity('goblin', 'goblin_engineer', px, pz);
      else if (t === 'devotee_m') this.world.spawnEntity('human', 'devotee_m', px, pz);
      else if (t === 'villager_m') this.world.spawnEntity('human', 'villager_m', px, pz);
      else if (t === 'villager_f') this.world.spawnEntity('human', 'villager_f', px, pz);
      else if (t === 'sheep') this.world.spawnEntity('sheep', 'sheep', px, pz);
      else if (t === 'wolf') this.world.spawnEntity('wolf', 'wolf', px, pz);
      else if (structureDef(t)) {
        this.world.addSmartObject(structureConfig(t, px, pz));
      }
      else if (t === 'campfire') this.world.addSmartObject({ type: 'campfire', x: px, z: pz, radius: 1.5, tags: ['Warmth', 'Light'], hp: 999, maxSlots: 4 });
      else if (t === 'tall_grass') this.world.addSmartObject({ type: 'tall_grass', x: px, z: pz, radius: 2.7, tags: ['Stealth', 'Flammable', 'Material'], hp: 85, maxSlots: 3, charges: 4 });
      else if (t === 'tree') this.world.addSmartObject({ type: 'tree', x: px, z: pz, radius: 1.4, tags: ['Material', 'Forest'], hp: 60, maxSlots: 2, charges: 12 });
      else if (t === 'rocks') this.world.addSmartObject({ type: 'rocks', x: px, z: pz, radius: 1.5, tags: ['Throwable'], hp: 200, maxSlots: 3, charges: 15 });
      else if (t === ITEM.WOOD) {
        const obj = this.world.addSmartObject({ type: ITEM.WOOD, x: px, z: pz, radius: 0.8, tags: ['Material'], hp: 30, maxSlots: 2, charges: 8 });
        obj.item = ITEM.WOOD;
      }
      else if (t === 'loot') this.world.addSmartObject({ type: 'loot', x: px, z: pz, radius: 0.9, tags: ['Loot'], hp: 40, maxSlots: 2, charges: 1 });
      else if (t === 'raw_meat') this.world.addSmartObject({ type: ITEM.RAW_MEAT, x: px, z: pz, radius: 0.7, tags: ['Food', 'RawMeat'], hp: 30, maxSlots: 2, charges: 1 });
      else if (gearForItem(t)) {
        const obj = this.world.addSmartObject({ type: t, x: px, z: pz, radius: 0.65, tags: ['Gear', gearForItem(t).kind], hp: 30, maxSlots: 1, charges: 1 });
        obj.item = t;
        obj.count = t === ITEM.ARROW ? 12 : 1;
      }
      else if (t === 'totem') this.world.addSmartObject({ type: 'totem', x: px, z: pz, radius: 1.3, tags: ['Totem', 'Flammable'], hp: 120, maxSlots: 0 });
      else if (t === 'fireball') this.world.dropFireball(px, pz);
    }

    update(dt) {
      const pan = 22 * dt / this.renderer.zoom;
      let moved = false;
      if (this.keys.has('w') || this.keys.has('arrowup'))    { this.renderer.camTarget.x -= pan; this.renderer.camTarget.z -= pan; moved = true; }
      if (this.keys.has('s') || this.keys.has('arrowdown'))  { this.renderer.camTarget.x += pan; this.renderer.camTarget.z += pan; moved = true; }
      if (this.keys.has('a') || this.keys.has('arrowleft'))  { this.renderer.camTarget.x -= pan; this.renderer.camTarget.z += pan; moved = true; }
      if (this.keys.has('d') || this.keys.has('arrowright')) { this.renderer.camTarget.x += pan; this.renderer.camTarget.z -= pan; moved = true; }
      if (moved) {
        this.renderer.followEntityId = null;
        this.renderer.camTarget.x = Vec.clamp(this.renderer.camTarget.x, -30, 30);
        this.renderer.camTarget.z = Vec.clamp(this.renderer.camTarget.z, -30, 30);
      }

      this.uiTimer += dt;
      if (this.uiTimer < 0.14) return;
      this.uiTimer = 0;

      document.getElementById('count-humans').textContent = this.world.entities.filter(e => e.alive && e.faction === 'human').length;
      const { population, capacity, hasTownHall } = this.world.settlementPopulation();
      document.getElementById('count-goblins').textContent = hasTownHall ? `${population}/${capacity}` : `${population}/—`;
      if (this.world.campaign) document.getElementById('campaign-ledger').textContent =
        this.world.campaign.timber + ' Timber · ' + this.world.campaign.florins + ' Florins';
      document.getElementById('count-food').textContent = this.world.settlementFood;
      document.getElementById('count-sheep').textContent = this.world.entities.filter(e => e.alive && e.faction === 'sheep').length;
      document.getElementById('count-wolves').textContent = this.world.entities.filter(e => e.alive && e.faction === 'wolf').length;
      document.getElementById('count-objects').textContent = this.world.smartObjects.filter(o => !o.destroyed).length;
      document.getElementById('perf-ai').textContent = this.world.lastAiMs.toFixed(2);

      if (this.renderer.selectedEntityId !== null || this.renderer.selectedSmartObjId !== null) this.updateInspector();
    }

    updateInspector() {
      const e = this.world.getEntityById(this.renderer.selectedEntityId);
      const obj = this.world.getSmartObjectById(this.renderer.selectedSmartObjId);
      if (!e && obj) { this.updateSmartObjectInspector(obj); return; }
      if (!e) return;
      document.getElementById('btn-follow').classList.remove('hidden');
      document.getElementById('insp-hp-card').classList.remove('hidden');
      document.getElementById('insp-hp-label').textContent = 'HP';
      document.getElementById('insp-morale-label').textContent = 'Morale';
      document.getElementById('insp-scores-title').textContent = 'Utility AI Scores';
      document.getElementById('insp-scores-hint').textContent = '200ms';
      document.getElementById('insp-name').textContent = e.name;
      const roleLabel = { villager_m: 'villager (male)', villager_f: 'villager (female)', soldier_f: 'soldier (female)', soldier: 'soldier (male)', elf_mage_f: 'elven mage (female)', devotee_f: 'devotee (bonded female)', spawn: 'young goblin' }[e.role] || e.role;
      document.getElementById('insp-subtitle').textContent = `${FACTION_LABEL[e.faction] || e.faction} ${roleLabel} • #${e.id}`;
      document.getElementById('insp-dot').className = `w-2.5 h-2.5 rounded-full ${e.faction === 'human' ? 'bg-sky-400' : (e.faction === 'goblin' ? 'bg-emerald-400' : (e.faction === 'sheep' ? 'bg-slate-200' : 'bg-slate-500'))}`;
      document.getElementById('insp-hp-text').textContent = `${Math.ceil(e.hp)}/${e.maxHp}`;
      document.getElementById('insp-hp-bar').style.width = `${Vec.clamp((e.hp / e.maxHp) * 100, 0, 100)}%`;
      document.getElementById('insp-morale-text').textContent = `${Math.round(e.morale)}/${e.maxMorale}`;
      document.getElementById('insp-morale-bar').style.width = `${Vec.clamp((e.morale / e.maxMorale) * 100, 0, 100)}%`;
      document.getElementById('btn-follow').textContent = this.renderer.followEntityId === e.id ? 'Following' : 'Follow';

      const badges = [];
      if (e.bonded) badges.push(['💞 Bonded', 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/30']);
      if (e.gender === 'female') badges.push(['♀ Female', 'bg-pink-500/20 text-pink-200 border-pink-400/30']);
      else if (e.gender === 'male') badges.push(['♂ Male', 'bg-sky-500/20 text-sky-200 border-sky-400/30']);
      if (e.captive && !e.detained) badges.push(['🪢 Escorted', 'bg-amber-500/20 text-amber-200 border-amber-400/30']);
      if (e.detained) {
        const lair = this.world.getSmartObjectById(e.homeSmartObjId);
        badges.push([lair && lair.hasTag('Prison') ? '⛓️ Imprisoned' : '🪢 Tethered', 'bg-stone-500/25 text-stone-200 border-stone-400/40']);
      }
      if (e.onHighGround) badges.push(['⛰️ High Ground', 'bg-amber-500/20 text-amber-200 border-amber-400/30']);
      if (e.inCover) badges.push(['🧱 Cover', 'bg-sky-500/20 text-sky-200 border-sky-400/30']);
      if (e.isStealthed) badges.push(['👁️ Stealthed', 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30']);
      if (e.onFireTimer > 0) badges.push(['🔥 On Fire', 'bg-red-500/25 text-red-200 border-red-400/40']);
      document.getElementById('insp-badges').innerHTML = badges.map(([t, c]) => `<span class="px-1.5 py-0.5 rounded border ${c}">${t}</span>`).join('');

      document.getElementById('insp-state').textContent = `${e.getActionMeta().icon} ${e.fsmState}`;
      document.getElementById('insp-age-row').classList.remove('hidden');
      document.getElementById('insp-age').textContent = `${e.ageYears.toFixed(1)}/${e.maxAgeYears}y • ${ageStage(e)}`;
      const eq = e.equipment || {};
      const worn = [['weapon', eq.weapon], ['shield', eq.shield], ['armor', eq.armor]]
        .filter(([, item]) => item)
        .map(([slot, item]) => `${slot}:${gearForItem(item)?.label || item}`);
      const bag = Object.entries(e.inventory || {})
        .filter(([item, count]) => count > 0 && item !== e.heldItem)
        .map(([item, count]) => `${gearForItem(item)?.label || item} x${count}`);
      const heldCount = e.inventory?.[e.heldItem] || 0;
      const held = e.heldItem === ITEM.NONE ? '' : `${e.heldItem.toUpperCase()}${heldCount ? ` x${heldCount}` : ''}${FOOD[e.heldItem] ? ` (+${FOOD[e.heldItem].heal} HP)` : ''}`;
      document.getElementById('insp-item').textContent = [worn.join(' '), held, bag.join(' ')].filter(Boolean).join(' • ') || 'Empty handed';
      const so = this.world.getSmartObjectById(e.reservedSmartObjId);
      document.getElementById('insp-smartobj').textContent = so ? `${so.type} #${so.id}` : 'None';
      const tgt = this.world.getEntityById(e.targetId);
      const tgtObj = this.world.getSmartObjectById(e.targetId);
      document.getElementById('insp-target').textContent = tgt
        ? `${tgt.name} (${tgt.countOccupiedSlots()}/3)`
        : tgtObj
          ? `${tgtObj.type} #${tgtObj.id}${tgtObj.buildSite ? ` ${Math.round((tgtObj.workDone / tgtObj.workRequired) * 100)}%` : ''}`
          : 'None';

      const entries = Object.entries(e.utilityScores).sort((a, b) => b[1] - a[1]);
      document.getElementById('insp-scores').innerHTML = entries.map(([name, val], idx) => `
        <div class="text-[11px]">
          <div class="flex justify-between mb-0.5">
            <span class="${idx === 0 ? 'text-amber-200 font-semibold' : 'text-slate-300'}">${name}</span>
            <span class="font-mono-num ${idx === 0 ? 'text-amber-200 font-semibold' : 'text-slate-400'}">${val.toFixed(2)}</span>
          </div>
          <div class="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
            <div class="h-full ${idx === 0 ? 'bg-amber-400' : 'bg-slate-500/70'}" style="width:${Math.round(val * 100)}%"></div>
          </div>
         </div>`).join('');
    }

    updateSmartObjectInspector(obj) {
      const info = describeSmartObject(obj, this.world);
      document.getElementById('btn-follow').classList.add('hidden');
      document.getElementById('insp-name').textContent = info.title;
      document.getElementById('insp-subtitle').textContent = info.subtitle;
      document.getElementById('insp-dot').className = 'w-2.5 h-2.5 rounded-full bg-amber-400';
      // Structures only surface hit points once they take damage.
      document.getElementById('insp-hp-card').classList.toggle('hidden', !info.damaged);
      document.getElementById('insp-hp-label').textContent = 'Integrity';
      document.getElementById('insp-hp-text').textContent = info.hp;
      document.getElementById('insp-hp-bar').style.width = `${Math.round(info.hpRatio * 100)}%`;
      document.getElementById('insp-morale-label').textContent = info.growth ? 'Growth' : (obj.buildSite ? 'Build Phase' : 'Object');
      document.getElementById('insp-morale-text').textContent = info.growth || info.phase;
      const progress = info.growth
        ? (obj.growthProgress || 0) / SETTLEMENT_GROWTH.interval
        : (obj.buildSite ? info.bars[0].value : 1);
      document.getElementById('insp-morale-bar').style.width = `${Math.round(progress * 100)}%`;
      document.getElementById('insp-badges').innerHTML = info.badges.map(([t, c]) => `<span class="px-1.5 py-0.5 rounded border ${c}">${t}</span>`).join('');
      document.getElementById('insp-state').textContent = info.phase;
      document.getElementById('insp-age-row').classList.add('hidden');
      document.getElementById('insp-item').textContent = info.materials;
      document.getElementById('insp-smartobj').textContent = `Slots ${info.slots}`;
      document.getElementById('insp-target').textContent = info.workers;
      document.getElementById('insp-scores-title').textContent = obj.buildSite ? 'Construction' : 'Structure Details';
      document.getElementById('insp-scores-hint').textContent = obj.buildSite ? 'live' : 'status';
      document.getElementById('insp-scores').innerHTML = info.bars.map(({ label, value }, idx) => `
        <div class="text-[11px]">
          <div class="flex justify-between mb-0.5">
            <span class="${idx === 0 ? 'text-amber-200 font-semibold' : 'text-slate-300'}">${label}</span>
            <span class="font-mono-num ${idx === 0 ? 'text-amber-200 font-semibold' : 'text-slate-400'}">${Math.round(value * 100)}%</span>
          </div>
          <div class="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
            <div class="h-full ${idx === 0 ? 'bg-amber-400' : 'bg-slate-500/70'}" style="width:${Math.round(value * 100)}%"></div>
          </div>
        </div>`).join('');
    }
  }

  // ==========================================================================

export { SoundFX, SandboxUI };
