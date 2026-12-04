export const states=Object.freeze(['INTERMISSION_LOBBY','CAMPAIGN_MAP','MAP_EDITOR','MULTIPLAYER_LOBBY','PLAYING_CAMPAIGN','PLAYING_SANDBOX','PLAYING_ENDLESS','PLAYING_WAVE','FACTION_SHOWCASE','INDEX_COLLECTION','OFFICIAL_FANDOM','CREDITS']);
export class AppRouter {
 state;
 base;

 constructor(){this.state='INTERMISSION_LOBBY';this.base=this.state;if(location.search||location.hash)history.replaceState(null,'','/');}
 enter(state){if(!states.includes(state))throw Error('Unknown application state');this.state=state;document.body.dataset.state=state;}
 play(mode){this.base=({'Endless':'PLAYING_ENDLESS','Wave Defense':'PLAYING_WAVE','Campaign':'PLAYING_CAMPAIGN'})[mode]||'PLAYING_SANDBOX';this.enter(this.base);}
 home(){this.base='INTERMISSION_LOBBY';this.enter(this.base);}
 panel(id){this.enter(({map:'CAMPAIGN_MAP','map-editor':'MAP_EDITOR',multi:'MULTIPLAYER_LOBBY',factions:'FACTION_SHOWCASE',index:'INDEX_COLLECTION',wiki:'OFFICIAL_FANDOM',credits:'CREDITS'})[id]||this.base);}
 close(){this.enter(this.base);}
}
