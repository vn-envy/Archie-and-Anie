import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import '../lib/art/default.ts';
import {DRAFTS_DIR,DRAFTS_OUT,REVIEWS_DIR,readJson,reviewSchema,type ShapeReview} from './lib/authoring.ts';
import {RASTER_GATES,gating,libraryLabels,libraryRasters,nearest,statusLine,type RasterGate,type SidecarText} from './lib/gates-raster.ts';
import {FRAME,rasterArt} from './lib/raster.ts';
import {nodeSha256} from './lib/shape-hash.ts';
import {issuesByGate,junctions,roundTag,runGates,type GateIssue} from './shape-draft.ts';
import {artFor} from '../lib/art/source.ts';
import type {IconId} from '../lib/architecture/icon-catalog.ts';
import {compileReport,compileShape} from '../lib/shapes/compile.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES} from '../lib/shapes/registry.ts';
import {parseShapeSpec} from '../lib/shapes/spec.ts';
import {validateShape} from '../lib/shapes/validate.ts';
import {ART_STATES,type ArtState,type IconArt,type ShapeSpec} from '../lib/shapes/types.ts';

/** The owner's contact sheet for the kit shapes (docs/strategy/p2-explain-foundation-plan.md, WS-C step 7, and the
 *  exit-3 sign-off): every current registry shape in all 6 states at 24, 32 and 64 px, each beside its 3 nearest
 *  library icons from its own catalogue group, plus a 128 px view and the motion. It reads the registry (so it shows
 *  exactly the ids that ship) and library art through the art seam.
 *  P3 adds the views of D33 step 4 (docs/strategy/p3-explain-anything-plan.md): a 256 px still, every junction (a part
 *  on its host, two solids that meet, an open line end) at 4x and 8x of the 128 px view in light and dark, and the
 *  round before this one beside it when the shape's review record and that round's art (outputs/p3-drafts/) are there.
 *  With --drafts <batch> it shows the drafts in assets/shapes/drafts/<batch>/ instead, beside their 3 nearest
 *  neighbours by G8; the hand-written NEIGHBOURS table is for the six P2 shapes only.
 *  With --batch <N> (1-7, P or R) it is the owner's batch sheet of WS-Bb step 5, outputs/p3-review/batch-<N>.html: the
 *  drafts of assets/shapes/drafts/<N>/ as --drafts shows them, plus each shape's gate readouts (every gate the tree
 *  has, G6, G8 and the motif check marked report-only until thresholds.json gates them), its allowlisted floats with
 *  their reasons (assets/shapes/floats.json, once WS-Ba lands it), its name-it result and a stuck mark from its review
 *  record. Batch P is the Person v2 preview: a go/no-go on direction (pose, proportion, frames, prop scale) that
 *  approves nothing, so its sheet also shows the person motif it must match (customer, team, mentor) and the two
 *  pose tables bare.
 *  Run: node --import tsx scripts/shape-sheet.ts [--only gavel,ballot_box] [--drafts 1 | --batch P] [--title "…"] [--out ../outputs/p2-review/shapes.html] */
const arg=(k:string)=>{const i=process.argv.indexOf(k);return i<0?undefined:process.argv[i+1];};
const batch=arg('--batch');
assert.ok(batch===undefined||/^([1-7]|P|R)$/.test(batch),'--batch is 1 to 7, P or R');
const drafts=arg('--drafts')??batch;
const out=arg('--out')??(batch?`outputs/p3-review/batch-${batch}.html`:drafts?`outputs/p3-review/drafts-${drafts}.html`:'../outputs/p2-review/shapes.html');
/** Each spike shape's catalogue group, and its 3 nearest library icons in that group. */
const NEIGHBOURS:Record<string,{group:string;ids:IconId[];note:string}>={
 gavel:{group:'org',ids:['regulation','compliance','risk'] as IconId[],note:'A court or a ruling. The library\'s regulation icon is a flat gavel on a plate; this one is the gavel itself, lifting to strike.'},
 ballot_box:{group:'process',ids:['approval','decision','complete'] as IconId[],note:'A vote. The ballot drops into the slot; a white label on the front carries the check in the green "pass" accent.'},
 raindrop:{group:'earth',ids:['rain','cloud','water_cycle'] as IconId[],note:'Rain falling from a cloud onto a ground plate, where it lands on a ring.'},
 hospital_bed:{group:'life_science',ids:['heart','microscope','petri_dish'] as IconId[],note:'A patient in care: a bed with a red cross on its white headboard.'},
 seedling:{group:'ecology',ids:['seeds','tree','flower'] as IconId[],note:'Germination: a large seed on the soil, its shoot and first two leaves.'},
 leaf:{group:'ecology',ids:['photosynthesis','tree','flower'] as IconId[],note:'A single leaf on its stem over a ground plate, with its midrib.'},
};
const index=JSON.parse(readFileSync('assets/isometry/index.json','utf8')) as {icons:{id:string;group:string;label:string}[]};
const groupOf=new Map(index.icons.map(i=>[i.id,i.group]));
const only=arg('--only')?.split(',');
type Entry={name:string;id:string;spec:ShapeSpec;where:string;note:string;lib:{id:string;label:string;art:IconArt}[];meta?:SidecarText};
const draftDir=drafts===undefined?'':join(DRAFTS_DIR,drafts);
const entries:Entry[]=[];
if(drafts===undefined){
 const names=Object.keys(KIT_SHAPE_NAMES).filter(n=>!only||only.includes(n)).sort((a,b)=>Object.keys(NEIGHBOURS).indexOf(a)-Object.keys(NEIGHBOURS).indexOf(b));
 for(const n of names){
  const nb=NEIGHBOURS[n];assert.ok(nb,`${n} has no library neighbours listed in shape-sheet.ts`);
  for(const id of nb.ids)assert.equal(groupOf.get(id),nb.group,`${id} is in the ${nb.group} group`);
  entries.push({name:n,id:KIT_SHAPE_NAMES[n],spec:KIT_SHAPES[KIT_SHAPE_NAMES[n]],note:nb.note,where:`next to the <b>${nb.group.replace('_',' ')}</b> group`,
   lib:nb.ids.map(i=>({id:i,label:index.icons.find(x=>x.id===i)!.label,art:artFor(i)}))});
 }
}else{
 /* drafts: their 3 nearest neighbours by G8 among the library icons and the registry shapes */
 const pool=new Map(libraryRasters()),art=new Map<string,IconArt>();
 for(const [n,id] of Object.entries(KIT_SHAPE_NAMES)){art.set(`shape:${n}`,compileShape(KIT_SHAPES[id]));pool.set(`shape:${n}`,rasterArt(art.get(`shape:${n}`)!.light.clean,64));}
 const files=existsSync(draftDir)?readdirSync(draftDir).filter(f=>f.endsWith('.json')&&!f.endsWith('.meta.json')).sort():[];
 for(const f of files){
  const n=f.slice(0,-5);if(only&&!only.includes(n))continue;
  const spec=parseShapeSpec(readJson(join(draftDir,f))),meta=existsSync(join(draftDir,`${n}.meta.json`))?readJson(join(draftDir,`${n}.meta.json`)) as SidecarText:undefined;
  const key=`draft:${n}`,near=nearest(key,new Map([...pool,[key,rasterArt(compileShape(spec).light.clean,64)]]),3);
  entries.push({name:n,id:`draft ${drafts}`,spec,note:[meta?.object,meta?.distinguish].filter(Boolean).join('. '),where:`nearest by G8: ${near.map(x=>`${x.id} (${x.sim.toFixed(2)})`).join(', ')}`,
   lib:near.map(x=>({id:x.id,label:x.id.startsWith('shape:')?x.id:libraryLabels().get(x.id)??x.id,art:x.id.startsWith('shape:')?art.get(x.id)!:artFor(x.id as IconId)})),...(meta?{meta}:{})});
 }
}
assert.ok(entries.length,drafts===undefined?'no registry shapes to show':`no drafts in ${draftDir}`);
const BG:Record<ArtState,{bg:string;fg:string;title:string}>={
 light:{bg:'#f8f9fc',fg:'#5c657c',title:'Colour on light'},dark:{bg:'#171923',fg:'#bac3d7',title:'Colour on dark'},
 'light-active':{bg:'#f8f9fc',fg:'#5c657c',title:'Active, on light'},'dark-active':{bg:'#171923',fg:'#bac3d7',title:'Active, on dark'},
 'mono-light':{bg:'#f8f9fb',fg:'#545a64',title:'Ink on light'},'mono-dark':{bg:'#15181e',fg:'#c9cdd3',title:'Ink on dark'},
};
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]!);
const svg=(inner:string,px:number,label:string)=>`<svg viewBox="-65 -65 130 130" width="${px}" height="${px}" role="img" aria-label="${esc(label)}">${inner}</svg>`;
const SIZES=[64,32,24];
/** A square of the kit frame centred on `at`, `w` units across, as an inline view. */
const crop=(inner:string,at:[number,number],w:number,px:number)=>`<svg viewBox="${at[0]-w/2} ${at[1]-w/2} ${w} ${w}" width="${px}" height="${px}" role="img" aria-hidden="true">${inner}</svg>`;
/** The round before the last one in the shape's review record, if its art is still in outputs/p3-drafts/. */
function previousRound(name:string):{tag:string;art:IconArt}|undefined{
 const f=join(REVIEWS_DIR,`${name}.json`);if(!existsSync(f))return undefined;
 const rounds=reviewSchema.parse(readJson(f)).rounds,r=rounds[rounds.length-2];if(!r)return undefined;
 const tag=roundTag(r.cycle,r.n),a=join(DRAFTS_OUT,name,`${tag}.art.json`);
 return existsSync(a)?{tag,art:(readJson(a) as {art:IconArt}).art}:undefined;
}
// ---- Batch sheets (--batch): each shape's gate readouts, floats, name-it result and stuck mark.
/** The batch a draft folder's verdicts count in: the preview's figures are approved in batch 2 (D7). */
const countsIn=(b:string):number|'R'=>b==='R'?'R':b==='P'?2:Number(b);
type Floats=Record<string,{part:string;pose:'rest'|'extreme';reason:string}[]>;
const FLOATS='assets/shapes/floats.json';
const floats:Floats|undefined=existsSync(FLOATS)?readJson(FLOATS) as Floats:undefined;
const recordOf=(n:string):ShapeReview|undefined=>{const f=join(REVIEWS_DIR,`${n}.json`);return existsSync(f)?reviewSchema.parse(readJson(f)):undefined;};
async function readouts(name:string,spec:ShapeSpec,art:IconArt,meta:SidecarText|undefined):Promise<string>{
 if(!meta)return `<p class="meta"><b class="bad">No sidecar</b> (<code>${esc(join(draftDir,`${name}.meta.json`))}</code>), so G6, G8 and the motif check cannot run.</p>`;
 const g=await runGates(name,spec,art,compileReport(spec),meta),by=issuesByGate(g.issues,g.ran),b=countsIn(batch!);
 const soft=(gate:string)=>(RASTER_GATES as readonly string[]).includes(gate)&&!gating(g.th,gate as RasterGate,b);
 const say=(i:GateIssue)=>esc(`${i.state?`${i.state} `:''}${i.part?`${i.part}: `:''}${i.message}`);
 const passed=Object.entries(by).filter(([,v])=>v.pass).map(([k])=>k),failed=Object.entries(by).filter(([,v])=>!v.pass);
 let h=`<p class="meta">Gates that ran: <b class="good">${passed.length?`pass ${passed.join(' ')}`:'none pass'}</b>${failed.length?`; ${failed.map(([k])=>soft(k)?`<b class="warn">fail ${k}</b> <span class="soft">report only</span>`:`<b class="bad">fail ${k}</b>`).join(' ')}`:''}.</p>`;
 if(failed.length){
  h+=`<table class="gates"><tr><th>Gate</th><th>Result</th><th>What it found</th></tr>`;
  for(const [gate,v] of failed)h+=`<tr><td>${gate}</td><td><b class="${soft(gate)?'warn':'bad'}">${v.issues} issue${v.issues===1?'':'s'}</b>${soft(gate)?' <span class="soft">report only</span>':''}</td><td>${g.issues.filter(i=>i.gate===gate).map(say).join('<br>')}</td></tr>`;
  h+=`</table>`;
 }
 const mk=g.six.mark,id=csIdOf(canonicalJson(spec),nodeSha256),fl=floats?.[id]??[],rec=recordOf(name),ni=rec?.nameIt;
 h+=`<p class="meta">G6 (d), the distinguishing part: ${mk.missing?esc(mk.missing):`${esc(mk.part??'')}, ${mk.extent?.toFixed(2)} units across its shorter side (at least ${g.th.g6.mark})`}. `+
  `G8 nearest: ${g.eight.nearest.map(n=>`${esc(n.id)} ${n.sim.toFixed(2)}`).join(', ')||'not measured'} (T ${g.th.T??'not set'}). Raster gates: ${esc(statusLine(g.th))}.</p>`;
 h+=`<p class="meta">Floats: ${!floats?'none yet (assets/shapes/floats.json arrives with WS-Ba\'s G10)':fl.length?fl.map(f=>`<b>${esc(f.part)}</b> at ${f.pose}: ${esc(f.reason)}`).join('; '):'none'}. `+
  `Name-it pre-screen: ${ni?`round ${ni.cycle}.${ni.n}: ${ni.hit64?'<b class="good">a hit at 64 px</b>':'<b class="bad">no hit at 64 px</b>'} (64 px guesses: ${esc(ni.px64.join(', '))})${ni.collisions.length?`; collision candidates ${esc(ni.collisions.join(', '))}`:''}`:'not run yet'}. `+
  `Review record: ${rec?`${rec.rounds.length} counted round${rec.rounds.length===1?'':'s'}`:'no counted rounds (sketches only)'}${rec?.outcome==='stuck'?' · <b class="bad">STUCK: its cycle reached the round cap</b>':''}.</p>`;
 return h;
}
/** Batch P's context: the person motif the figures must match, and the two pose tables bare (D5). */
function previewContext():string{
 const refs=(['customer','team','mentor'] as IconId[]).map(i=>({id:i,art:artFor(i)}));
 const figs=entries.map(e=>({id:e.name,art:compileShape(e.spec)}));
 const disc={p:'plate',id:'disc',at:[0,0,-26],plane:'uv',profile:{shape:'stadium',w:30,h:30},t:2},seat={p:'box',id:'seat',at:[-6,-7,-26],size:[12,14,11.5]};
 const bare=(pose:'stand'|'sit',face:'right'|'left')=>({id:`${pose}, facing ${face}`,art:compileShape(parseShapeSpec({kit:2,label:'Person',family:'violet',parts:[pose==='stand'?disc:seat,{p:'figure',id:'person',pose,face,...(pose==='stand'?{on:'disc'}:{})}]}))});
 const row=(items:{id:string;art:IconArt}[],cap:string)=>{
  let h=`<div class="hero">`;
  for(const st of ['light','dark'] as const){const b=BG[st];h+=`<figure style="background:${b.bg};color:${b.fg}"><table><tr>${items.map(x=>`<th>${esc(x.id)}</th>`).join('')}</tr>`;
   for(const px of [128,64,32,24])h+=`<tr>${items.map(x=>`<td>${svg(x.art[st].clean,px,x.id)}</td>`).join('')}</tr>`;h+=`</table><figcaption>${b.title}: ${esc(cap)}</figcaption></figure>`;}
  return h+`</div>`;
 };
 return `<section class="shape"><header><h2>The person motif</h2><p class="note">D5: the figure is re-derived from the shipped customer, team and mentor art (a violet person on a disc) and must match that motif. The two preview figures beside the three library people, at 128, 64, 32 and 24 px.</p></header>${row([...refs,...figs],'the library\'s people, then the two preview figures')}</section>`+
  `<section class="shape"><header><h2>The two pose tables, bare</h2><p class="note">Every figure is one of two static drawings, stand or sit, facing right or left (D5); a motion moves the whole figure, never a limb. The props sit at three frames: the <b>hand</b> (the near forearm's end: briefcase, coin, sheet, gavel, camera, ballot), the <b>head</b> (toque, hard hat, mortarboard, headset) and the <b>torso</b> (gown, the medic's cross). Only the cross and the toque are drawn so far; WS-Ba draws the other ten after this preview. A sitting figure needs a seat under it (person_patient, person_seated).</p></header>${row([bare('stand','right'),bare('stand','left'),bare('sit','right'),bare('sit','left')],'the stand and sit pose tables, no prop')}</section>`;
}
let body=batch==='P'?previewContext():'';
const totals:number[]=[];
for(const {name,id,spec,where,note,lib,meta} of entries){
 const art=compileShape(spec);
 const issues=validateShape(spec),sizes=ART_STATES.map(s=>art[s].clean.length);totals.push(...sizes);
 body+=`<section class="shape"><header><h2>${esc(spec.label)}</h2><p class="meta"><code>${name}</code> · <code>${id}</code> · ${spec.family} family · ${where}${drafts===undefined?`: ${lib.map(l=>esc(l.label)).join(', ')}`:''}</p>`+
  `<p class="note">${esc(note)}</p><p class="meta">${batch?'':`Gates G0–G5 and G7: ${issues.length?`<b class="bad">${issues.length} issues</b>`:'<b class="good">pass</b>'} · `}clean ${sizes.join(' / ')} B per state · animated ${art.light.animated.length} B${spec.motion?` · motion: ${spec.motion.verb.replace('_',' ')}`:''}</p>`+
  `${batch?await readouts(name,spec,art,meta):''}</header>`;
 body+=`<div class="hero">`;
 for(const st of ['light','dark'] as const){const b=BG[st];body+=`<figure style="background:${b.bg};color:${b.fg}">${svg(art[st].clean,128,spec.label)}${svg(art[st].animated,128,spec.label)}${svg(art[st].clean,256,spec.label)}<figcaption>${b.title}: still, its motion, and the still at 256 px</figcaption></figure>`;}
 const prev=previousRound(name);
 if(prev)for(const st of ['light','dark'] as const){const b=BG[st];body+=`<figure style="background:${b.bg};color:${b.fg}">${[128,...SIZES].map(px=>svg(prev.art[st].clean,px,spec.label)).join('')}<figcaption>${b.title}: the round before, ${prev.tag}</figcaption></figure>`;}
 body+=`</div>`;
 let js:ReturnType<typeof junctions>=[];
 try{js=junctions(spec,compileReport(spec));}catch(e){body+=`<p class="note">No junction crops: ${esc((e as Error).message)}</p>`;}
 if(js.length){
  body+=`<div class="junctions">`;
  for(const j of js){
   body+=`<figure><figcaption>#${j.k} ${j.kind}: ${esc(j.parts.join(' on '))}${j.note?` (${esc(j.note)})`:''}</figcaption>`;
   for(const k of [4,8])for(const st of ['light','dark'] as const)body+=`<span style="background:${BG[st].bg}">${crop(art[st].clean,j.at,160/(k*128/FRAME),160)}</span>`;
   body+=`<p>4x light, 4x dark, 8x light, 8x dark</p></figure>`;
  }
  body+=`</div>`;
 }
 body+=`<div class="states">`;
 for(const st of ART_STATES){
  const b=BG[st];
  body+=`<figure class="state" style="background:${b.bg};color:${b.fg}"><figcaption>${b.title} <span>${st}</span></figcaption><table><tr><th></th><th>new</th>${lib.map(l=>`<th>${esc(l.id)}</th>`).join('')}</tr>`;
  for(const px of SIZES)body+=`<tr><th>${px}</th><td class="new">${svg(art[st].clean,px,spec.label)}</td>${lib.map(l=>`<td>${svg(l.art[st].clean,px,l.label)}</td>`).join('')}</tr>`;
  body+=`</table></figure>`;
 }
 body+=`</div></section>`;
}
const mean=totals.reduce((a,b)=>a+b,0)/totals.length;
const title=arg('--title')??(batch==='P'?'Person v2 preview (P): a go/no-go on direction':batch?`Shape batch ${batch}: ${entries.length} for review`:`Kit shapes: ${entries.length} for review`);
const lede=batch==='P'?`<p class="lede"><b>This approves nothing.</b> It asks one question: is the direction of the Person v2 figure right? The two figures, person_medic and person_chef, are drawn on WS-Ba's tag <code>p3-Ba1</code> (the stand and sit pose tables, the three frames, and the first two props). They are approved once, later, in batch 2, on frozen art. A <b>go</b> lets the other figures start. A <b>no-go</b> sends the pose tables or frames back to WS-Ba (at most 3 days), this sheet comes back once, and batch 2 moves by the same days; until then workers and officials stay on the library's customer picture.</p>
<ol><li><b>Pose.</b> Standing straight, arms down, facing right (medic) or left (chef). Does it read as a person at 24 and 32 px?</li><li><b>Proportion.</b> Head, torso and legs against the library's customer, team and mentor (the first panel). Is it the same family, or too thin?</li><li><b>Frames.</b> The cross sits on the chest (torso frame) and the hat on the head (head frame). Are those the right places? The hand frame is shown when the hand props are drawn.</li><li><b>Prop scale.</b> Is the cross big enough to see at 32 px? Gate G6 (d) measures it below its 12-unit floor (see the medic's readout); the toque passes. Is the hat the right size?</li></ol>
<p class="lede">Answer with <b>go</b>, or <b>no-go</b> and a note naming pose, proportion, frames or prop scale.</p>`:`<p class="lede">Each new shape is shown in the six art states at 64, 32 and 24 px, in the outlined column, beside the three nearest icons of its library group at the same sizes. The 128 px views show the still and its motion, then the still at 256 px; where the shape meets itself (a part on its host, two solids that touch, an open line end) it is shown at 4x and 8x. Every shape compiles from a short spec in <code>assets/shapes/</code>, passes gates G0–G5 and G7, and averages ${mean.toFixed(0)} B per state here (the exit-3 budget is 2,500 B).</p>
<ol><li>Does each shape read as its subject at 24 and 32 px?</li><li>Does it sit in the same family as its neighbours: weight, tones, outline, level of detail?</li><li>Anything that collides with a house motif (money as coins, a person, a truck)?</li></ol>${batch?`<p class="lede">For each shape: <b>approve</b>, <b>redraw</b> with a note, or <b>reject</b>.</p>`:''}`;
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>
:root{--ink:#1f2430;--muted:#5c657c;--line:#e3e6ee;--page:#ffffff;--good:#2f7d4a;--bad:#b3261e}
*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--ink);font:14px/1.45 Inter,system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:1240px;margin:0 auto;padding:28px 16px 48px}h1{font-size:22px;margin:0 0 6px}h2{font-size:18px;margin:0 0 2px}
.lede{color:var(--muted);max-width:76ch;margin:0 0 6px}.meta{color:var(--muted);font-size:12.5px;margin:2px 0}.note{margin:4px 0}code{font:12px ui-monospace,SFMono-Regular,Menlo,monospace}
.good{color:var(--good)}.bad{color:var(--bad)}section.shape{border-top:1px solid var(--line);padding:22px 0 8px;margin-top:18px}
.hero{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0}.hero figure{margin:0;border-radius:10px;padding:8px 10px 6px;display:flex;flex-wrap:wrap;align-items:center;gap:4px}
.hero figcaption{width:100%;font-size:12px}.states{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
figure.state{margin:0;border-radius:10px;padding:8px 10px}figure.state figcaption{font-size:12.5px;font-weight:600;margin-bottom:4px}figure.state figcaption span{font-weight:400;opacity:.7;margin-left:4px}
table{border-collapse:collapse}th{font-size:10.5px;font-weight:500;opacity:.75;padding:2px 6px;text-align:center}td{padding:3px 6px;text-align:center;vertical-align:middle}
td.new{box-shadow:inset 0 0 0 1px currentColor;border-radius:6px}ol{margin:6px 0 0;padding-left:20px;color:var(--muted);max-width:80ch}
.junctions{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 10px}.junctions figure{margin:0;width:660px}.junctions figcaption,.junctions p{font-size:11.5px;color:var(--muted);margin:2px 0}
.junctions span{display:inline-block;width:160px;height:160px;margin-right:4px;border-radius:6px;overflow:hidden}
.warn{color:#8a5a00}.soft{font-size:11px;color:var(--muted);border:1px solid var(--line);border-radius:4px;padding:0 4px}
table.gates{margin:8px 0 4px;font-size:12px}table.gates th,table.gates td{text-align:left;border-top:1px solid var(--line);padding:3px 10px 3px 0;opacity:1}
@media (max-width:700px){.junctions figure{width:100%}.junctions span{width:44%;height:auto;aspect-ratio:1}.hero figure{overflow-x:auto;max-width:100%}}
</style></head><body><main><h1>${esc(title)}</h1>
${lede}
${body}</main></body></html>
`;
mkdirSync(dirname(out),{recursive:true});writeFileSync(out,html);
console.log(`shape-sheet: ${entries.length} shapes (${entries.map(e=>e.name).join(', ')}), mean clean ${mean.toFixed(0)} B per state → ${out}`);
