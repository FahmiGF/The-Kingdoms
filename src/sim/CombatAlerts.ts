/** Track the victim and the observer separately from the global combat/music clock. */
export function recordDamage(s,target,sourceOwner,damage){
 if(!(damage>0)||target.owner===sourceOwner)return;
 s.lastDamageTime=s.time;
 if(target.owner!==s.faction&&sourceOwner!==s.faction)return;
 const friendly=target.owner===s.faction;
 s.combatAlert=friendly?'Our '+target.name+' is under attack':'Attacking enemy '+target.name;
 s.combatAlertAt=s.time;
 if(friendly&&target.name==='Town Hall')s.homeSiegeAt=s.time;
}

export function recentHomeSiege(s,seconds){
 return Number.isFinite(s.homeSiegeAt)&&s.time>=s.homeSiegeAt&&s.time-s.homeSiegeAt<seconds;
}

export function combatFeed(s){
 if(recentHomeSiege(s,6))return 'Our Town Hall is under siege!';
 return Number.isFinite(s.combatAlertAt)&&s.time-s.combatAlertAt<6?s.combatAlert:s.news;
}
