export async function installBadges(root:string){
 const res=await fetch('/src/data/ArtDef.json');
 if(!res.ok)throw Error('HUD badge registry unavailable');
 const badges:Record<string,string>=await res.json();
 const actions={tech:'TECH',skills:'SKILL_TREE',build:'BUILD',armies:'ARMIES',heroes:'HEROES',commander:'HEROES',diplomacy:'DIPLOMACY',inbox:'DIPLOMACY',trade:'TRADE',trips:'EXPEDITION','spell-factory':'SPELLS',settings:'SETTINGS',menu:'MENU',pause:'MENU',wiki:'FANDOM'};
 const selectors=Object.entries(actions).map(([act,id])=>['[data-act="'+act+'"]','ICON_BTN_'+id]);
 selectors.push(['[data-act="realm-map"]','ICON_BTN_EXPEDITION'],['[data-act="ledger"]','ICON_HUD_POP'],['#battle-menu>summary','ICON_BTN_MENU'],['.skill-point-badge','ICON_BADGE_SKILL_POINT']);
 for(const [i,id] of ['METEOR','THUNDER','WHIRLWIND','RAGE','ACID'].entries())selectors.push(['[data-spell="'+i+'"]','SPELL_'+id]);
 const style=document.createElement('style');
 style.textContent=selectors.map(([selector,id])=>':is(#tools,#orbs,#edge,body) '+selector+'::before{content:"";display:inline-block;width:1.25em;height:1.25em;vertical-align:middle;margin-right:.3em;background:center/contain no-repeat url("'+root+badges[id]+'")}').join('\n');
 document.head.append(style);
 return badges;
}
