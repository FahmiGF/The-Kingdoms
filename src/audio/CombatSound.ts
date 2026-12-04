export function attackSound(s,source,impact=false){
 let group='blade';const n=source.name;
 if(/Pigeon/.test(n))group='splat';
 else if(/Eagle|Hawk|Owl/.test(n))group='bird';
 else if(/Apache|Helicopter/.test(n))group='rotor';
 else if(/Jet|Stealth/.test(n))group=impact?'bomb':'jet';
 else if(/Plane/.test(n))group=impact?'bomb':'prop';
 else if(n==='Submarine')group='torpedo';
 else if(n==='Copper War Ship')group='ram';
 else if(/Ship|Boat|Frigate|Galleon|Battleship|Cruiser|Destroyer|Carrier|Tank|Gunner|Arquebusier|Cannon|Rifle/.test(n))group='cannon';
 else if(/Ballista/.test(n))group='ballista';
 else if(/Catapult|Artillery/.test(n))group='siege';
 else if(/Mage|Druid|Warlock|Thunder|Thor|Weaver/.test(n))group='magic';
 else if(n==='Slinger')group='sling';
 else if(/Archer|Crossbow|Tower|Fortress|Town Hall/.test(n))group='bow';
 s.audioEvents??=[];if(s.audioEvents.length<48)s.audioEvents.push({group,x:source.x,z:source.z});
}
