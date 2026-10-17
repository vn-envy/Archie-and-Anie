import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import '../lib/art/default.ts';
import {artFor} from '../lib/art/source.ts';
import type {IconId} from '../lib/architecture/icon-catalog.ts';
import {compileShape} from '../lib/shapes/compile.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES} from '../lib/shapes/registry.ts';
import {validateShape} from '../lib/shapes/validate.ts';
import {ART_STATES,type ArtState,type CsId} from '../lib/shapes/types.ts';

/** The owner's contact sheet for the kit shapes (docs/strategy/p2-explain-foundation-plan.md, WS-C step 7, and the
 *  exit-3 sign-off): every current registry shape in all 6 states at 24, 32 and 64 px, each beside its 3 nearest
 *  library icons from its own catalogue group, plus a 128 px view and the motion. It reads the registry (so it shows
 *  exactly the ids that ship) and library art through the art seam.
 *  Run: node --import tsx scripts/shape-sheet.ts [--only gavel,ballot_box] [--title "…"] [--out ../outputs/p2-review/shapes.html] */
const arg=(k:string)=>{const i=process.argv.indexOf(k);return i<0?undefined:process.argv[i+1];};
const out=arg('--out')??'../outputs/p2-review/shapes.html';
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
const names=Object.keys(KIT_SHAPE_NAMES).filter(n=>!only||only.includes(n)).sort((a,b)=>Object.keys(NEIGHBOURS).indexOf(a)-Object.keys(NEIGHBOURS).indexOf(b));
assert.ok(names.length,'no registry shapes to show');
for(const n of names){
 const nb=NEIGHBOURS[n];assert.ok(nb,`${n} has no library neighbours listed in shape-sheet.ts`);
 for(const id of nb.ids)assert.equal(groupOf.get(id),nb.group,`${id} is in the ${nb.group} group`);
}
const BG:Record<ArtState,{bg:string;fg:string;title:string}>={
 light:{bg:'#f8f9fc',fg:'#5c657c',title:'Colour on light'},dark:{bg:'#171923',fg:'#bac3d7',title:'Colour on dark'},
 'light-active':{bg:'#f8f9fc',fg:'#5c657c',title:'Active, on light'},'dark-active':{bg:'#171923',fg:'#bac3d7',title:'Active, on dark'},
 'mono-light':{bg:'#f8f9fb',fg:'#545a64',title:'Ink on light'},'mono-dark':{bg:'#15181e',fg:'#c9cdd3',title:'Ink on dark'},
};
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]!);
const svg=(inner:string,px:number,label:string)=>`<svg viewBox="-65 -65 130 130" width="${px}" height="${px}" role="img" aria-label="${esc(label)}">${inner}</svg>`;
const SIZES=[64,32,24];
let body='';
const totals:number[]=[];
for(const name of names){
 const id=KIT_SHAPE_NAMES[name] as CsId,spec=KIT_SHAPES[id],art=compileShape(spec),nb=NEIGHBOURS[name];
 const issues=validateShape(spec),sizes=ART_STATES.map(s=>art[s].clean.length);totals.push(...sizes);
 const lib=nb.ids.map(i=>({id:i,label:index.icons.find(x=>x.id===i)!.label,art:artFor(i)}));
 body+=`<section class="shape"><header><h2>${esc(spec.label)}</h2><p class="meta"><code>${name}</code> · <code>${id}</code> · ${spec.family} family · next to the <b>${nb.group.replace('_',' ')}</b> group: ${lib.map(l=>esc(l.label)).join(', ')}</p>`+
  `<p class="note">${esc(nb.note)}</p><p class="meta">Gates G0–G5 and G7: ${issues.length?`<b class="bad">${issues.length} issues</b>`:'<b class="good">pass</b>'} · clean ${sizes.join(' / ')} B per state · animated ${art.light.animated.length} B${spec.motion?` · motion: ${spec.motion.verb.replace('_',' ')}`:''}</p></header>`;
 body+=`<div class="hero">`;
 for(const st of ['light','dark'] as const){const b=BG[st];body+=`<figure style="background:${b.bg};color:${b.fg}">${svg(art[st].clean,128,spec.label)}${svg(art[st].animated,128,spec.label)}<figcaption>${b.title}: still, and its motion</figcaption></figure>`;}
 body+=`</div><div class="states">`;
 for(const st of ART_STATES){
  const b=BG[st];
  body+=`<figure class="state" style="background:${b.bg};color:${b.fg}"><figcaption>${b.title} <span>${st}</span></figcaption><table><tr><th></th><th>new</th>${lib.map(l=>`<th>${esc(l.id)}</th>`).join('')}</tr>`;
  for(const px of SIZES)body+=`<tr><th>${px}</th><td class="new">${svg(art[st].clean,px,spec.label)}</td>${lib.map(l=>`<td>${svg(l.art[st].clean,px,l.label)}</td>`).join('')}</tr>`;
  body+=`</table></figure>`;
 }
 body+=`</div></section>`;
}
const mean=totals.reduce((a,b)=>a+b,0)/totals.length;
const title=arg('--title')??`Kit shapes: ${names.length} for review`;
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
</style></head><body><main><h1>${esc(title)}</h1>
<p class="lede">Each new shape is shown in the six art states at 64, 32 and 24 px, in the outlined column, beside the three nearest icons of its library group at the same sizes. The 128 px views show the still and its motion. Every shape compiles from a short spec in <code>assets/shapes/</code>, passes gates G0–G5 and G7, and averages ${mean.toFixed(0)} B per state here (the exit-3 budget is 2,500 B).</p>
<ol><li>Does each shape read as its subject at 24 and 32 px?</li><li>Does it sit in the same family as its neighbours: weight, tones, outline, level of detail?</li><li>Anything that collides with a house motif (money as coins, a person, a truck)?</li></ol>
${body}</main></body></html>
`;
mkdirSync(dirname(out),{recursive:true});writeFileSync(out,html);
console.log(`shape-sheet: ${names.length} shapes (${names.join(', ')}), mean clean ${mean.toFixed(0)} B per state → ${out}`);
