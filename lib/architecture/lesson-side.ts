import type {LessonInput} from './lesson-prompt.ts';
import type {SceneCategory} from '../studio/referrals.ts';

/** The Lesson tab's topic router (docs/strategy/p3-p4-split-plan.md, S1, S2 and Appendix A): which side of the split a
 *  typed lesson falls on, from fixed word lists, in the browser, as the visitor types. No model, no request, no state.
 *  It imports nothing at run time (lesson-prompt.ts would bring the icon catalogue with it), so lessonLines and
 *  LESSON_DRAFT.maxLines are restated here; scripts/check-lesson-side.ts holds them equal. No Worker module imports it.
 *  - process: people or organisations act by rules, decisions and handovers. The diagram side.
 *  - mechanism: matter, energy, organs, living things or machines act by physical causes. The scene side.
 *  - mixed: a person-run chain of physical changes, or a who-eats-whom network. The diagram side.
 *  - unknown: no cue (or not English). The diagram side.
 *  A topic is one line. An outline or a script is judged on its first 40 lines, and is a mechanism only with 2 or more
 *  decided lines of which at least 2/3 are mechanism lines. */
export type LessonClass='process'|'mechanism'|'mixed'|'unknown';
export type LessonSide={cls:LessonClass;side:'diagram'|'scene';category?:SceneCategory;cues:string[]};
export const SIDE_CATEGORIES:readonly SceneCategory[]=['earth','weather','space','body','life','machine','chemistry'];
export const SIDE_MAX_LINES=40;

/** The lists (Appendix A.1), written from scripts/fixtures/lesson/side.json's dev items, each sorted, each word on one
 *  list. A word matches whole, or with a plural, verb or noun ending ("plates", "erupted", "eruption", "digestive",
 *  "evaporation" for "evaporate"), never as a prefix; two-word names are joined by "_". They fit the 2.5 KiB line
 *  (A.2) with the chip, so each word is one the corpus or a common topic needs.
 *  - h: human-only verbs. They keep a line on the diagram side whatever its nouns.
 *  - s: shared verbs, a process cue only after a person or an institution, or in the passive.
 *  - p: people, institutions and places of work. "people", "we" and "you" are on no list: they name the body as often
 *    as a role.
 *  - x: mixed cues: a person-run chain of physical changes, or who eats whom.
 *  - then the 7 mechanism groups. */
export const SIDE_LISTS:Record<'h'|'s'|'p'|'x'|SceneCategory,string>={
 h:'approve buy count elect forecast hire monitor name order paid pay prepare publish recall register sell sold vote warn',
 s:'decide deliver handle issue match pass plan report respond review serve sort test treat',
 p:'agency ambulance bakery ballot bank brigade business charity chef city clinic company cook council court dentist doctor donate donor driver engineer factory farm farmer firefighter garage hospital insurance jury kitchen lab law listener market mechanic newspaper newsroom nurse office paramedic patient pilot police reporter restaurant school scientist service shelter shop staff station studio supermarket surgeon surgery ticket tourist vet zoo',
 x:'ate eat food_chain harvest manufacture predator prey recycle',
 earth:'cave coast crust earthquake erupt geyser glacier island lake lava magma mountain ocean plate river rock sand sea soil tide tsunami valley volcano water_cycle',
 weather:'climate cloud el_niño evaporate flood fog hail hurricane lightning pressure rain rainbow sky snow storm thunder thunderstorm tornado vapour weather wind',
 space:'black_hole comet earth eclipse galaxy gravity mars moon northern_lights orbit planet satellite solar space spacecraft star sun',
 body:'antibody blood body bone brain breathe cell digest ear eye fever germ gut heart immune infect kidney liver lung mouth muscle nerve nose organ skin stomach teeth vaccine valve vein virus wound',
 life:'animal bacteria bee bird butterfly compost fish flower frog insect leaf leaves photosynthesis plant root seed tree',
 machine:'balloon battery bicycle boat brake camera car electricity engine fridge gear helicopter jet lens lock machine microwave motor oven plane pump radio refrigerator rocket ship submarine telescope television turbine tv wheel',
 chemistry:'bread candle carbon dissolve dough fire gas molecule oxygen react rust vinegar yeast',
};
let dict:Map<string,string>,joins:RegExp;
/** A token's list word and class: the token, or the token less an ending. */
function look(t=''):[string,string]|undefined{
 if(!dict){dict=new Map();for(const [k,v] of Object.entries(SIDE_LISTS))for(const w of v.split(' '))dict.set(w,k);joins=RegExp(`\\b(${[...dict.keys()].filter(w=>w.includes('_')).join('|').replace(/_/g,' ')})(?=e?s?\\b)`,'g');}
 for(const w of [t,t.replace(/ie[sd]$/,'y'),t.replace(/(.)\1(ed|ing)$/,'$1'),t.replace(/(e?s|e?d|ings?)$/,''),t.replace(/(s|d|ings?)$/,''),t.replace(/ing$/,'e'),t.replace(/ation$/,'ate'),t.replace(/(ion|ive)$/,'')])if(dict.has(w))return [w,dict.get(w)!];
}
type Line={c:LessonClass;cues:string[]};
/** One line. A human-only verb, or a shared verb after a person or an institution or in the passive ("is tested"; not
 *  pass, deliver or respond, which matter does too), makes it process. A mixed cue makes it mixed. Otherwise people
 *  and institution nouns are weighed against the mechanism groups, each word once, and a line whose first noun is a
 *  person or an institution ("How a pilot lands a plane") is never a mechanism. */
function judge(s:string):Line{
 look();const t=s.toLowerCase().replace(joins,m=>m.replace(' ','_')).match(/[a-z0-9_ñ]+/g)??[],cues:string[]=[];let human=false,mixed=false,first='',p=0,m=0;
 t.forEach((x,k)=>{
  const [w,c]=look(x)??[];if(!w||cues.includes(w))return;
  if(c==='h'||c==='s'&&(cues.some(y=>dict.get(y)==='p')||/ed$/.test(x)&&/^(is|are|was|were|be|been|being)$/.test(t[k-1])&&!/^(pass|deliver|respond)/.test(w)))human=true;
  else if(c==='x')mixed=true;
  else if(c==='s')return;
  else{first||=c!;if(c==='p')p++;else m++;}
  cues.push(w);
 });
 return {c:human?'process':mixed?'mixed':p>m?'process':m>p&&first!=='p'?'mechanism':p||m?'mixed':'unknown',cues};
}
/** The side of the split a lesson falls on. Deterministic and pure: the same lesson always gets the same answer. */
export function lessonSide(i:LessonInput):LessonSide{
 const topic=i.kind==='topic',lines=(topic?[i.text]:i.text.split(/\r?\n|\r/).map(l=>l.trim()).filter(Boolean).slice(0,SIDE_MAX_LINES)).map(judge);
 const count=(c:LessonClass)=>lines.filter(l=>l.c===c).length,mech=count('mechanism'),decided=lines.length-count('unknown'),n:Record<string,number>={};
 let category='';const cues=[...new Set(lines.flatMap(l=>l.cues))].slice(0,12);
 if(topic?mech:decided>1&&mech*3>=decided*2){
  // The group named most often on the mechanism lines; a tie goes to the group that got there first.
  for(const l of lines)if(l.c==='mechanism')for(const w of l.cues){const c=dict.get(w)!;if(c[1]&&(n[c]=(n[c]??0)+1)>(n[category]??0))category=c;}
  return {cls:'mechanism',side:'scene',category:category as SceneCategory,cues};}
 return {cls:topic?lines[0].c:decided<2?'unknown':count('process')*3>=decided*2?'process':'mixed',side:'diagram',cues};
}
