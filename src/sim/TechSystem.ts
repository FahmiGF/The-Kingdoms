import {eurekaTasks,eurekaDiscount} from '../data/TechTree.ts';
export function checkEurekas(s){
  for(const task of eurekaTasks){
    if(s.eurekas?.includes(task.tech)||s.tech.includes(task.tech))continue;
    const n=task.building?s.buildings.filter(b=>b.owner===s.faction&&b.name===task.building&&!b.ready).length:
      (s.camps||[]).filter(c=>c.cleared&&c.lastAttacker===s.faction).length;
    if(n<task.count)continue;
    (s.eurekas??=[]).push(task.tech);
    const project=s.projects.find(p=>p.name===task.tech);
    if(project){
      const reduced=Math.ceil(project.cost*(1-eurekaDiscount));
      project.remaining=Math.max(0,project.remaining-project.cost+reduced);project.cost=reduced;
    }
    (s.eurekaNews??=[]).push('Eureka · '+task.tech+' costs 45% less RP');
  }
}
