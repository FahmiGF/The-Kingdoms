import {catalog} from './buildings.ts';
const own=(s,kind)=>s.buildings.filter(b=>b.owner===s.faction&&!b.ready&&catalog[b.name].kind===kind);
export const chapters=[
 ['Ashes of the Carpathian Foothills','Fortify the crossing, survive both waves and defeat the Raider General.',s=>s.mission?s.mission.phase==='Won':own(s,'library').length&&own(s,'farm').length>=2],
 ['Timber Toll Road','Fortify the crossing with a Stone Gate and a Stone Ballista.',s=>own(s,'gate').some(b=>b.name==='Stone Gate')&&own(s,'siege').some(b=>b.name==='Stone Ballista')],
 ['Visegrád Supply Depot','Deliver the supply caravan and complete a Stone Catapult.',s=>(s.mission?s.escortMission?.done:s.travelers.some(u=>u.xp>0))&&own(s,'siege').some(b=>b.name==='Stone Catapult')],
 ['Breadfield Outskirts','Secure the royal collection by completing the Corvinus Royal Library.',s=>own(s,'wonder').some(b=>b.name==='Corvinus Royal Library')],
 ['Siege of the Raven Keep','Raise the Aether Citadel and complete the final keystones.',s=>own(s,'wonder').some(b=>b.name==='Aether Citadel')]
];
