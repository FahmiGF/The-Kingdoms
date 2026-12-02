export function cue(s,name){
 s.audioEvents??=[];
 if(s.audioEvents.length<24&&!s.audioEvents.includes(name))s.audioEvents.push(name);
}
