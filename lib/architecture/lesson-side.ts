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
 *  list. Words match whole, never as a prefix (look, below); two-word names are joined by "_". A group's word marked
 *  "+" is a verb as well as a noun. They fit the 2.5 KiB line (A.2) with the chip, so each word is one the corpus or a
 *  common topic needs.
 *  - h: human-only verbs. They keep a line on the diagram side whatever its nouns.
 *  - s: shared verbs, a process cue only with a person or an institution as their subject, or in the passive.
 *  - p: people, institutions and places of work, a few documents (a ballot, a ticket, a waiting list) and software (a
 *    program, an app; S1 puts software on the process side). "people", "we" and "you" are on no list: they name the
 *    body as often as a role. A list counts only as a waiting list or a transplant list. "list" alone is on no list:
 *    it heads a list of parts ("List the parts of the heart"), or a ship lists.
 *  - x: mixed cues: a person-run chain of physical changes, or who eats whom.
 *  - then the 7 mechanism groups. */
export const SIDE_LISTS:Record<'h'|'s'|'p'|'x'|SceneCategory,string>={
 h:'approve buy count elect forecast hire monitor name order paid pay prepare publish recall register rent sell sold vote warn',
 s:'decide deliver handle issue match pass plan report respond review serve sort test treat',
 p:'agency ambulance app bakery ballot bank brigade business charity chef city clinic company cook council court dentist doctor donate donor driver engineer factory farm farmer firefighter garage hospital insurance jury kitchen lab landlord law listener market mechanic newspaper newsroom nurse office paramedic patient pilot police program reporter restaurant school scientist service shelter shop staff station studio supermarket surgeon surgery team ticket tourist transplant_list vet waiting_list zoo',
 x:'ate eat food_chain harvest manufacture predator prey recycle',
 earth:'cave coast crust earthquake erosion erupt+ geyser glacier island lake lava magma mountain ocean plate river rock sand sea soil tide tsunami valley volcano water_cycle',
 weather:'climate cloud el_nino evaporate+ flood+ fog hail hurricane lightning pressure rain+ rainbow sky snow+ storm thunder thunderstorm tornado vapour weather wind',
 space:'black_hole comet earth+ eclipse galaxy gravity mars moon northern_lights orbit+ planet satellite solar space spacecraft star sun',
 body:'antibody blood body bone brain breathe+ cell digest+ ear eye fever germ gut heart immune infect+ kidney liver lung mouth muscle nerve nose organ skin+ stomach teeth vaccine valve vein virus wound',
 life:'animal bacteria bee bird butterfly compost+ fish flower frog insect leaf leaves photosynthesis plant root seed tree',
 machine:'balloon battery bicycle boat brake+ camera car cpu electricity engine fridge gear+ helicopter jet lens lock locking machine microwave+ motor oven plane pump+ radio refrigerator rocket ship submarine telescope television thermostat turbine tv wheel+',
 chemistry:'bread candle carbon dissolve+ dough fire gas molecule oxygen react+ rust+ vinegar yeast',
};
/** Each list word and its list, and the words that are verbs too; built once, when the module loads. */
const dict=new Map<string,string>(),verbs=new Set<string>();
for(const [k,v] of Object.entries(SIDE_LISTS))for(let w of v.split(' ')){if(!k[1]||w.endsWith('+'))verbs.add(w=w.replace('+',''));dict.set(w,k);}
/** A token's list word (dict.get gives its list), matched whole, or undefined. Every word matches as it is or as a
 *  plural ("plates", "volcanoes", "bodies", "passes"). A verb (every word of h, s, p and x, and a group's word marked
 *  "+") also matches its -ed, -ing, -ion, -ive or -ation form ("named", "planned", "erupting", "eruptions", "digestive",
 *  "evaporation"). A noun never takes those: "card", "caring" and "cared" are not "car", "staring" is not "star",
 *  "shipped" is not "ship", and "planes" is "plane", not "plan". */
const look=(t:string)=>[t,t.replace(/ies$/,'y'),t.replace(/s$/,''),t.replace(/(s|x|z|ch|sh|o)es$/,'$1')].find(w=>dict.has(w))??
 [t.replace(/(.)\1(ed|ing)$/,'$1'),t.replace(/(ed|ing)s?$/,'e'),t.replace(/(ed|ing|ion|ive)s?$/,''),t.replace(/ations?$/,'ate')].find(w=>verbs.has(w));
type Line={c:LessonClass;cues:string[]};
/** One line, read word by word.
 *  - A human-only verb makes it process.
 *  - So does a shared verb whose subject, the nearest listed noun before it, is a person or an institution. A person in
 *    a possessive ("a patient's body", "patients' lungs") is not the subject, nor is a person after "of", "in",
 *    "inside" or "from" once a mechanism noun is the subject ("the immune system of an elderly patient", "cells in a
 *    patient"); with no listed subject before it, that person is the subject ("a group of engineers tests").
 *  - So does a shared verb in the passive ("is tested"), unless a natural mechanism (not a machine) is named after
 *    "by" ("rocks are sorted by a river"). A machine that tests or sorts does so for the people who run it ("blood is
 *    tested by a machine"), so "coins are sorted by a machine" stays on the diagram side too, a miss taken for that.
 *    Pass, deliver and respond are left out: matter does them too ("food is passed along the gut"). They are the only
 *    shared verbs that start "pas", "del" or "res" (s is S2's list exactly, which check-lesson-side holds).
 *  - Otherwise people and institution nouns, and mixed cues, are weighed against the mechanism groups' words, each
 *    word once. A person after "of" or "inside" a mechanism names whose it is and is not weighed. A mixed cue makes a
 *    process-weighted line mixed. A line whose first noun is a person or an institution ("How a pilot lands a plane")
 *    is never a mechanism. */
function judge(s:string):Line{
 // "El Nino" is "El Niño" typed plainly; a hyphen splits words ("northern-lights"); an apostrophe after a word
 // ("patients'") is read as "'s".
 const t=s.toLowerCase().replace(/ñ/g,'n').replace(/['’]\B/g,"'s").match(/\w+/g)??[],cues:string[]=[];let human=false,passive=false,mixed=false,by=0,of=0,first='',subj='',p=0,m=0;
 t.forEach((x,k)=>{
  // A two-word name ("water cycle", "black holes") is read at its first word. "of" or "inside" is 2, and "in" or
  // "from" 1, until the next listed word.
  const w=look(x+'_'+t[k+1])??look(x),c=dict.get(w!),o=of;
  if(!c)return x=='by'?by=1:of=x=='of'||x=='inside'?2:x=='in'||x=='from'?1:of;
  of=0;
  if(c=='h'||c=='s'&&subj=='p')human=true;
  else if(c=='s')return passive||=/ed$/.test(x)&&/^(is|are|was|were|be(en|ing)?)$/.test(t[k-1])&&!/^(pas|del|res)/.test(w!);
  else if(c!='x'){
   // The first listed noun after "by" names the agent: 2 for a natural mechanism, 3 for a machine or a person.
   if(by==1)by=c<'m'||c>'p'?2:3;
   if(c=='p'&&o&&subj[1]){if(o>1)return;}else if(c!='p'||t[k+1]!='s'){subj=c;first||=c;}
  }
  // A group's word weighs for the mechanism side, and any other word for the process side: a person, an institution, a
  // mixed cue, or a human-only verb (which has made the line a process already).
  if(!cues.includes(w!)){cues.push(w!);if(c[1])m++;else{p++;mixed||=c=='x';}}
 });
 // A process-weighted line with a mixed cue is mixed, as a tie is.
 return {c:human||passive&&by!=2||p>m&&!mixed?'process':m>p&&first!='p'?'mechanism':p||m?'mixed':'unknown',cues};
}
/** A lesson's lines as the router reads them, each judged: a topic is one line; an outline or a script is its first 40
 *  non-blank lines. A line ends at a line break (\n, \r\n or \r, as lessonLines), and also at U+2028 or U+2029, which
 *  lessonLines keeps inside a line; nobody types those. */
const read=(i:LessonInput)=>(i.kind=='topic'?[i.text]:(i.text.match(/.*\S.*/g)??[]).slice(0,SIDE_MAX_LINES)).map(judge);
/** The group of a lesson on the scene side, or undefined on the diagram side: what the chip reads, lessonSide(i).category
 *  without the rest, so that the chip's lazy chunk carries only this. A topic is on the scene side when its line is a
 *  mechanism; an outline or a script with 2 or more decided lines of which 2/3 are mechanism lines. The group is the one
 *  named most often on the mechanism lines; a tie goes to the group that got there first. */
export function lessonGroup(i:LessonInput):SceneCategory|undefined{
 const lines=read(i),mech=lines.filter(l=>l.c=='mechanism'),decided=lines.filter(l=>l.c!='unknown').length,n:Record<string,number>={};let category:string|undefined;
 if((i.kind=='topic'||decided>1)&&mech.length*3>=decided*2)for(const l of mech)for(const w of l.cues){const c=dict.get(w)!;if(c[1]&&(n[c]=-~n[c])>~~n[category!])category=c;}
 return category as SceneCategory|undefined;
}
/** The side of the split a lesson falls on, its class and its cues. Deterministic and pure: the same lesson always gets
 *  the same answer. A mechanism is exactly a lesson with a group. */
export function lessonSide(i:LessonInput):LessonSide{
 const category=lessonGroup(i),lines=read(i),decided=lines.filter(l=>l.c!='unknown').length;
 return {cls:category?'mechanism':i.kind=='topic'?lines[0].c:decided<2?'unknown':lines.filter(l=>l.c=='process').length*3>=decided*2?'process':'mixed',side:category?'scene':'diagram',category,cues:lines.flatMap(l=>l.cues)};
}
