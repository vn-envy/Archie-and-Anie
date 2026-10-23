import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {build,transform} from 'esbuild';
import {lessonGroup,lessonSide,SIDE_CATEGORIES,SIDE_LISTS,SIDE_MAX_LINES,type LessonClass} from '../lib/architecture/lesson-side.ts';
import {LESSON_DRAFT,lessonLines,type LessonInput} from '../lib/architecture/lesson-prompt.ts';
import {EVENTS,SCENE_CATEGORIES,SCENE_EVENTS,SCENE_STAGES,isEvent} from '../lib/studio/referrals.ts';

/** The Lesson tab's topic router and its chip (docs/strategy/p3-p4-split-plan.md S2-S6, Appendix A.5), offline and
 *  with no model. Planted controls first: the gate must fail on a corpus with a process topic moved to the scene side,
 *  and on word lists with a process noun moved into a mechanism group. Then:
 *  - the S6 dev gate on scripts/fixtures/lesson/side.json: 0 process items shown the chip, 0 items of the owner's named
 *    groups (earth, weather, space, body, machine) without it, and every trap at its verdict; mixed, unknown, life and
 *    chemistry are reported;
 *  - A.3's verdicts at their classes, the contested ones marked, and A.4's traps;
 *  - the blind set's misses on p3-G-lists (S6), each in the corpus at the blind labels' verdict, and no other blind
 *    topic under any source (texts compared with case, punctuation and spacing folded);
 *  - the lists: whole words, sorted, each on one list, S2's two verb classes in full, whole-word matching with no ending
 *    stripped into another list word, and S2's subject for shared verbs;
 *  - the restated constants (40 lines, lessonLines) and determinism over 1,000 repeat runs;
 *  - no model code, no resolve-icon.ts and no Worker module on either side of the router;
 *  - the size cap: the chip and the router, esbuild-minified and gzipped, at most 2.5 KiB;
 *  - the 21 closed SCENE_EVENTS, each at most 21 characters, and the Worker's events code at most 300 B larger;
 *  - S3 and S4: the studio tab's request body, draft, placeholder and button are unchanged, the chip is mounted in the
 *    lesson block, and what the chip renders is S4's copy (with "Open the <name> template" when one matches) and
 *    nothing else, for every group, kind, busy state and link, in its text and its attributes; planted notes (after the
 *    sentence, in the link, calling a topic unsuitable, for one group only, while drawing only, for outlines only, in
 *    an attribute) must fail.
 *  Run: node --import tsx scripts/check-lesson-side.ts [-v] */
const verbose=process.argv.includes('-v');
let checks=0;const ok=()=>checks++;
const text=(f:string)=>readFileSync(f,'utf8');
const NAMED=['earth','weather','space','body','machine'];
type Item={id:string;kind?:LessonInput['kind'];text?:string;from?:string;cls:LessonClass;category?:string;trap?:boolean;contested?:boolean;source:string;reason:string};
const corpus=JSON.parse(text('scripts/fixtures/lesson/side.json')) as {items:Item[]};
const results=JSON.parse(text('docs/evaluations/lesson-2026-10-20/results.json')) as {rows:{id:string;document:string}[]};
/** An item as a visitor would send it: its own text, a lesson fixture (file or file#id), or a drafted script of the
 *  20 Oct eval (its `document`, sent as a script). */
function lessonOf(it:Item):LessonInput{
 if(it.text!==undefined)return {kind:it.kind!,text:it.text};
 const [file,id]=it.from!.split('#');
 if(file.endsWith('results.json'))return {kind:it.kind!,text:results.rows.find(r=>r.id===id)!.document};
 if(!id)return {kind:it.kind!,text:text(file)};
 const row=(JSON.parse(text(file)) as {id:string;kind:LessonInput['kind'];text:string}[]).find(r=>r.id===id)!;
 return {kind:it.kind??row.kind,text:row.text};
}
const lessons=corpus.items.map(it=>({it,lesson:lessonOf(it)}));
/** The S6 gate over `items` with `side`: the gated misses (process shown the chip, a named group or a trap on the wrong
 *  side), and the reported ones. */
function gate(items:{it:Item;lesson:LessonInput}[],side=lessonSide){
 const fails:string[]=[],reported:string[]=[];
 for(const {it,lesson} of items){
  const r=side(lesson),scene=r.side==='scene',want=it.cls==='mechanism';
  if(scene===want)continue;
  const line=`${it.id} (${it.cls}${it.category?'/'+it.category:''} drawn as ${r.cls}${r.category?'/'+r.category:''})`;
  (it.cls==='process'||it.trap||want&&NAMED.includes(it.category!)?fails:reported).push(line);
 }
 return {fails,reported};
}

// ---- Planted controls: the gate is not vacuous.
{
 // The corpus with a process topic moved to the scene side (relabelled as a body mechanism) fails the gate.
 // Only the planted miss is compared, so that a real S6 miss is named by the gate below, not here.
 const moved=lessons.map(x=>x.it.id==='bill-to-law'?{...x,it:{...x.it,cls:'mechanism' as const,category:'body'}}:x),real=gate(lessons).fails;
 assert.deepEqual(gate(moved).fails.filter(f=>!real.includes(f)),['bill-to-law (mechanism/body drawn as process)'],'a process topic relabelled as a mechanism fails the gate');
 // Word lists with a process noun moved into a mechanism group fail it too: a copy of the module whose source has
 // "hospital" moved from p to body (the module builds its word maps when it loads).
 const lists=text('lib/architecture/lesson-side.ts').replace(/(\n p:'[^']*?)\bhospital /,'$1').replace(/(\n body:'[^']*)'/,"$1 hospital'");
 assert(/\n body:'[^']* hospital'/.test(lists)&&!/\n p:'[^']*\bhospital\b/.test(lists),'the planted copy has "hospital" in body and not in p');
 const planted=await import(`data:text/javascript;base64,${Buffer.from((await transform(lists,{loader:'ts'})).code).toString('base64')}`) as typeof import('../lib/architecture/lesson-side.ts');
 const caught=gate(lessons,planted.lessonSide).fails;
 assert(caught.some(f=>f.startsWith('trap-heart-attack ')),`"hospital" moved into the body group puts a hospital topic on the scene side: ${caught.join('; ')}`);
 assert.equal(lessonSide({kind:'topic',text:'How a hospital treats a heart attack'}).side,'diagram','and the real module is untouched');
}
ok();

// ---- The S6 dev gate.
const {fails,reported}=gate(lessons);
assert.deepEqual(fails,[],`S6: process topics shown the chip, or named-group topics or traps without it: ${fails.join('; ')}`);
const count=(f:(x:{it:Item;lesson:LessonInput})=>boolean)=>lessons.filter(f).length;
const traps=count(x=>!!x.it.trap),processes=count(x=>x.it.cls==="process"),named=count(x=>x.it.cls==='mechanism'&&NAMED.includes(x.it.category!));
assert(traps>=20&&processes>=40&&named>=60,`the corpus is not thin: ${traps} traps, ${processes} process, ${named} named-group items`);
// A.3's verdicts, each at the class the plan gives it (the owner approved the contested ones, marked †, on 22 Oct), so
// none can be relabelled while the lists freeze; and A.4's traps, all present.
const A3:Record<LessonClass,string>={
 mechanism:'water-cycle photosynthesis heart digestion vaccine† vaccine-exit7† fever† outline-kidneys script-lungs volcano tides earthquake compost outline-rain outline-seed script-moon-phases script-river script-bees appb-butterfly appb-hurricane',
 process:'bill-to-law restaurant-order news-story election-count bank-loan clinical-trial podcast web-page school-lunch outline-courts outline-blood-donation outline-tax outline-newsroom outline-ambulance script-voting script-coffee-shop script-hospital-triage script-library',
 mixed:'paper-recycling† script-recycling-plastic† outline-bread† outline-food-chain† script-broadcast tpl-manufacturing†',unknown:''};
for(const [cls,ids] of Object.entries(A3))for(const w of ids.split(' ').filter(Boolean)){
 const id=w.replace('†',''),it=corpus.items.find(i=>i.id===id);
 assert(it&&it.cls===cls&&!!it.contested===w.endsWith('†'),`A.3: ${id} is in the corpus as ${cls}${w.endsWith('†')?', contested':''}: ${JSON.stringify(it&&{cls:it.cls,contested:it.contested})}`);}
const daggers=Object.values(A3).flatMap(v=>v.split(' ').filter(w=>w.endsWith('†')).map(w=>w.replace('†','')));
assert.deepEqual(corpus.items.filter(i=>i.contested).map(i=>i.id.replace(/^draft-/,'')).filter(id=>!daggers.includes(id)),[],"contested: only A.3's † verdicts and their drafted scripts");
for(const [src,n] of [['template',10],['exit-3 fixture',5],['kit',10],['P3 plan Appendix B title',10]] as const)assert.equal(count(x=>x.it.source===src),n,`A.3's ${src} items`);
assert.equal(corpus.items.find(i=>i.id==='kit-harness-evolution')?.cls,'process','the kit\'s harness-evolution is process (software)');
assert.equal(count(x=>x.it.source==='lesson-2026-10-20'),41,'all 41 dev lessons of the 20 Oct eval');
assert.equal(count(x=>x.it.source==='A.4'),19,'all 19 of A.4\'s traps');
// S6: the blind set's misses when it was scored on p3-G-lists, each at the blind labels' verdict (the same kind, text and
// class as its row in side-heldout.json, which is read, never scored here). The process topic shown the chip and the two
// machine topics without it are gated with the rest; the three mixed topics shown it are reported. No other blind topic
// is in the corpus under any source: every dev lesson's text (its own, or its fixture's) is compared with every blind
// text, in lower case with punctuation and spacing folded.
const BLIND_MISSES=['b12','b23','b26','b30','b31','b33'],blind=(JSON.parse(text('scripts/fixtures/lesson/side-heldout.json')) as {items:{id:string;kind:string;text:string;cls:string}[]}).items;
assert.deepEqual(corpus.items.filter(i=>i.source==='side-heldout.json').map(i=>i.id),BLIND_MISSES.map(b=>`blind-${b}`),"the blind set's 6 misses on p3-G-lists, under source side-heldout.json");
const fold=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),blindOf=new Map(blind.map(r=>[fold(r.text),r.id]));
assert.equal(blindOf.size,blind.length,'the blind texts are distinct once folded');
const copied=(xs:{it:Item;lesson:LessonInput}[])=>xs.filter(x=>blindOf.has(fold(x.lesson.text))).map(x=>`${x.it.id}=${blindOf.get(fold(x.lesson.text))}`);
assert.deepEqual(copied(lessons),BLIND_MISSES.map(b=>`blind-${b}=${b}`),'no other blind topic is in the corpus, under any source or id');
// Planted: another blind topic, retyped in capitals with its punctuation changed and filed under WS-G, is caught.
const other=blind.find(r=>!BLIND_MISSES.includes(r.id))!;
assert.deepEqual(copied([...lessons,{it:{id:'planted',cls:'unknown',source:'WS-G',reason:'planted'},lesson:{kind:'topic',text:` ${other.text.toUpperCase().replace(/[?.]/g,'')}!`}}]).slice(-1),[`planted=${other.id}`],'a blind topic copied in under another source is caught');
for(const b of BLIND_MISSES){const it=corpus.items.find(i=>i.id===`blind-${b}`)!,row=blind.find(r=>r.id===b)!;assert.deepEqual([it.kind,it.text,it.cls],[row.kind,row.text,row.cls],`blind-${b} is at the blind labels' verdict`);}
assert(corpus.items.every(i=>i.reason&&i.source&&(i.cls==='mechanism')===!!i.category&&(!i.category||(SIDE_CATEGORIES as readonly string[]).includes(i.category))),'every verdict has a reason, and a mechanism names its group');
assert.equal(new Set(corpus.items.map(i=>i.id)).size,corpus.items.length,'ids are unique');
ok();
// Category agreement and the reported misses (mixed, unknown, life and chemistry) are printed, not gated.
const mech=lessons.filter(x=>x.it.cls==='mechanism'),sameGroup=mech.filter(x=>lessonSide(x.lesson).category===x.it.category).length;
const sameClass=count(x=>lessonSide(x.lesson).cls===x.it.cls);

// ---- The lists.
const all=Object.entries(SIDE_LISTS).flatMap(([k,v])=>v.split(' ').map(w=>({k,w:w.replace('+','')})));
for(const [k,v] of Object.entries(SIDE_LISTS)){const ws=v.split(' ').map(w=>w.replace(/\+$/,''));assert.deepEqual(ws,[...ws].sort(),`${k} is sorted`);assert(v.split(' ').every(w=>(k[1]?/^[a-z]+(_[a-z]+)?\+?$/:/^[a-z]+(_[a-z]+)?$/).test(w)),`${k}: whole lower-case words, and "+" only on a group's verb`);}
const dup=all.filter((x,i)=>all.findIndex(y=>y.w===x.w)!==i);assert.deepEqual(dup,[],'each word is on one list');
for(const w of 'name recall monitor approve vote hire sell pay register publish order forecast warn prepare count'.split(' '))assert(SIDE_LISTS.h.split(' ').includes(w),`S2's human-only verb ${w}`);
assert.deepEqual(SIDE_LISTS.s.split(' '),'pass respond deliver test sort handle treat serve issue match report plan decide review'.split(' ').sort(),'S2\'s shared verbs, exactly');
assert.deepEqual(Object.keys(SIDE_LISTS).filter(k=>k.length>1),[...SIDE_CATEGORIES],'the 7 mechanism groups, in order');
assert.deepEqual([...SIDE_CATEGORIES],[...SCENE_CATEGORIES],'the groups are the events\' categories');
// Whole words, never a prefix (the probe's sign\w* matched "signals"), and no ending stripped into another list word:
// a noun takes only a plural, so "card", "cares", "caring" and "cared" are not "car", "staring" is not "star", "shipped"
// is not "ship", "fired" is not "fire", and "planes" is "plane", not the shared verb "plan" (the review of 22 Oct). Each
// case here put a line on the wrong side before that fix, or would under prefix matching.
const sideOf=(t:string)=>lessonSide({kind:'topic',text:t});
for(const t of ['How carpets are woven','How a planetarium plans its shows','How a library card is renewed','How a red card is shown','How a card trick works','Who cares for the elderly','How a caring home looks after residents','How staring contests work','How stares are read','How a parcel is shipped','How a worker gets fired'])
 assert.equal(sideOf(t).side,'diagram',`whole words only: ${t} -> ${JSON.stringify(sideOf(t))}`);
for(const [t,c] of [['How planes fly','machine'],['How planets form','space'],['How the kidneys clean blood','body'],['How hurricanes are tracked by satellites','weather'],['How volcanoes erupted in the past','earth'],['How batteries store electricity','machine'],['How volcanic eruptions happen','earth'],['How lenses bend light','machine'],['How bodies fight a fever','body'],['How breathing works','body'],['How evaporation dries a puddle','weather'],['How El Nino forms','weather'],['How the northern-lights glow','space']] as const)
 assert.equal(sideOf(t).category,c,`endings and names match: ${t} -> ${JSON.stringify(sideOf(t))}`);
// S2's two verb classes: a human-only verb keeps a line on the diagram side; a shared verb counts only with a person
// or an institution as its subject, or in the passive.
assert.equal(sideOf('How a volcano is monitored').side,'diagram');assert.equal(sideOf('How food passes through the gut').side,'scene');
assert.equal(sideOf('How blood delivers oxygen').side,'scene');
// S2's subject: the nearest listed noun before the shared verb. A person in a possessive (also "patients'") is not the
// subject, nor is a person after "of", "in", "inside" or "from" once a mechanism noun is the subject, however many words
// come between; with no listed noun before it, that person is the subject. A person after "of" or "inside" a
// mechanism is not weighed either; one after "in" or "from" is (it is often a place). A passive is a process unless a
// natural mechanism, not a machine, is the first listed noun after "by", even one named earlier. Each row asserts the
// class, so that loosening any one of these (the person-subject rule, the nearest noun, the possessive, the "of" reach,
// the agent, the be-verb) fails here, as each was shown to on 23 Oct.
for(const [t,cls] of [
 ['How the immune system of a patient responds to a virus','mechanism'],["How a patient's body responds to a new kidney",'mechanism'],["How a patient’s kidneys filter blood",'mechanism'],["How a pilot's ears pop on a plane",'mechanism'],
 ['How rocks are sorted by a river','mechanism'],['How a doctor treats a patient','process'],['How a patient is treated by a doctor','process'],['How rocks are sorted by a lab','process'],['How blood is tested','process'],
 ['How the council of a city decides','process'],['How a lab tests river water','process'],
 ['How a team of engineers tests a jet engine','process'],['How a group of engineers tests a jet engine','process'],['How a team of doctors tests blood for a virus','process'],['How a panel of doctors reviews a heart scan','process'],
 ['How a blood sample is tested by a machine','process'],['How a heart is tested by an ECG machine','process'],['How food is handled by the gut','mechanism'],
 ['How the immune system of an elderly patient responds to a virus','mechanism'],['How the lungs of a transplant patient respond to infection','mechanism'],['How the heart of a young patient responds to a new valve','mechanism'],
 ['How the brain of a sleeping patient responds to noise','mechanism'],['How the kidneys of a diabetic patient respond to insulin','mechanism'],
 ["How patients' immune systems respond to vaccines",'mechanism'],['How the patients’ immune systems respond to a vaccine','mechanism'],
 ['How river stones are sorted by the river','mechanism'],["How the sea's pebbles are sorted by the sea",'mechanism'],
 ['How white blood cells in a patient respond to an infection','mechanism'],['How the virus inside a patient responds to a drug','mechanism'],
 ['How an earthquake drill in a school works','mixed'],['How a nurse in a hospital tests blood','process'],['In a hospital, doctors test blood','process'],
 ['After the storm, engineers test the river and the soil','process'],['How the soil on a farm and its plants respond to rain','mechanism'],
 ['How rocks and soil from a river are sorted by a lab','process'],['How a river sorted the rocks in its bed','mechanism'],
] as const)assert.equal(sideOf(t).cls,cls,`S2's subject: ${t} -> ${JSON.stringify(sideOf(t))}`);
// A mixed cue (S1: a person-run chain of physical changes, or who eats whom) makes a process-weighted line mixed; with
// none it stays process. Both are on the diagram side, so only the class tells them apart, and S9's layout hint is for
// the process class.
for(const [t,cls] of [['How a factory recycles plastic bottles','mixed'],['How a council recycles glass','mixed'],['How a council collects rubbish','process']] as const)
 assert.equal(sideOf(t).cls,cls,`a mixed cue: ${t} -> ${JSON.stringify(sideOf(t))}`);
// A.1's nouns, each on its list: the people, institution and document nouns, then the 7 groups' nouns.
for(const w of 'courts councils banks newsrooms kitchens clinics schools brigades tickets ballots warnings'.split(' '))assert.equal(sideOf(`How ${w} work`).cls,'process',`A.1's ${w}`);
for(const [c,ws] of Object.entries({earth:'magma crust plate river tide',weather:'cloud storm pressure rain',space:'orbit Moon solar_wind',body:'heart valve lung kidney cell gut blood',life:'seed leaf bee root',machine:'turbine engine gear lock motor lens',chemistry:'reaction molecule yeast'}))
 for(const w of ws.split(' '))assert.equal(sideOf(`How the ${w.replace('_',' ')} works`).category,c,`A.1's ${w}`);
ok();

// ---- The restated constants, outlines and scripts, and determinism.
assert.equal(SIDE_MAX_LINES,LESSON_DRAFT.maxLines,'40 lines, as LESSON_DRAFT.maxLines');
const body=['The heart pumps blood','the lungs take in air','valves close'];
for(const sep of ['\n','\r\n','\r','\n\n  \n']){const t=`  ${body.join(sep)}  \n`;assert.deepEqual(lessonLines(t),body,`lessonLines over ${JSON.stringify(sep)}`);assert.equal(lessonSide({kind:'outline',text:t}).side,'scene',`the router reads the same lines over ${JSON.stringify(sep)}`);}
// Only the first 40 lines count: 40 process lines, then mechanism lines, stay on the diagram side.
const long=[...Array(40).fill('A nurse checks the patient'),...Array(60).fill('The heart pumps blood')].join('\n');
assert.equal(lessonSide({kind:'script',text:long}).side,'diagram','lines after the 40th are not read');
// An outline needs 2 decided lines and a 2/3 majority.
assert.equal(lessonSide({kind:'outline',text:'Volcanoes\nnotes for Monday\nbring a pencil'}).cls,'unknown','one decided line is not enough');
assert.equal(lessonSide({kind:'outline',text:'The heart pumps blood\nThe lungs take in air\nA nurse checks the patient'}).side,'scene','2 of 3 is a 2/3 majority');
assert.equal(lessonSide({kind:'outline',text:'The heart pumps blood\nA nurse checks the patient\nA doctor reads the chart'}).side,'diagram','1 of 3 is not');
// The chip reads lessonGroup: a group exactly when the class is mechanism, and the same group lessonSide gives.
for(const {it,lesson} of lessons){const r=lessonSide(lesson),g=lessonGroup(lesson);assert(g===r.category&&!!g===(r.cls==='mechanism')&&(r.side==='scene')===!!g,`lessonGroup: ${it.id} -> ${g} beside ${JSON.stringify(r)}`);}
const sample=lessons.filter((_,i)=>i%9===0).map(x=>x.lesson),first=sample.map(l=>JSON.stringify(lessonSide(l)));
for(let run=0;run<1000;run++){const i=run%sample.length;assert.equal(JSON.stringify(lessonSide(sample[i])),first[i],'1,000 repeat runs give one answer');}
ok();

// ---- Imports: no model code, no resolve-icon.ts, and no Worker module.
const files=(dir:string):string[]=>readdirSync(dir).flatMap(f=>{const p=path.join(dir,f);return statSync(p).isDirectory()?files(p):/\.(ts|tsx|mjs)$/.test(f)?[p]:[];});
const meta=await build({entryPoints:['components/studio/lesson-side-chip.tsx'],bundle:true,write:false,metafile:true,format:'esm',jsx:'automatic',logLevel:'silent',
 plugins:[{name:'outside',setup(b){b.onResolve({filter:/^(react|react\/jsx-runtime|@\/lib\/studio\/templates)$/},a=>({path:a.path,external:true}));b.onResolve({filter:/^@\//},a=>({path:path.resolve(a.path.slice(2)+(a.path.startsWith('@/components')?'.tsx':'.ts'))}));}}]});
const inputs=Object.keys(meta.metafile.inputs).map(f=>path.relative(process.cwd(),path.resolve(f)));
assert.deepEqual(inputs.sort(),['components/studio/lesson-side-chip.tsx','lib/architecture/lesson-side.ts'],`the chip's chunk holds the chip and the router only: ${inputs.join(', ')}`);
assert(!/^import (?!type )/m.test(text('lib/architecture/lesson-side.ts')),'lesson-side.ts imports types only');
const importers=[...files('app'),...files('lib'),...files('components')].filter(f=>/(from |import\()['"][^'"]*lesson-side(-chip)?(\.tsx?)?['"]/.test(text(f))&&!f.endsWith('lesson-side.ts')&&!f.endsWith('lesson-side-chip.tsx'));
assert.deepEqual(importers,['components/studio/studio-tab.tsx'],`only the studio tab imports the chip, and nothing else imports the router: ${importers.join(', ')}`);
const tab=text('components/studio/studio-tab.tsx');
assert.match(tab,/const LessonSideChip=lazy<[^\n]*>\(\(\)=>import\.meta\.env\.SSR\?Promise\.resolve\(\{default:\(\)=>null\}\):import\('@\/components\/studio\/lesson-side-chip'\)\);/,'the studio tab loads the chip lazily, behind the SSR guard');
assert(!/^import [^\n]*lesson-side/m.test(tab),'and never imports it statically');
for(const f of ['lib/architecture/claude.ts','lib/architecture/provider.ts','lib/ir/resolve-icon.ts'])assert(!inputs.includes(f),`no ${f}`);
ok();

// ---- The size cap (A.2): the chip and the router, minified and gzipped as one lazy chunk, at most 2.5 KiB. The production
// chunk carries a little more than esbuild's bundle: the bundler's runtime and framework imports and the import()
// preload wrapper (2,546 B built against 2,495 B here on 23 Oct, 51 B; 2,533 B against 2,481 B at lists2, 52 B). So this
// gates esbuild's bundle 60 B under the line. Nothing on this branch gates the built chunk itself: the integrator
// measures it (zlib level 6, as check-startup measures) at each merge until WS-E's ledger line for G's chunk lands.
const sized=async(entry:string,external:RegExp)=>{const out=await build({entryPoints:[entry],bundle:true,write:false,minify:true,format:'esm',jsx:'automatic',logLevel:'silent',
 plugins:[{name:'outside',setup(b){b.onResolve({filter:external},a=>({path:a.path,external:true}));b.onResolve({filter:/^@\//},a=>({path:path.resolve(a.path.slice(2)+(a.path.startsWith('@/components')?'.tsx':'.ts'))}));}}]});
 return gzipSync(out.outputFiles[0].contents,{level:6}).length;};
const chunk=await sized('components/studio/lesson-side-chip.tsx',/^(react|react\/jsx-runtime|@\/lib\/studio\/templates)$/),router=await sized('lib/architecture/lesson-side.ts',/^$/);
const CAP=2560,MARGIN=60;
assert(chunk<=CAP-MARGIN,`the chip and the router: ${chunk} B gzip, over 2.5 KiB less a ${MARGIN} B margin for the production bundle`);
ok();

// ---- SCENE_EVENTS (S5): 21 closed events, each at most 21 characters, and a Worker at most 300 B larger.
assert.equal(SCENE_EVENTS.length,21);assert.equal(new Set(SCENE_EVENTS).size,21);
assert.deepEqual([...SCENE_EVENTS],SCENE_CATEGORIES.flatMap(c=>SCENE_STAGES.map(s=>`scene-${c}-${s}`)),'scene-<category>-<shown|steps|left>');
assert(SCENE_EVENTS.every(e=>e.length<=21&&isEvent(e)&&(EVENTS as readonly string[]).includes(e)),'each at most 21 characters, and in EVENTS');
assert.equal(Math.max(...EVENTS.map(e=>e.length)),21,'no event is longer than kit-composer-linkedin');
for(const e of ['scene-volcano-shown','scene-body-drawn','scene-body-shown ','How a volcano erupts'])assert(!isEvent(e),`closed: ${e}`);
const referrals=text('lib/studio/referrals.ts'),before=referrals.replace(/\/\*\* Scene demand[\s\S]*?(?=export const EVENTS)/,'').replace(',...SCENE_EVENTS','');
assert(before.length<referrals.length-400&&!before.includes('SCENE'),'the events code without SCENE_EVENTS, for the measure');
const minified=async(s:string)=>(await transform(s,{loader:'ts',minify:true})).code.length,grew=await minified(referrals)-await minified(before);
assert(grew>0&&grew<=300,`isEvent's module grows by ${grew} B raw, over 0.3 KB`);
// The chip sends only what track() takes: the page's closed FunnelEvent list.
const chip=text('components/studio/lesson-side-chip.tsx');
assert.deepEqual([...chip.matchAll(/track\(`([^`]*)`\)/g)].map(m=>m[1]).sort(),['scene-${g}-shown','scene-${group}-steps','scene-${s}-left'].sort(),'the chip posts only scene-<group>-<stage>');
ok();

// ---- S3 and S4: what the tab sends and shows is unchanged; the chip says S4's copy and nothing about later.
for(const line of ['type TabDraft=Draft&{lesson?:{kind:LessonKind;text:string}};','placeholder="How a vaccine trains the immune system"',"'Draw it · 1 credit'",'lesson?{lesson:{kind:lessonKind,text:lessonText}}',"body:JSON.stringify({...payload,requestId:pendingGeneration.current.requestId})"])
 assert(tab.includes(line),`S3: the studio tab still has ${line}`);
assert.match(tab,/<LessonSideChip kind=\{lessonKind\} text=\{lessonText\} busy=\{busy\} track=\{track\}\/>/,'the chip is given the lesson to read, the busy flag and the counter, and nothing to change');
// The mount sits in the lesson block, between the editor and the tab's own hint.
const block=tab.slice(tab.indexOf("{view==='lesson'&&me?.explain&&"),tab.indexOf('<p className="source-hint">A topic of three words'));
assert(block.length>0&&block.includes('<LessonSideChip '),'the chip is mounted inside the lesson block, under the editor');
// S4's copy, read from what the chip renders, not from its source text: the chip bundled with a stand-in React (no
// effect runs, and useState returns the link given), then called as a function. Its text is every string it renders;
// its attributes are every other prop it sets, as tag.name=value.
const S4='How-it-works topic: this draws its steps as cards, not a picture of the thing.';
async function chipOf(source:string){
 const out=await build({stdin:{contents:source,loader:'tsx',resolveDir:path.resolve('components/studio'),sourcefile:'lesson-side-chip.tsx'},bundle:true,write:false,format:'esm',jsx:'automatic',logLevel:'silent',
  plugins:[{name:'stand-in',setup(b){
   b.onResolve({filter:/^react(\/jsx-runtime)?$/},a=>({path:a.path,namespace:'stand-in'}));
   b.onResolve({filter:/^@\/lib\/studio\/templates$/},a=>({path:a.path,external:true}));
   b.onResolve({filter:/^@\//},a=>({path:path.resolve(a.path.slice(2)+(a.path.startsWith('@/components')?'.tsx':'.ts'))}));
   b.onLoad({filter:/.*/,namespace:'stand-in'},a=>({loader:'js',contents:a.path==='react'?'export const useEffect=()=>{},useRef=v=>({current:v}),useState=()=>[globalThis.chipLink,()=>{}],createElement=(type,props,...children)=>({type,props:{...props,children}});':'export const jsx=(type,props)=>({type,props}),jsxs=jsx;'}));}}]});
 return (await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)).default as (p:object)=>{type:string;props:Record<string,unknown>}|undefined|null|false;
}
type Shown={root:unknown;text:string;attrs:string[]};
function rendered(chip:Awaited<ReturnType<typeof chipOf>>,lesson:LessonInput,busy:boolean,link?:{id:string;href:string}):Shown{
 (globalThis as {chipLink?:unknown}).chipLink=link&&{...link,text:lesson.text};
 const root=chip({...lesson,busy,track:()=>{}}),attrs:string[]=[];
 const say=(n:unknown):string=>{
  if(typeof n==='string'||typeof n==='number')return String(n);
  if(Array.isArray(n))return n.map(say).join('');
  if(!n||typeof n!=='object')return '';
  const {type,props={}}=n as {type?:string;props?:Record<string,unknown>};
  for(const [k,v] of Object.entries(props))if(k!=='children'&&v!==undefined&&v!==null&&v!==false)attrs.push(`${type}.${k}=${typeof v==='string'?v:JSON.stringify(v)}`);
  return say(props.children);
 };
 return {root,text:say(root),attrs};
}
/** One topic of each group (S2's closed list), each routed to its group. */
const GROUP_TOPICS:Record<string,string>={earth:'How a volcano erupts',weather:'How a hurricane forms',space:'How the Moon orbits the Earth',body:'How the heart pumps blood',life:'How bees make honey',machine:'How a jet engine works',chemistry:'How yeast makes bread rise'};
assert.deepEqual(Object.keys(GROUP_TOPICS),[...SIDE_CATEGORIES],'a copy topic for each group');
for(const [g,t] of Object.entries(GROUP_TOPICS))assert.equal(lessonGroup({kind:'topic',text:t}),g,`the copy topic ${t} is in ${g}`);
const LINK={id:'water-cycle',href:'/?template=water-cycle'};
/** What is wrong with a chip's copy, or ''. Each group's topic is rendered as a topic, a two-line outline and a two-line
 *  script, idle and busy, with and without a matching template: each time the chip is one status paragraph that says
 *  S4's sentence and nothing else, plus "Open the <name> template" when a template matches, and sets no other prop
 *  (no title, aria-* or alt text). No word anywhere looks forward or calls a topic unsuitable. Process, mixed and
 *  unknown lessons, in each form, get no chip. */
async function copyProblem(source:string){
 const chip=await chipOf(source),said:string[]=[];
 for(const [g,t] of Object.entries(GROUP_TOPICS))for(const kind of ['topic','outline','script'] as const)for(const busy of [false,true])for(const link of [undefined,LINK]){
  const lesson={kind,text:kind==='topic'?t:`${t}\n${t}`},r=rendered(chip,lesson,busy,link),at=`${g} ${kind}${busy?' while drawing':''}${link?' with a template':''}`;
  if((r.root as {type?:string})?.type!=='p')return `${at}: the chip is not a paragraph: ${JSON.stringify(r.root)}`;
  const want=link?`${S4} Open the water cycle template`:S4,attrs=['p.className=source-hint','p.role=status',...link?[`a.href=${link.href}`]:[]];
  if(r.text!==want)return `${at}: the chip says ${JSON.stringify(r.text)}`;
  if(JSON.stringify(r.attrs)!==JSON.stringify(attrs))return `${at}: the chip sets ${JSON.stringify(r.attrs)}`;
  said.push(r.text,...r.attrs);
 }
 const words=said.join(' ').match(/scene|coming|soon|later|unsuitable|not suit|can.?t|cannot|sorry/i);if(words)return `a forward-looking or unsuitable word: ${words[0]}`;
 for(const t of ['How a bill becomes a law','How paper is recycled','Hello there'])for(const kind of ['topic','outline'] as const)for(const busy of [false,true]){
  const r=rendered(chip,{kind,text:kind==='topic'?t:`${t}\n${t}`},busy,LINK);if(r.root)return `a ${lessonSide({kind:'topic',text:t}).cls} lesson gets a chip (${kind}${busy?', drawing':''}): ${r.text}`;}
 return '';
}
const problem=await copyProblem(chip);assert.equal(problem,'',`S4's copy, exactly, and the link's: ${problem}`);
// Planted controls: a forward-looking note after S4's sentence, one inside the link, a topic called unsuitable, and
// the notes most likely to arrive: one for a single group (Q33's "a dated plan for that category"), one only while a
// draw runs, one only for outlines and scripts, and one in an attribute.
const sentence=`'${S4}',`;
for(const [what,planted] of [
 ['a note after the sentence',chip.replace('not a picture of the thing.','not a picture of the thing. Scenes are coming soon.')],
 ['a note in the link',chip.replace("' template')","' template, until scenes come')")],
 ['"unsuitable"',chip.replace(S4,'How-it-works topic: unsuitable for a diagram.')],
 ['a note for the body group only',chip.replace(sentence,`${sentence}group==='body'&&' Body scenes are coming in January.',`)],
 ['"unsuitable" for the space group only',chip.replace(sentence,`${sentence}group==='space'&&' This topic is unsuitable for a diagram.',`)],
 ['a note while drawing only',chip.replace(sentence,`${sentence}busy&&' Scenes are coming soon.',`)],
 ['a note for outlines and scripts only',chip.replace(sentence,`${sentence}kind!=='topic'&&' Scenes are coming soon.',`)],
 ['a note in a title',chip.replace("{className:'source-hint',role:'status'}","{className:'source-hint',role:'status',title:'Scenes are coming soon'}")],
 ['a body-only note in an aria-label',chip.replace("{className:'source-hint',role:'status'}","{className:'source-hint',role:'status','aria-label':group==='body'?'Body scenes are coming':undefined}")],
] as const){
 assert.notEqual(planted,chip,`the planted copy (${what}) changed the chip`);assert.notEqual(await copyProblem(planted),'',`a chip with ${what} fails the copy check`);}
ok();

const groups=Object.fromEntries(SIDE_CATEGORIES.map(c=>[c,count(x=>x.it.category===c)]));
console.log(`PASS: lesson side: ${checks} checks; planted controls caught (a process topic moved to the scene side, "hospital" moved into the body group, a blind topic retyped under another source, and nine planted chip notes); the chip's copy read in ${Object.keys(GROUP_TOPICS).length*12} renders. S6 dev gate on ${lessons.length} items: 0 of ${processes} process items shown the chip, 0 of ${named} named-group items without it, ${traps} traps at their verdicts; the blind set's ${BLIND_MISSES.length} misses at its verdicts. Side agreement ${lessons.length-fails.length-reported.length}/${lessons.length}, class ${sameClass}/${lessons.length}, group ${sameGroup}/${mech.length} (${Object.entries(groups).map(([c,n])=>`${c} ${n}`).join(', ')}). Reported, not gated: ${reported.length?reported.join('; '):'none'}. Lists: ${all.length} words. Chip and router: ${chunk} B gzip by esbuild (router alone ${router} B), at most ${CAP-MARGIN} (2.5 KiB less ${MARGIN} B for the production bundle). SCENE_EVENTS: 21, the Worker's events module +${grew} B raw.`);
if(verbose)for(const {it,lesson} of lessons){const r=lessonSide(lesson);console.log(`${(r.side==='scene')===(it.cls==='mechanism')?'    ':'MISS'} ${it.id}: ${it.cls}/${it.category??''} -> ${r.cls}/${r.category??''} [${r.cues.join(' ')}]`);}
