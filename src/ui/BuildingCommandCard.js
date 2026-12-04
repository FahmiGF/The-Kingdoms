import {keyLabel} from './Accessibility.ts';
import {commandRows} from '../data/CommandCard.ts';

const keys=commandRows.flat();
const slots={
  Repair:'R', Garrison:'A', Release:'S', Upgrade:'D', SAM:'D', Curate:'F',
  'spell-factory':'Q', airfield:'Q', fleet:'Q', commander:'Q', smelt:'Q', relocate:'W'
};

export function buildingCard(root,building,html,page=0) {
  const source=document.createElement('template');
  source.innerHTML=html;
  const buttons=[...source.content.querySelectorAll('button[data-act]')].filter(b=>
    !['ledger','heroes'].includes(b.dataset.act));
  const card=document.createElement('div');
  card.className='tactics building-tactics';
  const assigned=new Map(),overflow=[];
  for(const button of buttons){
    const key=slots[button.dataset.value]||slots[button.dataset.act];
    if(key&&!assigned.has(key))assigned.set(key,button);
    else overflow.push(button);
  }
  const free=keys.filter(k=>!assigned.has(k)&&k!=='V');
  const pages=Math.max(1,Math.ceil(overflow.length/free.length));
  page%=pages;
  free.forEach((key,i)=>{
    const b=overflow[page*free.length+i];
    if(b)assigned.set(key,b);
  });
  if(pages>1){
    const next=document.createElement('button');
    next.textContent='More '+(page+1)+'/'+pages;
    next.onclick=()=>buildingCard(root,building,html,page+1);
    assigned.set('V',next);
  }
  for(const key of keys){
    const button=assigned.get(key);
    if(button){
      button.dataset.cardKey=key;
      const label=document.createElement('kbd');label.textContent=keyLabel(key);
      button.append(' ',label);card.append(button);
    }else{
      const empty=document.createElement('span');empty.className='empty-command';
      empty.textContent=keyLabel(key);card.append(empty);
    }
  }
  const info=document.createElement('div');info.className='lead';
  const title=document.createElement('strong');title.textContent=building.name;
  const health=document.createElement('span');health.textContent=Math.ceil(building.hp)+' HP';
  info.append(title,health);
  if(building.ready||building.brewing){
    const job=document.createElement('small');
    job.textContent=building.brewing?'Brewing '+building.brewing.name:'Construction · '+Math.ceil(building.ready)+'s';
    info.append(job);
  }
  root.replaceChildren(info,card);
}
