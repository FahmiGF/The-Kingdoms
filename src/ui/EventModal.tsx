import {stories,storyChoices} from '../sim/RandomEventSystem.ts';
export function eventModal(s){
 const [title,story]=stories[s.story.id];
 return [title,'<div class="narrative"><p>'+story+'</p>'+storyChoices(s).map(({c,i})=>'<button data-act="story-choice" data-value="'+i+'" class="'+(/damage|wear|−|ambush|raid/i.test(c[2])?'risk':'')+'"><i>'+c[0]+'</i><span>'+c[1]+'<small>'+c[2]+'</small></span><em role="tooltip">'+c[2]+'</em></button>').join('')+'</div>'];
}
