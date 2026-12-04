import {lanes,skillNodes,professions} from '../data/SkillTree.ts';
import {house,learned} from '../sim/DynastySystem.ts';
import {btn,esc} from '../kingdoms/panels.js';

export function heroBar(u,edit=false){
  if(!u?.hero)return '';
  return '<div class="hero-bar">'+Array.from({length:4},(_,slot)=>{
    const node=skillNodes.find(n=>n.id===u.hero.bar?.[slot]);
    return '<button data-act="'+(edit?'bind-skill':'cast-skill')+'" data-value="'+u.id+'/'+slot+'" data-slot="'+slot+'" title="'+(edit?'Drop learned ability':'Alt+'+(slot+1))+'">'+(node?node.name:slot===3?'Ultimate':'Skill '+(slot+1))+'</button>';
  }).join('')+'</div>';
}
export function skillsPanel(s,id){
  const heroes=s.units.filter(u=>u.hero&&u.owner===s.faction),u=heroes.find(h=>h.id===id)||heroes[0];
  if(!u)return ['Hero skills','<p>Appoint a commander or summon a hero to learn skills.</p>'+btn('commander','Appoint commander')];
  const grid=lanes.map((lane,i)=>'<section class="skill-lane lane-'+i+'"><h3>'+lane+'</h3>'+
    skillNodes.filter(n=>n.lane===i).map(n=>{
      const known=learned(u,n.id),drag=known&&['active','ultimate'].includes(n.shape);
      return '<button class="skill-node '+n.shape+'" data-act="learn-skill" data-value="'+u.id+'/'+n.id+'" draggable="'+drag+'" data-skill="'+n.id+'" title="'+esc(n.desc)+'" '+(!known&&(u.hero.level<n.level||!u.hero.skills)?'disabled':'')+'>'+n.name+'<small>'+(known?'Learned':'Level '+n.level)+'</small></button>';
    }).join('')+'</section>').join('');
  return ['Hero skills',heroes.map(h=>btn('skills',h.name,h.id)).join(' ')+'<h3>'+esc(u.name)+' · <span class="skill-point-badge"></span>'+u.hero.skills+' skill points</h3><div class="skill-grid">'+grid+'</div><p>Select or drag a learned ability to a slot.</p>'+heroBar(u,true)];
}
export function dynastyPanel(s){
  const nobles=house(s).nobles;
  return ['Noble house',nobles.map(n=>{
    const spouse=nobles.find(p=>p.id===n.spouse);
    return '<section class="noble"><h3>'+esc(n.name)+'</h3><p>'+n.traits.map(esc).join(' · ')+'</p>'+professions.map(p=>btn('profession',p,n.id+'/'+p,n.profession===p)).join(' ')+
    (spouse?'<p>Married to '+esc(spouse.name)+'</p>'+btn('heir','Name heir',n.id,nobles.some(p=>p.parents.includes(n.id))):
      nobles.filter(p=>p.id>n.id&&!p.spouse).map(p=>btn('marry','Marry '+p.name,n.id+'/'+p.id)).join(' '))+'</section>';
  }).join('')];
}
