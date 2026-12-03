export const lanes=['Combat','Army','Governance','Arcana'];
export const skillNodes=[
 {id:'rally',name:'Rally',lane:1,shape:'active',level:1,cooldown:28,desc:'Restore 15 HP to nearby allies.'},
 {id:'charge',name:'Charge',lane:0,shape:'active',level:2,cooldown:16,desc:'Gain speed for six seconds.'},
 {id:'volley',name:'Volley',lane:1,shape:'active',level:3,cooldown:22,desc:'Raise nearby allies’ attack speed for six seconds.'},
 {id:'renew',name:'Renew',lane:3,shape:'active',level:2,cooldown:22,desc:'Restore 40 HP to this hero.'},
 {id:'oath',name:'Sovereign Oath',lane:3,shape:'ultimate',level:5,cooldown:60,desc:'Empower nearby allies with ten seconds of rage.'},
 {id:'guard',name:'House Guard',lane:0,shape:'passive',level:2,cooldown:0,desc:'Reduce damage taken by 10%.'},
 {id:'patron',name:'Patronage',lane:2,shape:'passive',level:2,cooldown:0,desc:'Increase kingdom research output by 5%.'},
 {id:'marshal',name:'Marshal',lane:1,shape:'choice',level:2,cooldown:0,desc:'Gain 10% attack damage. Excludes Steward.'},
 {id:'steward',name:'Steward',lane:2,shape:'choice',level:2,cooldown:0,desc:'Increase kingdom research output by 10%. Excludes Marshal.'}
];
export const professions=['Governor','General','Envoy'];
