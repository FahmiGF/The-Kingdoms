const tools=['Hammer','Axe','Pick','Basket'];
export function workerTool(unit){
 if(!['Basic Worker','Prospector','Gatherer'].includes(unit.name))return '';
 const task=unit.tactic;
 if(task?.kind==='Gather'){
  const resource=task.node?.k??task.resource;
  if(resource==='T')return 'Axe';
  if(['F','Tend','Forage'].includes(resource))return 'Basket';
  if(resource&&resource!=='Auto')return 'Pick';
 }
 return unit.name==='Prospector'?'Pick':'Hammer';
}
export function showWorkerTool(rig,selected){
 if(!selected||!rig?.toolHammer)return;
 for(const tool of tools)rig['tool'+tool].scale.setScalar(tool===selected?1:0);
}
