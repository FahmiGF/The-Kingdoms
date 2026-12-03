export const eurekaTasks=[
 {tech:'Skirmish Drills',building:'Archery Range',count:2,task:'Complete two Archery Ranges'},
 {tech:'Chivalry & Elites',building:null,count:3,task:'Defeat three guardian camps'}
];
export const eurekaDiscount=.45;
export const researchTracks=['Military / Engineering','Civic / Dynasty'];
export function trackFor(tech){
 return ['Defense','Offense'].includes(tech.column)||[0,1].includes(tech.branch)?researchTracks[0]:researchTracks[1];
}
