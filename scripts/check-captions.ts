// Captions and the narrated schedule (docs/strategy/p3-explain-anything-plan.md 3.7, WS-D step 9; D12, D17; split plan S20).
// Run: node --import tsx scripts/check-captions.ts
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {goldenInputs,goldenInputsV2} from './check-render-golden.ts';
import {parseProject,type Project} from '../lib/studio/project.ts';
import {playerConfig} from '../lib/studio/story-player.ts';
import {STORY_TIMING,narrationDwell,scheduleInput,stepPlan,storySchedule} from '../lib/studio/story-schedule.ts';
import {CAPTION_MIN_SPEED,captionCues,captionProblem,narratedProject,parseSubs,stamp,toSrt,toVtt,type Cue} from '../lib/studio/captions.ts';
import {frameAt,frameCount,timeline} from '../lib/studio/video-layout.ts';
// The kit's own subtitles, read only here, to show the port keeps its semantics (the app never imports the kit).
import {parseSubs as kitParse,stamp as kitStamp} from '../marketing/explainers/tools/subs.mjs';

let checks=0;const ok=(v:unknown,msg:string)=>{assert.ok(v,msg);checks++;};const eq=(a:unknown,b:unknown,msg:string)=>{assert.deepEqual(a,b,msg);checks++;};
const FPS=30;

// The projects: the 24 golden inputs, P2's version-2 fixtures, the stepDwell fixture, D's narrated fixtures and, once
// WS-F lands them, the templates (public/templates/*.archie.json).
const file=(f:string)=>({name:f.split('/').pop()!,p:parseProject(readFileSync(f,'utf8'))});
const dir=(d:string)=>existsSync(d)?readdirSync(d).filter(n=>n.endsWith('.archie.json')).sort().map(n=>file(`${d}/${n}`)):[];
const plain=[...goldenInputs(),...goldenInputsV2()].map(({name,p})=>({name,p}));
const narrated=[file('scripts/fixtures/projects/narrated-stepdwell.v2.archie.json'),...dir('scripts/fixtures/captions')];
const templates=dir('public/templates');
const all=[...plain,...narrated,...templates];
ok(plain.length===26&&narrated.length>=2,`${plain.length} golden and version-2 inputs, ${narrated.length} narrated fixtures`);

// stepPlan is null for every project that narrates nothing, so playerConfig (the golden 'player' variant) is today's.
for(const {name,p} of plain){
 eq(stepPlan(p),null,`${name}: no narration, no plan`);
 for(const mode of ['compose','story','flow'] as const)ok(!('steps' in playerConfig(p,mode))&&!('safe' in playerConfig(p,mode)),`${name}: the ${mode} config has no steps and no safe box`);
 ok(!('steps' in scheduleInput(p)),`${name}: the schedule input has no steps`);
}
for(const {name,p} of narrated){
 const plan=stepPlan(p);ok(plan&&plan.length>0,`${name} narrates`);
 eq(playerConfig(p).steps,plan,`${name}: playerConfig carries the plan`);
 ok(!('stepDwell' in playerConfig(p)),`${name}: the page config does not repeat stepDwell`);
}
// A narrated export (D11: its 9:16 words inside the text-safe box) is one asking for captions or carrying a P3 field.
// No golden input and no P2 version-2 fixture (cs_ shapes, subject general, rep) is one; each P3 field alone makes one.
for(const {name,p} of plain)eq(narratedProject(p),false,`${name}: not narrated, so its video export is today's`);
for(const {name,p} of narrated)eq(narratedProject(p),true,`${name}: narrated`);
{
 const q=plain[0].p,a=q.architecture,e0=a.edges[0],f0=a.flows[0];
 const field:[string,Project,boolean][]=[['a view',{...q,architecture:{...a,view:{kind:'process'}}},true],['carries=',{...q,architecture:{...a,edges:[{...e0,carries:'water'},...a.edges.slice(1)]}},true],
  ['an edge say=',{...q,architecture:{...a,edges:[{...e0,say:'Hello.'},...a.edges.slice(1)]}},true],['a flow say=',{...q,architecture:{...a,flows:[{...f0,say:'Hello.'},...a.flows.slice(1)]}},true],
  ['a stepDwell',{...q,presentation:{...q.presentation,stepDwell:{[f0.id]:{'^start':5}}}},true],['a dwell of 8 s',{...q,presentation:{...q.presentation,dwell:{[a.nodes[0].id]:8}}},true],
  ['a dwell of 7 s',{...q,presentation:{...q.presentation,dwell:{[a.nodes[0].id]:7}}},false],['subject general',{...q,architecture:{...a,subject:'general'}},false]];
 for(const [what,x,want] of field)eq(narratedProject(x),want,`${what} ${want?'makes':'does not make'} a narrated export`);
}
// The light schedule input (no layout) gives the player config's schedule exactly.
for(const {name,p} of all)eq(storySchedule(scheduleInput(p)),storySchedule(playerConfig(p,'story')),`${name}: scheduleInput schedules as playerConfig does`);

// D17's rules, on the fixtures and on hand-made cases.
eq(narrationDwell('',3.5),3.5,'no words: the node dwell');
eq(narrationDwell('one two three four five six seven eight nine',3.5),4,'9 words read in 3.6 s, rounded up to 4');
eq(narrationDwell('a '.repeat(10),3.5),4,'10 words: 4 s');
eq(narrationDwell('a '.repeat(11),3.5),4.5,'11 words: 4.4 s rounded up to 4.5');
eq(narrationDwell('short',12),12,'a long node dwell stays');
eq(narrationDwell('a '.repeat(80),3.5),20,'capped at 20 s');
{
 const base=narrated.find(n=>n.name==='narrated-say.v2.archie.json')!.p;
 const flow=base.architecture.flows.find(f=>f.id===base.flowId)!,plan=stepPlan(base)!;
 eq(plan.map(s=>[s.node,s.edge]),[[flow.edgeIds.length?base.architecture.edges.find(e=>e.id===flow.edgeIds[0])!.source:'',null],...flow.edgeIds.map(id=>[base.architecture.edges.find(e=>e.id===id)!.target,id])],'the plan walks the played tour');
 eq(plan[0].text,flow.say,'the first step says the flow\'s say');
 const quiet=plan.find(s=>s.text===undefined)!;ok(quiet&&quiet.dwell===(base.presentation.dwell[quiet.node]||3.5),'a step with no say keeps its node dwell and no text');
 const long=plan.find(s=>s.text&&narrationDwell(s.text,base.presentation.dwell[s.node]||3.5)>(base.presentation.dwell[s.node]||3.5))!;
 ok(long&&long.dwell===narrationDwell(long.text!,base.presentation.dwell[long.node]||3.5),'a long say lengthens its step');
 const timed={...base,presentation:{...base.presentation,stepDwell:{[flow.id]:{[long.edge??'^start']:5}}}};
 eq(stepPlan(timed)!.find(s=>s.edge===long.edge)!.dwell,5,'a stepDwell beats the narration\'s reading time');
 const blank:Project={...base,architecture:{...base.architecture,flows:base.architecture.flows.map(f=>({...f,say:f.id===flow.id?'   ':f.say})),edges:base.architecture.edges.map(e=>{const {say:_,...rest}=e;void _;return rest;})},presentation:{...base.presentation,stepDwell:undefined}};
 eq(stepPlan(blank),null,'a blank say narrates nothing');
 const elsewhere:Project={...blank,architecture:{...blank.architecture,flows:blank.architecture.flows.map(f=>f.id===flow.id?{...f,say:undefined}:{...f,say:'Another story.'})}};
 eq(stepPlan(elsewhere),null,'another flow\'s say does not narrate this one');
}

// Text is the source string: the step's say, else its description, else its label, whitespace collapsed. Worked out
// here from the project, not from the schedule.
function sourceTexts(p:Project):string[]{
 const a=p.architecture,flow=a.flows.find(f=>f.id===p.flowId),edges=new Map(a.edges.map(e=>[e.id,e])),nodes=new Map(a.nodes.map(n=>[n.id,n]));
 const tour=(flow?.edgeIds||[]).map(id=>edges.get(id)!).filter(Boolean);
 const steps:[string,string|undefined][]=tour.length?[[tour[0].source,flow?.say],...tour.map(e=>[e.target,e.say] as [string,string|undefined])]:a.nodes.length===1?[[a.nodes[0].id,undefined]]:[];
 return steps.map(([id,say])=>(say?.trim()?say:nodes.get(id)!.description||nodes.get(id)!.label).replace(/\s+/g,' ').trim());
}
for(const {name,p} of all)eq(captionCues(p).map(c=>c.text),sourceTexts(p),`${name}: each cue's text is its step's source string`);

/** The frame index each cue edge lands in, from frameAt (video-layout.ts) and the player's own times, and how far that
 *  is from the cue's own frame: the first frame at or after its start, and the last frame before its end. */
function frameErrors(p:Project,speed:number,cues:Cue[]){
 const {steps,total}=storySchedule(scheduleInput(p)),line=timeline(total/speed),frames=frameCount(line.total,FPS);
 const player=(i:number)=>frameAt(i,FPS,line).storyTime*speed,story=line.segments.find(s=>s.kind==='story');
 const out:{step:number;start:number;end:number}[]=[];
 steps.forEach((s,i)=>{
  const typing=s.start+STORY_TIMING.typing,gone=i===steps.length-1?total:s.read+STORY_TIMING.fadeOut;
  let first=-1,lastIn=-1;for(let f=0;f<frames;f++){const t=player(f),inStory=!!story&&f/FPS>=story.start-1e-9&&f/FPS<story.end-1e-9;if(inStory&&first<0&&t>=typing-1e-9)first=f;if(inStory&&t>=typing-1e-9&&t<gone-1e-9)lastIn=f;}
  const c=cues[i];out.push({step:i,start:first-Math.ceil(c.start*FPS-1e-6),end:lastIn-(Math.ceil(c.end*FPS-1e-6)-1)});
 });
 return out;
}
let edges=0,worst=0;
const speeds=[1,1.5,CAPTION_MIN_SPEED];
for(const {name,p} of all)for(const speed of speeds){
 const cues=captionCues(p,{speed}),errs=frameErrors(p,speed,cues);
 eq(cues.length,storySchedule(scheduleInput(p)).steps.length,`${name} at ${speed}×: one cue per step`);
 for(const e of errs){ok(Math.abs(e.start)<=1&&Math.abs(e.end)<=1,`${name} at ${speed}×: step ${e.step}'s cue is within 1 frame of the frames that show it (start ${e.start}, end ${e.end})`);worst=Math.max(worst,Math.abs(e.start),Math.abs(e.end));edges+=2;}
 cues.forEach((c,i)=>{ok(c.end>c.start,`${name}: cue ${i} has length`);if(i)ok(c.start>=cues[i-1].end-1e-9,`${name}: cue ${i} starts after cue ${i-1} ends`);});
}
// Planted: a cue moved 2 frames late fails the same rule.
{
 const {name,p}=narrated[0],cues=captionCues(p),late=cues.map((c,i)=>i===1?{...c,start:c.start+2/FPS}:c),errs=frameErrors(p,p.speed||1,late);
 ok(errs.some(e=>Math.abs(e.start)>1),`planted: ${name}'s second cue moved 2 frames late is caught (start off by ${errs[1].start} frames)`);
}
// The first typed character lands within 1/(capRate × speed) of the cue start, capRate ≥ 55 (story-player.ts compose()):
// inside one frame at the captions' minimum speed, which every speed the studio offers either meets or is refused at.
ok(1/(55*CAPTION_MIN_SPEED)<=1/FPS,`at ${CAPTION_MIN_SPEED}× the first character is within one ${FPS} fps frame`);
ok(CAPTION_MIN_SPEED>=.6,'the captions\' minimum speed is at least 0.6 (3.7)');
const offered=(readFileSync('components/studio/canvas-settings.tsx','utf8').match(/\[([\d.,\s]+)\]\.map\(speed=>/)?.[1]??'').split(',').map(Number).filter(n=>n>0);
ok(offered.length>=3,`the studio's speed control offers ${offered.join(', ')}`);
const sample=plain[0].p;
for(const speed of offered)eq(captionProblem({...sample,speed}),speed<CAPTION_MIN_SPEED?'Captions need a story speed of 1× or faster.':null,`at ${speed}× captions are ${speed<CAPTION_MIN_SPEED?'refused':'allowed'}`);
eq(captionProblem({...sample,presentation:{...sample.presentation,popups:false}}),'Captions need component pop-ups on.','captions need pop-ups (D12)');
// Cues follow the project's speed and the title card's length.
{const p=narrated[0].p,at2=captionCues({...p,speed:2}),at1=captionCues({...p,speed:1}),own=captionCues(p,{speed:p.speed});
 eq(captionCues(p),own,'the default speed is the project\'s');
 ok(Math.abs((at2[1].start-2.5)*2-(at1[1].start-2.5))<1e-9,'cue times divide by the speed');
 ok(Math.abs(captionCues(p,{title:4})[0].start-captionCues(p)[0].start-1.5)<1e-9,'cues move with the title card');}

// SRT and VTT: the format, the round trip through parseSubs, special characters, and the kit's own reader.
const strange:Cue[]=[{index:0,start:0,end:1.2345,text:'Plain words.'},{index:1,start:61.0005,end:3599.9994,text:'Salt & pepper < 3 --> 4 > 2 "quoted" \'single\''},
 {index:2,start:3600,end:3725.5,text:'Café, naïve, 漢字, हिन्दी, 🌋 and &amp; written out'},{index:3,start:7322.25,end:7330,text:'-->'}];
const round=(a:Cue[],b:Cue[],label:string)=>{eq(b.length,a.length,`${label}: as many cues`);a.forEach((c,i)=>{eq([b[i].index,b[i].text],[c.index,c.text],`${label}: cue ${i} index and text`);ok(Math.abs(b[i].start-c.start)<=5e-4+1e-9&&Math.abs(b[i].end-c.end)<=5e-4+1e-9,`${label}: cue ${i} times to the millisecond`);});};
let rounds=0;
for(const [name,cues] of [['special characters',strange] as const,...all.map(({name,p})=>[name,captionCues(p)] as const)]){
 const srt=toSrt(cues),vtt=toVtt(cues);
 round(cues,parseSubs(srt),`${name} SRT`);round(cues,parseSubs(vtt),`${name} VTT`);rounds+=2;
 ok(vtt.startsWith('WEBVTT\n\n'),`${name}: the VTT opens with WEBVTT and a blank line`);
 const vttText=vtt.split('\n\n').slice(1).map(b=>b.split('\n').slice(2).join('\n'));
 ok(vttText.every(t=>!/<|-->|&(?!amp;|lt;|gt;)/.test(t)),`${name}: no raw <, --> or & in the VTT's text`);
 // The kit reads the same times and, from the SRT, the same text.
 const kit=kitParse(srt) as {a:number;b:number;text:string}[];
 eq(kit.map(k=>[k.a,k.b,k.text]),parseSubs(srt).map(c=>[c.start,c.end,c.text]),`${name}: the kit's parseSubs reads our SRT as we do`);
 eq((kitParse(vtt) as {a:number;b:number}[]).map(k=>[k.a,k.b]),parseSubs(vtt).map(c=>[c.start,c.end]),`${name}: the kit's parseSubs reads our VTT's times as we do`);
}
for(const t of [0,.0004,.0005,.9996,59.9995,61.0005,3599.9994,3600,7322.25,86399.999])for(const sep of [',','.'] as const)eq(stamp(t,sep),kitStamp(t,sep),`stamp(${t}) as the kit stamps it`);
eq(stamp(-1,','),'00:00:00,000','a negative time stamps as zero');
eq(parseSubs('WEBVTT\n\nintro\n00:01.000 --> 00:02.500 align:start\nNo hours &lt;here&gt;\n'),[{index:0,start:1,end:2.5,text:'No hours <here>'}],'a VTT cue with a name, no hours and settings');
eq(parseSubs('1\r\n00:00:01,000 --> 00:00:02,000\r\nWindows line ends\r\n'),[{index:0,start:1,end:2,text:'Windows line ends'}],'CRLF SRT');

console.log(`captions: ${checks} checks passed: ${all.length} projects (${plain.length} un-narrated, whose plan is null and whose config is today's; ${narrated.length} narrated; ${templates.length} templates), ${edges} cue edges at ${speeds.join(', ')}× within 1 frame of the frames that show them (worst ${worst}), a cue planted 2 frames late caught, ${rounds} SRT and VTT round trips, and the kit's stamp and parseSubs agreeing.`);
