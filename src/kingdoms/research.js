import {catalog, techs} from './catalog.js';

export function completed(s, name) {
 return s.buildings.some(b => b.owner === s.faction && b.name === name && b.ready <= 0);
}

export function researchOutput(s, b) {
 const d = catalog[b.name];
 let base = d.rp ?? (d.kind === 'hall' ? 1 : b.name === 'Spirit Obelisk' ? 2 * s.era : 0);
 if (!base) return 0;
 if (d.kind === 'library') base += b.scholars;
 let multiplier = 1;
 if (d.kind === 'library' || d.kind === 'hall') {
  const radius = completed(s, 'Scriptorium & Printing Press') ? 10 : 6;
  const neighbors = s.buildings.filter(n => n !== b && n.owner === b.owner && n.ready <= 0 &&
   catalog[n.name].culture && Math.hypot(n.x-b.x, n.z-b.z) <= radius);
  multiplier += (s.units.some(u=>u.name==='Amaterasu'&&u.owner===b.owner)?.3:.15) * Math.min(3, neighbors.length);
  if (d.kind === 'library' && neighbors.some(n => n.name === 'Amphitheater' && Math.hypot(n.x-b.x,n.z-b.z)<=6)) multiplier += 0.15;
 }
 const heroes=s.units.filter(u=>u.hero && u.owner===b.owner);
 if(d.kind==='library' || b.name==='National University'){
  for(const u of heroes)if(Math.hypot(b.x-u.x,b.z-u.z)<=6)multiplier*=1+.02*u.hero.allocated.INT+(d.kind==='library'?.15*(u.hero.learned?.['Patron of Scholars']||0):0);
 }
 if((d.kind==='library'||b.name==='House of Wisdom') && heroes.some(u=>u.name==='Al-Hakim'))multiplier*=1.25;
 if(d.kind==='library' && heroes.some(u=>u.name==='Athena' && s.buildings.some(h=>h.name==='Town Hall' && h.owner===u.owner && !h.ready && Math.hypot(h.x-u.x,h.z-u.z)<=6)))multiplier*=1.15;
 if (b.name === 'Grand Opera & Museum') base += 3 * (b.exhibits?.length || 0);
 if (s.faction === 'Spirits' && d.kind === 'library') multiplier *= 1.25;
 if(d.culture&&heroes.some(u=>u.name==='Odin'))multiplier*=1.2;
 if(heroes.some(u=>u.hero.houseSkills?.includes('patron')))multiplier*=1.05;
 if(heroes.some(u=>u.hero.houseSkills?.includes('steward')))multiplier*=1.1;
 return base * (1+.1*(s.future?.['Aether Mastery']||0)) * multiplier * (1 + .05*s.translations.length);
}

export function researchBlock(s,t) {
 if(t.facilities&&!t.facilities.some(n=>completed(s,n)))return 'Requires '+t.facilities.join(' or ');
 if(t.parent&&!completed(s,t.parent))return 'Requires '+t.parent;
 if(t.factory&&![t.factory,t.shrine].some(n=>completed(s,n)||s.branchUnlocks?.includes(n)))return 'Requires '+t.factory+' or '+t.shrine;
 if (t.era > s.era) return 'Requires era ' + t.era;
 if (t.prerequisite && !s.tech.includes(t.prerequisite)) return 'Requires ' + t.prerequisite;
 if (t.keystone && t.era >= 4 && t.name !== 'Movable Type' && !completed(s,'National University')) return 'Requires National University';
 return '';
}

export function fundResearch(s) {
 // Each active project receives an equal share. Redistribute any surplus when one completes.
 while (s.rp > 0.000001 && s.projects.length) {
  const slots = completed(s,'National University') ? 2 : 1;
  const active = s.projects.slice(0,slots);
  const payment = Math.min(s.rp/active.length,...active.map(p=>p.remaining));
  for (const project of active) project.remaining -= payment;
  s.rp = Math.max(0,s.rp-payment*active.length);
  for (const project of active.filter(p=>p.remaining<=0.000001)) {
   s.projects.splice(s.projects.indexOf(project),1);
   s.tech.push(project.name);
   if(project.name==='Surface Panning'){s.stock.Cu+=20;s.stock.G+=15;}
   if(project.name==='Envoys & Treaties')for(const f of s.contacts||[])s.relations[f]=Math.min(100,s.relations[f]+10);
   if (!s.seen.includes(project.name)) s.seen.push(project.name);
   s.score += 2;
   s.news = project.name+' researched';
   s.history.unshift(s.news);
   s.history.length=Math.min(12,s.history.length);
  }
 }
}

export function keystones(s) {
 return techs.filter(t=>t.era===s.era && t.keystone && s.tech.includes(t.name)).length;
}

export function curate(s,b) {
 const available=s.relics.find(name=>b.name==='House of Wisdom' ? !s.translations.includes(name) :
  !s.buildings.some(m=>m.owner===s.faction && m.exhibits?.includes(name)));
 if (!available) return 'Recover a new expedition relic first';
 if (b.name==='House of Wisdom') s.translations.push(available);
 else {
  b.exhibits ??= [];
  if (b.exhibits.length>=4) return 'Museum is full';
  b.exhibits.push(available);
 }
 return available+(b.name==='House of Wisdom'?' translated':' displayed');
}
