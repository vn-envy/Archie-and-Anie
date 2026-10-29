import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import '../lib/art/default.ts';
import {DRAFTS_DIR,DRAFTS_OUT,REVIEWS_DIR,nameItHit,readJson,readLists,readLogDates,reviewSchema,roundTag,type ShapeReview} from './lib/authoring.ts';
import {RASTER_GATES,gating,libraryLabels,libraryRasters,nearest,partLayers,statusLine,type RasterGate,type SidecarText} from './lib/gates-raster.ts';
import {FRAME,FULL,pngOf,rasterArt,svgDoc} from './lib/raster.ts';
import {nodeSha256} from './lib/shape-hash.ts';
import {floatsOf,issuesByGate,junctions,runGates,type GateIssue} from './shape-draft.ts';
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
 *  their reasons (assets/shapes/floats.json, WS-Ba's, from the wave-1 merge), its name-it result and a stuck mark from
 *  its review record; the 256 px still is shown in the colour and the ink states. Batch P is the Person v2 preview: a
 *  go/no-go on direction (pose, proportion, frames, prop scale) that approves nothing, so its sheet also shows the
 *  person motif it must match (customer, team, mentor) and the two pose tables bare. The owner said go on 22 Oct, and
 *  its two figures are batch 2's drafts now: --batch P reads spec-list.json's P names from drafts/2/.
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
/** Batch P, the Person v2 preview, was answered on 22 Oct ("go"); its two figures are batch 2's drafts now, so its sheet
 *  reads spec-list.json's P names from drafts/2/. */
const specList=readJson('scripts/fixtures/resolver/spec-list.json') as {batches:Record<string,string[]>};
const only=arg('--only')?.split(',')??(drafts==='P'?specList.batches.P:undefined);
type Entry={name:string;id:string;spec:ShapeSpec;where:string;note:string;lib:{id:string;label:string;art:IconArt}[];meta?:SidecarText;
 /** why the kit cannot draw it yet (a part a later WS-Ba tag draws): shown with its brief, never drawn */
 waits?:string};
/** The kit's refusal of a part it does not draw yet (compile.ts's notYet), or undefined for a drawable spec. */
function waitsFor(spec:ShapeSpec):string|undefined{
 try{compileShape(spec);return undefined;}
 catch(e){const m=/^Kit 2 does not draw (.*) yet \((.*)\)\.$/.exec((e as Error).message);if(m)return `${m[1]} is not drawn yet (${m[2]})`;throw e;}
}
const draftDir=drafts===undefined?'':join(DRAFTS_DIR,drafts==='P'?'2':drafts);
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
  const waits=waitsFor(spec);
  if(waits){entries.push({name:n,id:`draft ${drafts}`,spec,note:[meta?.object,meta?.distinguish].filter(Boolean).join('. '),where:'not drawn',lib:[],...(meta?{meta}:{}),waits});continue;}
  const key=`draft:${n}`,near=nearest(key,new Map([...pool,[key,rasterArt(compileShape(spec).light.clean,64)]]),3);
  entries.push({name:n,id:`draft ${drafts}, ${csIdOf(canonicalJson(spec),nodeSha256)} once registered`,spec,note:[meta?.object,meta?.distinguish].filter(Boolean).join('. '),where:`nearest by G8: ${near.map(x=>`${x.id} (${x.sim.toFixed(2)})`).join(', ')}`,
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
/** A pixel-true cell: the art as resvg draws it for the gates' masks, at px × px on its ground, shown at px CSS px
 *  without smoothing. A hi-DPI screen then shows each pixel as a block, as a video frame does, instead of redrawing the
 *  vector sharper than the gates judge it. */
const pixel=(markup:string,px:number,bg:string,label:string)=>{
 const png=pngOf(svgDoc(`<rect x="${FULL[0]}" y="${FULL[1]}" width="${FRAME}" height="${FRAME}" fill="${bg}"/>${markup}`,FULL),px);
 return `<img class="px" src="data:image/png;base64,${Buffer.from(png).toString('base64')}" width="${px}" height="${px}" alt="${esc(label)}">`;
};
const PIXEL_STATES:ArtState[]=['light','dark','mono-light','mono-dark'];
/** The six states at 24 and 32 px, pixel-true. */
const pixelRow=(art:IconArt,label:string)=>`<div class="hero">${ART_STATES.map(st=>{const b=BG[st];return `<figure style="background:${b.bg};color:${b.fg}">${[24,32].map(px=>pixel(art[st].clean,px,b.bg,label)).join('')}<figcaption>${esc(st)}</figcaption></figure>`;}).join('')}</div><p class="meta">Pixel-true, 24 and 32 px: one image pixel per CSS pixel, as resvg draws them for the gates (the cells below are vector, so a hi-DPI screen draws them sharper than a video frame).</p>`;
/** Every drawn figure of the batch side by side, then the person motif's library icons (customer, team, mentor), at
 *  32 and 24 px, pixel-true, in the colour and the ink states: G8 compares a draft only with the library and the
 *  registry, never with the other drafts of its batch, so this strip is where look-alike figures show (D5). */
function figureStrip(figs:{id:string;art:IconArt}[]):string{
 const refs=(['customer','team','mentor'] as IconId[]).map(i=>({id:i,art:artFor(i)})),all=[...figs,...refs];
 let h=`<section class="shape"><header><h2>The figures side by side</h2><p class="note">Every drawn figure of this batch, then the person motif it must match (the library's customer, team and mentor), at 32 and 24 px, pixel-true. G8 never compares two drafts of one batch, so look here for figures that read alike: at 24 px each prop covers only a few pixels of one shared body.</p></header><div class="hero">`;
 for(const st of PIXEL_STATES){const b=BG[st];h+=`<figure style="background:${b.bg};color:${b.fg}"><table><tr><th></th>${all.map(x=>`<th>${esc(x.id.replace(/^person_/,''))}</th>`).join('')}</tr>`;
  for(const px of [32,24])h+=`<tr><th>${px}</th>${all.map(x=>`<td>${pixel(x.art[st].clean,px,b.bg,x.id)}</td>`).join('')}</tr>`;h+=`</table><figcaption>${b.title}</figcaption></figure>`;}
 return h+`</div></section>`;
}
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
const FLOATS='assets/shapes/floats.json',hasFloats=existsSync(FLOATS);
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
 const mk=g.six.mark,fl=g.floats,rec=recordOf(name),ni=rec?.nameIt;
 h+=`<p class="meta">G6 (d), the distinguishing part: ${mk.missing?esc(mk.missing):`${esc(mk.part??'')}, ${mk.extent?.toFixed(2)} units across its shorter side (at least ${g.th.g6.mark})`}. `+
  `G8 nearest: ${g.eight.nearest.map(n=>`${esc(n.id)} ${n.sim.toFixed(2)}`).join(', ')||'not measured'} (T ${g.th.T??'not set'}). Raster gates: ${esc(statusLine(g.th))}.</p>`;
 h+=`<p class="meta">Floats: ${!hasFloats?'none (assets/shapes/floats.json, WS-Ba\'s, lands at the wave-1 merge)':fl.length?fl.map(f=>`<b>${esc(f.part)}</b> at ${f.pose}: ${esc(f.reason)}`).join('; '):'none'}. `+
  `Name-it pre-screen: ${ni?`round ${ni.cycle}.${ni.n}: ${nameIt(name,ni)} (64 px guesses: ${esc(ni.px64.join(', '))})${ni.collisions.length?`; collision candidates ${esc(ni.collisions.join(', '))}`:''}`:'not run yet'}${awaits(rec)}. `+
  `${rec?.outcome==='staged'?'<b class="good">Staged.</b> ':''}`+
  `Review record: ${rec?`${rec.rounds.length} counted round${rec.rounds.length===1?'':'s'}`:'no counted rounds (sketches only)'}${rec?.outcome==='stuck'?' · <b class="bad">STUCK: its cycle reached the round cap</b>':''}.</p>`;
 return h;
}
/** When the last round is newer than the last pre-screen, it says so: that round's render waits for its own. */
function awaits(rec:ShapeReview|undefined):string{
 const last=rec?.rounds[rec.rounds.length-1],ni=rec?.nameIt;
 if(!last||!ni||ni.cycle===last.cycle&&ni.n===last.n)return '';
 return `; <b class="warn">round ${last.cycle}.${last.n} waits for its own pre-screen</b>`;
}
/** A pre-screen's result as the sheet shows it: the exact score, and the ruling when there is one, which decides. */
function nameIt(name:string,ni:NonNullable<ShapeReview['nameIt']>):string{
 const h=nameItHit(name,ni,readLists(),readLogDates()),a=ni.adjudication;
 const exact=ni.hit64?'a 64 px guess equals a synonym':'no 64 px guess equals a synonym';
 if(!a)return h.hit?`<b class="good">a hit at 64 px</b> (${exact})`:`<b class="bad">no hit at 64 px</b> (${exact})`;
 return `${h.hit?'<b class="good">a hit at 64 px, by ruling</b>':'<b class="bad">no hit at 64 px</b>'} (${exact}; ${esc(a.by)} ruled ${esc(a.verdict)} on `+
  `${esc(a.guesses.map(g=>JSON.stringify(g)).join(', '))} at ${a.px} px${a.head?`, head noun ${esc(JSON.stringify(a.head))}`:''}${a.note?`: ${esc(a.note.replace(/\.$/,''))}`:''}${h.hit||a.verdict==='miss'?'':`; ${esc(h.why)}`})`;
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
 return `<section class="shape"><header><h2>The person motif</h2><p class="note">D5: the figure is re-derived from the shipped customer, team and mentor art and must match that motif. D5 words it as a violet person on a disc, but only customer is drawn that way: team is blue and mentor teal, each on a flat plate. The two preview figures (violet, on a disc) beside the three library people, at 128, 64, 32 and 24 px.</p></header>${row([...refs,...figs],'the library\'s people, then the two preview figures')}</section>`+
  `<section class="shape"><header><h2>The two pose tables, bare</h2><p class="note">Every figure is one of two static drawings, stand or sit, facing right or left (D5); a motion moves the whole figure, never a limb. The props sit at three frames: the <b>hand</b> (the near forearm's end: briefcase, coin, sheet, gavel, camera, ballot), the <b>head</b> (toque, hard hat, mortarboard, headset) and the <b>torso</b> (gown, the medic's cross). Only the cross and the toque are drawn so far; WS-Ba draws the other ten after this preview. A sitting figure needs a seat under it (person_patient, person_seated).</p></header>${row([bare('stand','right'),bare('stand','left'),bare('sit','right'),bare('sit','left')],'the stand and sit pose tables, no prop')}</section>`;
}
// ---- The ten stand-in marks on a stand-in draft's face (Q-V3; docs/strategy/p3-icon-variety.md sections 7 and 15).
/** The drafts that carry the stand-in marks, and the part whose front face takes them. */
const MARK_FACES:Record<string,string>={process_step:'panel'};
/** The stand-in card's five mark paths in its own frame, and the screen face they sit on: a copy of the design draft
 *  (the integrator's scratchpad, p3/icon-variety/marks/draft/stand-in-marks.ts), for this preview only. C's
 *  lib/architecture/stand-in-marks.ts replaces it in wave 2. Marks 1-5 are filled, 6-10 the same outlined, with a 3.4
 *  stroke that does not scale. The card's title bar and definition lines are what a mark replaces on the card. */
const MARK_PATHS=['M-12.15 -18.11L12.15 -32.13L12.15 -7.83L-12.15 6.19Z','M-13.5 0.9C-13.5 -8.42 -7.46 -19.47 0 -23.77C7.46 -28.07 13.5 -24.01 13.5 -14.69Z',
 'M13.5 -20.76C13.5 -13.31 7.46 -3.77 0 0.53C-7.46 4.83 -13.5 2.28 -13.5 -5.18C-13.5 -12.63 -7.46 -22.17 0 -26.47C7.46 -30.77 13.5 -28.22 13.5 -20.76Z',
 'M0 1.21L15.59 -33.31L-15.59 -15.31Z','M0 -27.15L15.59 -10.63L-15.59 7.37Z'];
const CARD_FACE='M25.91 -5.56L-25.91 24.36L-25.91 -18.38L25.91 -48.29Z',MARK_STROKE=3.4;
const CARD_LINES=/<g>(?:<animate[^>]*\/>)?<path d="M22\.39 -(?:27\.03|19\.55|12\.07)[^>]*>(?:<\/path>)?<\/g>|<path d="M22\.39 -34\.83[^>]*>(?:<\/path>)?/g;
/** The family's detail colour in the light states (lib/shapes/kit/isogen.ts, FAM), the ink token elsewhere. */
const DETAIL:Record<string,string>={blue:'#357ac9',violet:'#8060c9',teal:'#208c8c',amber:'#bd7d24'};
const markInk=(family:string,st:ArtState)=>st==='light'||st==='light-active'?DETAIL[family]:st==='mono-light'?'#2a2f38':st==='mono-dark'?'#0a0d12':'#0b0f16';
type Pt=[number,number];
/** A path's points, with each cubic sampled (the kit and the marks write M, L, C and Z only). */
function pathPoints(d:string):Pt[]{
 const t=d.match(/[MLCZ]|-?\d+(?:\.\d+)?/g)??[],out:Pt[]=[];let i=0,cmd='',cur:Pt=[0,0];
 while(i<t.length){
  if(/[MLCZ]/.test(t[i])){cmd=t[i++];if(cmd==='Z')continue;}
  if(cmd==='C'){const c=[0,1,2].map(k=>[Number(t[i+2*k]),Number(t[i+2*k+1])] as Pt),p0=cur;i+=6;
   for(let k=1;k<=24;k++){const s=k/24,m=1-s;out.push([0,1].map(j=>m*m*m*p0[j]+3*m*m*s*c[0][j]+3*m*s*s*c[1][j]+s*s*s*c[2][j]) as Pt);}cur=c[2];}
  else{cur=[Number(t[i]),Number(t[i+1])];i+=2;out.push(cur);}
 }
 return out;
}
/** A face drawn as a parallelogram with two vertical sides: its centre, width, the length of its vertical sides, and
 *  the slope of its other two. Undefined for any other outline. */
function faceOf(d:string):{c:Pt;w:number;h:number;slope:number}|undefined{
 const p=pathPoints(d).filter((q,k,a)=>a.findIndex(r=>Math.abs(r[0]-q[0])<0.01&&Math.abs(r[1]-q[1])<0.01)===k);
 if(p.length!==4)return undefined;
 const xs=p.map(q=>q[0]),lo=Math.min(...xs),hi=Math.max(...xs),left=p.filter(q=>Math.abs(q[0]-lo)<0.01),right=p.filter(q=>Math.abs(q[0]-hi)<0.01);
 if(left.length!==2||right.length!==2||hi-lo<1)return undefined;
 const top=(s:Pt[])=>s[0][1]<s[1][1]?s[0]:s[1];
 return {c:[(lo+hi)/2,p.reduce((a,q)=>a+q[1],0)/4],w:hi-lo,h:Math.abs(left[0][1]-left[1][1]),slope:(top(right)[1]-top(left)[1])/(hi-lo)};
}
/** How far the marks reach from the card face's centre: across (x), and up or down along the face's vertical sides. */
function markReach(card:{c:Pt;slope:number}):{x:number;v:number}{
 let x=0,v=0;
 for(const d of MARK_PATHS)for(const [px,py] of pathPoints(d)){const dx=px-card.c[0],dy=py-card.c[1];x=Math.max(x,Math.abs(dx));v=Math.max(v,Math.abs(dy-card.slope*dx));}
 return {x,v};
}
/** The marks on the stand-in draft's face beside the same marks on the card, with the placement C copies: the card's
 *  paths unmirrored, moved to the face's centre and scaled so they keep the card's own margin to the face's top and
 *  bottom edges. */
function standInMarks(name:string,spec:ShapeSpec,art:IconArt):string{
 const card=faceOf(CARD_FACE)!,cardArt=artFor('concept_card' as IconId),reach=markReach(card);
 assert.ok(cardArt.light.clean.includes(`<path d="${CARD_FACE.replace(/Z$/,'')}`),'the library card still draws its screen face where the marks were sized');
 const parts=spec.parts as {id?:string}[],at=parts.findIndex(p=>p.id===MARK_FACES[name]);
 assert.ok(at>=0,`${name} has no part ${MARK_FACES[name]} for the stand-in marks`);
 const faces=[...partLayers(spec)[at].matchAll(/<path\b[^>]*?\bd="([^"]*)"/g)].map(m=>faceOf(m[1])).filter(f=>f!==undefined).sort((a,b)=>b.w*b.h-a.w*a.h);
 const face=faces[0];
 if(!face||Math.abs(face.slope-card.slope)>0.01)return `<p class="note"><b class="bad">No stand-in marks:</b> ${esc(MARK_FACES[name])} has no front face drawn like the card's screen (two vertical sides, the others at the card's slope ${card.slope.toFixed(3)}), so the card's marks cannot be placed on it unmirrored.</p>`;
 const s=Math.min(1,(face.h/2-(card.h/2-reach.v))/reach.v),side=face.w/2-s*reach.x;
 const move=`translate(${face.c[0].toFixed(2)} ${face.c[1].toFixed(2)}) scale(${s.toFixed(3)}) translate(${(-card.c[0]).toFixed(2)} ${(-card.c[1]).toFixed(2)})`;
 const mark=(k:number,ink:string,scale:number)=>{const d=MARK_PATHS[(k-1)%5];return k<=5?`<path d="${d}" fill="${ink}" stroke-linejoin="round"/>`:`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${(MARK_STROKE/scale).toFixed(3)}" stroke-linejoin="round"/>`;};
 const on=(markup:string,add:string)=>{assert.match(markup,/<\/g>$/,'the art ends with its group');return markup.replace(/<\/g>$/,`${add}</g>`);};
 const onStep=(st:ArtState,k:number)=>k?on(art[st].clean,`<g transform="${move}">${mark(k,markInk(spec.family,st),s)}</g>`):art[st].clean;
 const onCard=(st:ArtState,k:number)=>k?on(cardArt[st].clean.replace(CARD_LINES,''),mark(k,markInk('teal',st),1)):cardArt[st].clean;
 let h=`<div class="marks"><h3>The ten stand-in marks on the ${esc(MARK_FACES[name])} (Q-V3)</h3><p class="note">For C: draw the stand-in card's five mark paths <b>unmirrored</b>, with <code>transform="${move}"</code>: moved from the card face's centre (${card.c.map(n=>n.toFixed(2)).join(', ')}) to this face's centre (${face.c.map(n=>n.toFixed(2)).join(', ')}) and scaled by ${s.toFixed(2)}, with the outlined marks' stroke kept at ${MARK_STROKE} (${(MARK_STROKE/s).toFixed(2)} inside the scaled group). The face is ${face.w.toFixed(1)} x ${face.h.toFixed(1)} units on screen, against the card's ${card.w.toFixed(1)} x ${card.h.toFixed(1)}; its horizontal edges have the card's slope, so the two faces point the same way. At ${s.toFixed(2)} the marks keep the card's own ${(card.h/2-reach.v).toFixed(1)} units to the face's top and bottom edges, and ${side.toFixed(1)} to its sides (the card keeps ${(card.w/2-reach.x).toFixed(1)}). Ink: the family's detail colour on light, the ink token on dark and in ink. Measured on this draft: re-measure on the approved art.</p>`;
 for(const st of ['light','dark'] as const){
  const b=BG[st];
  h+=`<figure class="state" style="background:${b.bg};color:${b.fg}"><figcaption>${b.title}: the plain draft, then marks 1-10, on the draft (88, 64, 32, 24 px) and on the card (32, 24 px)</figcaption><table><tr><th></th>${[...Array(11).keys()].map(k=>`<th>${k||'plain'}</th>`).join('')}</tr>`;
  for(const px of [88,64,32,24])h+=`<tr><th>${px}</th>${[...Array(11).keys()].map(k=>`<td>${svg(onStep(st,k),px,`${spec.label}, mark ${k}`)}</td>`).join('')}</tr>`;
  for(const px of [32,24])h+=`<tr><th>card ${px}</th>${[...Array(11).keys()].map(k=>`<td>${svg(onCard(st,k),px,`stand-in card, mark ${k}`)}</td>`).join('')}</tr>`;
  h+=`</table></figure>`;
 }
 return h+`</div>`;
}
let body=batch==='P'?previewContext():'';
const totals:number[]=[];
const waiting=entries.filter(e=>e.waits),drawn=entries.filter(e=>!e.waits);
/* D33: a shape goes in a batch only staged (a 64 px name-it hit on its last round) or marked stuck */
const sent=drawn.filter(e=>{const o=recordOf(e.name)?.outcome;return o==='staged'||o==='stuck';});
const isFigure=(spec:ShapeSpec)=>(spec.parts as {p:string}[]).some(p=>p.p==='figure');
if(batch&&batch!=='P'&&drawn.some(e=>isFigure(e.spec)))body+=figureStrip(drawn.filter(e=>isFigure(e.spec)).map(e=>({id:e.name,art:compileShape(e.spec)})));
for(const {name,id,spec,where,note,lib,meta,waits} of entries){
 if(waits){
  body+=`<section class="shape"><header><h2>${esc(spec.label)}</h2><p class="meta"><code>${name}</code> · <code>${id}</code> · ${spec.family} family · <b class="warn">waits</b>: ${esc(waits)}</p><p class="note">${esc(note)}</p><p class="meta">Its brief, sidecar and spec are written; it gets its first counted round, and its place on this sheet, when the kit draws it. Nothing to review yet.</p></header></section>`;
  continue;
 }
 const art=compileShape(spec);
 /* the gates validateShape runs (kit 2 adds G9, G10 and G13), with the draft's intended floats, as shape-draft runs them */
 const issues=validateShape(spec,undefined,{floats:floatsOf(spec)}),sizes=ART_STATES.map(s=>art[s].clean.length);totals.push(...sizes);
 const ran=spec.kit===2?'G0–G5, G7, G9, G10 (not (e)) and G13':'G0–G5 and G7';
 body+=`<section class="shape"><header><h2>${esc(spec.label)}</h2><p class="meta"><code>${name}</code> · <code>${id}</code> · ${spec.family} family · ${where}${drafts===undefined?`: ${lib.map(l=>esc(l.label)).join(', ')}`:''}</p>`+
  `<p class="note">${esc(note)}</p><p class="meta">${batch?'':`Gates ${ran}: ${issues.length?`<b class="bad">${issues.length} issues</b>`:'<b class="good">pass</b>'} · `}clean ${sizes.join(' / ')} B per state · animated ${art.light.animated.length} B${spec.motion?` · motion: ${spec.motion.verb.replace('_',' ')}`:''}</p>`+
  `${batch?await readouts(name,spec,art,meta):''}</header>`;
 body+=pixelRow(art,spec.label);
 body+=`<div class="hero">`;
 for(const st of ['light','dark'] as const){const b=BG[st];body+=`<figure style="background:${b.bg};color:${b.fg}">${svg(art[st].clean,128,spec.label)}${svg(art[st].animated,128,spec.label)}${svg(art[st].clean,256,spec.label)}<figcaption>${b.title}: still, its motion, and the still at 256 px</figcaption></figure>`;}
 for(const st of ['mono-light','mono-dark'] as const){const b=BG[st];body+=`<figure style="background:${b.bg};color:${b.fg}">${svg(art[st].clean,256,spec.label)}<figcaption>${b.title}: the still at 256 px</figcaption></figure>`;}
 const prev=previousRound(name);
 if(prev)for(const st of ['light','dark'] as const){const b=BG[st];body+=`<figure style="background:${b.bg};color:${b.fg}">${[128,...SIZES].map(px=>svg(prev.art[st].clean,px,spec.label)).join('')}<figcaption>${b.title}: the round before, ${prev.tag}</figcaption></figure>`;}
 body+=`</div>`;
 if(drafts!==undefined&&MARK_FACES[name])body+=standInMarks(name,spec,art);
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
const unsent=batch&&batch!=='P'?drawn.length-sent.length:0;
/* staged and stuck are counted apart: a stuck spec goes to the owner as stuck, never as staged */
const outcomes=(o:'staged'|'stuck')=>sent.filter(e=>recordOf(e.name)?.outcome===o).length,nStaged=outcomes('staged'),nStuck=outcomes('stuck');
const sentLine=[nStaged?`${nStaged} staged`:'none staged',...(nStuck?[`${nStuck} stuck`]:[])].join(', ');
const title=arg('--title')??(batch==='P'?'Person v2 preview (P): a go/no-go on direction':batch?`Shape batch ${batch}: ${unsent?`${drawn.length} drawn (${sentLine}, not for approval yet)`:`${drawn.length} for review (${sentLine})`}${waiting.length?`, ${waiting.length} waiting for the kit`:''}`:`Kit shapes: ${entries.length} for review`);
/* the header says so while any drawn shape is neither staged nor stuck, so the sheet is not sent too early */
const notStaged=unsent?`<p class="lede"><b class="bad">Not staged yet: not for approval.</b> ${unsent} of the ${drawn.length} drawn shapes ${unsent===1?'is':'are'} neither staged nor marked stuck. Under the fast track (<code>docs/strategy/p3-fast-track.md</code>, 1.2) a batch is staged once its model check has passed it, with one redraw for a picture under the floor. Until then this sheet is for the integrator's review, and the owner's approve, redraw or reject waits for the model check.</p>`:'';
const lede=batch==='P'?`<p class="lede"><b>This approves nothing.</b> It asks one question: is the direction of the Person v2 figure right? The two figures, person_medic and person_chef, are drawn on WS-Ba's tag <code>p3-Ba1</code> (the stand and sit pose tables, the three frames, and the first two props). They are approved once, later, in batch 2, on frozen art. A <b>go</b> lets the other figures start. A <b>no-go</b> sends the pose tables or frames back to WS-Ba (at most 3 days), this sheet comes back once, and batch 2 moves by the same days; until then workers and officials stay on the library's customer picture.</p>
<ol><li><b>Pose.</b> Standing, facing right (medic) or left (chef). The far arm hangs down. The near arm is bent 90 degrees at the elbow, with the forearm held 6 units forward: that is where a hand prop sits. The medic and the chef hold nothing, so at 128 and 256 px the forearm can look as if it holds the stomach. Does the figure read as a person at 24 and 32 px? Should a figure with no hand prop keep the bent arm?</li><li><b>Proportion.</b> Head, torso and legs against the library's customer, team and mentor (the first panel). Is it the same family, or too thin?</li><li><b>Frames.</b> The cross sits on the chest (torso frame) and the hat on the head (head frame). Are those the right places? The hand frame is shown when the hand props are drawn.</li><li><b>Prop scale.</b> Is the cross big enough to see at 32 px? Gate G6 (d) measures it at 11.25 units, under its 12-unit floor (see the medic's readout), so at 24-32 px it is a 2-3 px red fleck. The toque passes, but in the light states it is white on a near-white head (#ffffff on #e9e4f6), so at 24-32 px the chef reads as bare-headed: the hat shows only on dark. Each figure is 16-18.5 units wide, against 48 for customer's whole drawing, so at 24-40 px (9:16 video) they read as a person, not yet as a role. Is the hat the right size?</li><li><b>The cross.</b> A red cross on a white chest is close to the protected Red Cross emblem. A green cross, or a white cross on a red patch, would avoid the question. Keep red, or change it?</li></ol>
<p class="lede">Answer with <b>go</b>, or <b>no-go</b> and a note naming pose, proportion, frames or prop scale; and say whether the cross stays red.</p>`:`<p class="lede">Each new shape is shown in the six art states at 64, 32 and 24 px, in the outlined column, beside ${drafts===undefined?'the three nearest icons of its library group':'its three nearest neighbours by G8, across the 385 library icons and the registry shapes,'} at the same sizes. The 128 px views show the still and its motion, then the still at 256 px; where the shape meets itself (a part on its host, two solids that touch, an open line end) it is shown at 4x and 8x. Every shape compiles from a short spec in <code>assets/shapes/</code>${drafts===undefined?', passes gates G0–G5 and G7,':' (its gate readouts are under its name),'} and averages ${mean.toFixed(0)} B per state here (the exit-3 budget is 2,500 B).</p>
<ol><li>Does each shape read as its subject at 24 and 32 px?</li><li>Does it sit in the same family as its neighbours: weight, tones, outline, level of detail?</li><li>Anything that collides with a house motif: coins (money), a person, a hex prism (a model or compute), a truck (road freight) or a round bot (an agent)?</li></ol>${batch&&!unsent?`<p class="lede">For each shape: <b>approve</b>, <b>redraw</b> with a note, or <b>reject</b>.</p>`:''}`;
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>
img.px{image-rendering:crisp-edges;image-rendering:pixelated;display:inline-block;margin:2px}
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
.marks h3{font-size:15px;margin:12px 0 2px}.marks figure.state{margin:8px 0;overflow-x:auto}
.warn{color:#8a5a00}.soft{font-size:11px;color:var(--muted);border:1px solid var(--line);border-radius:4px;padding:0 4px}
table.gates{margin:8px 0 4px;font-size:12px}table.gates th,table.gates td{text-align:left;border-top:1px solid var(--line);padding:3px 10px 3px 0;opacity:1}
@media (max-width:700px){.junctions figure{width:100%}.junctions span{width:44%;height:auto;aspect-ratio:1}.hero figure{overflow-x:auto;max-width:100%}}
</style></head><body><main><h1>${esc(title)}</h1>
${notStaged}${lede}
${body}</main></body></html>
`;
mkdirSync(dirname(out),{recursive:true});writeFileSync(out,html);
console.log(`shape-sheet: ${entries.length} shapes (${entries.map(e=>e.name).join(', ')}), mean clean ${mean.toFixed(0)} B per state → ${out}`);
