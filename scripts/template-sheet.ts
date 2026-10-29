import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {buildTemplates,factsSha256,readFacts,textItems,type Built,type FactsFile} from './build-templates.ts';

/** The owner's fact review of the tier-0 templates (P3 plan WS-F step 4; fast track 1.5: the owner reviews all 10, no
 *  paid reviewer). One self-contained page, readable on a phone: for each template its facts to confirm (a checkbox
 *  each, with the reader's text it covers, word for word, its sources, and a note where a fact needs a close look), the narration as the captions show it, and every piece of text a
 *  reader sees, with each concept's picture; and a still of its 9:16 video, so the owner can judge on their phone whether
 *  it reads (plan risk 18). Ticks and notes stay in the viewer's own browser (localStorage, keyed by
 *  the text's and the facts file's sha256, so a changed text or fact starts fresh), and "Copy my answers" gives a plain-text summary to paste back.
 *    npm run -s export:templates -- --stills         first: the stills (scripts/export-templates.mjs, a browser)
 *    node --import tsx scripts/template-sheet.ts      writes outputs/p3-review/templates.html
 *  The sheet refuses to be written without a still for every template made from the template's bytes as built now.
 *  check-templates renders it in memory and checks that every fact, source link, narrated step and still is on it. */
export const SHEET='outputs/p3-review/templates.html';

// ---- The 9:16 stills (WS-F step 4; plan risk 18: readability is checked in the fact review).
/** Where export-templates --stills writes each template's still (<id>.jpg) and the record of what each one shows. */
export const STILLS_DIR='outputs/p3-review/stills',STILLS_FILE=`${STILLS_DIR}/stills.json`;
/** The readability bar: the label of the component the story is on, in the 1080 x 1920 frame. 24 px there is about
 *  8.7 CSS px on a phone 390 px wide, where the 9:16 video fills the width; the caption body's own bar is 26 px (plan
 *  exit 6). The shallow lens frames a wide template whole and draws that label at about 8 px. */
export const MIN_LABEL_PX=24;
/** One still: the template; the textSha256 of the text it shows and the sha256 of the built file it was drawn from;
 *  `tree`, the code that drew it (a commit, or a throwaway merge of the wave's streams, whose engines and narrated
 *  player draw the file with other positions); the lens; which story step and frame it is; and the sizes measured on
 *  the exporter's own diagram in that frame (labelPx: the current component's label; smallestPx: the smallest text of
 *  the diagram in view, faded or not, over `labels` texts). */
export type Still={id:string;file:string;textSha256:string;fileSha256:string;tree:string;lens:string|null;step:number;of:number;node:string;
 frame:number;frames:number;size:string;labelPx:number;smallestPx:number;labels:number};
export type StillsFile={chromium?:string;tree?:string;minLabelPx:number;stills:Still[]};
export const sha256=(data:string|Buffer)=>createHash('sha256').update(data).digest('hex');
/** Everything wrong with the stills for these templates, as sentences: a template with no still, a still of other
 *  text (the text changed after the export), a still played with another lens than the template's, a frame that is not
 *  1080 x 1920, a current label under the bar, two stills for one template, or a still for a template that is not
 *  built. A still drawn from other bytes of the same text passes: a wave merge redraws the positions, not the text. */
export function stillProblems(built:readonly Pick<Built,'entry'|'project'|'textSha256'>[],s:{minLabelPx?:number;stills:readonly Still[]}):string[]{
 const min=s.minLabelPx??MIN_LABEL_PX,out:string[]=[],byId=new Map<string,Still>();
 for(const x of s.stills){if(byId.has(x.id))out.push(`${x.id}: two stills`);byId.set(x.id,x);}
 for(const b of built){
  const id=b.entry.id,x=byId.get(id);
  if(!x){out.push(`${id}: no 9:16 still`);continue;}
  if(x.textSha256!==b.textSha256)out.push(`${id}: its still shows other text (${String(x.textSha256??"none").slice(0,12)}, not ${b.textSha256.slice(0,12)}); make the stills again`);
  if(x.lens!==(b.project.presentation.lens??null))out.push(`${id}: its still was played with the ${x.lens??'default'} lens, not the template's ${b.project.presentation.lens??'default'}`);
  if(x.size!=='1080x1920')out.push(`${id}: its still is ${x.size}, not the 9:16 video's 1080x1920`);
  if(!(x.labelPx>=min))out.push(`${id}: at step ${x.step} of ${x.of}, the label of ${x.node} is ${x.labelPx} px tall in the 1080 x 1920 frame, under ${min} px`);
 }
 for(const id of byId.keys())if(!built.some(b=>b.entry.id===id))out.push(`${id}: a still for a template that is not built`);
 return out;
}
/** A still as the sheet shows it: its record and the JPEG's bytes as base64. */
export type SheetStill={still:Still;jpeg:string};
/** The stills export-templates wrote, by template id, or null if there are none. */
export function readStills(dir=STILLS_DIR):{file:StillsFile;images:Map<string,SheetStill>}|null{
 const record=`${dir}/stills.json`;if(!existsSync(record))return null;
 const file=JSON.parse(readFileSync(record,'utf8')) as StillsFile,images=new Map<string,SheetStill>();
 for(const still of file.stills??[]){const jpg=`${dir}/${still.file}`;if(/^[a-z0-9-]+\.jpg$/.test(still.file)&&existsSync(jpg))images.set(still.id,{still,jpeg:readFileSync(jpg).toString('base64')});}
 return {file,images};
}
export const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const words=(s:string)=>s.trim().split(/\s+/).filter(Boolean).length;

/** Where a fact's text sits, in the reader's words: "Ocean", "Ocean → Evaporation", "the summary", "the story". */
function placeName(b:Built,key:string):string{
 const a=b.project.architecture,[kind,id]=key.split(/:(.*)/);
 if(kind==='summary')return 'the summary';
 if(kind==='concept')return a.nodes.find(n=>n.id===id)?.label??id;
 if(kind==='rel'){const e=a.edges.find(x=>x.id===id),l=(n:string)=>a.nodes.find(x=>x.id===n)?.label??n;return e?`${l(e.source)} → ${l(e.target)}`:id;}
 if(kind==='story')return `the story “${a.flows.find(f=>f.id===id)?.label??id}”`;
 return key;
}

function stillFigure(b:Built,s:SheetStill|undefined):string{
 const id=b.entry.id;
 if(!s)return `<p class="meta">No still of the 9:16 video in this build.</p>`;
 const x=s.still,node=b.project.architecture.nodes.find(n=>n.id===x.node)?.label??x.node;
 return `<figure class="still"><img src="data:image/jpeg;base64,${s.jpeg}" width="360" height="640" alt="${esc(`The 9:16 video at step ${x.step} of ${x.of}: ${node}`)}">
<figcaption>The 9:16 video at step ${x.step} of ${x.of} (${esc(node)}): one frame of the export, drawn by ${esc(x.tree??"an unnamed tree")}. In the 1080 x 1920 frame, this component's label is ${x.labelPx} px tall (the gate is ${MIN_LABEL_PX} px; the captions' is 26 px), and the smallest text of the diagram in view is ${x.smallestPx} px. Look at it on your phone.
<label class="readable"><input type="checkbox" data-readable="${esc(id)}"><span>On my phone, the caption, the label and the picture are easy to read.</span></label></figcaption></figure>`;
}

/** The reader's own words that a fact covers, under the place they sit: what the owner confirms, not a paraphrase. A
 *  text that is already the place's name (a concept's label, a story's label) is not repeated. */
function coveredText(b:Built,key:string,items:ReadonlyMap<string,string[]>):string{
 const a=b.project.architecture,[kind,id]=key.split(/:(.*)/),place=placeName(b,key);
 const named=kind==='concept'?a.nodes.find(n=>n.id===id)?.label:kind==='story'?a.flows.find(x=>x.id===id)?.label:undefined;
 const texts=(items.get(key)??[]).filter(t=>t!==named);
 return `<li><span class="place">${esc(place)}</span>${texts.map(t=>` <q>${esc(t)}</q>`).join('')}</li>`;
}

function templateSection(b:Built,f:FactsFile,still?:SheetStill):string{
 const a=b.project.architecture,id=b.entry.id,sources=new Map(f.sources.map(s=>[s.id,s])),label=(n:string)=>a.nodes.find(x=>x.id===n)?.label??n;
 const slots=a.view?.slots??{},pictures=new Map(b.pictures.map(p=>[p.concept,p])),items=textItems(b);
 const facts=f.facts.map(x=>`<li class="fact"><label><input type="checkbox" data-fact="${esc(`${id}/${x.id}`)}"><span class="claim">${esc(x.claim)}</span></label>
${x.note?`<p class="look"><b>Look closely:</b> ${esc(x.note)}</p>`:''}
<p class="sub">The reader's words it covers</p><ul class="covers">${x.on.map(k=>coveredText(b,k,items)).join('')}</ul>
<p class="sub">Sources</p><ul class="sources">${x.sources.map(s=>sources.get(s)!).map(s=>`<li><a href="${esc(s.url)}" rel="noreferrer noopener" target="_blank">${esc(s.title)}</a> <span class="by">${esc(s.by)}${s.where?`, ${esc(s.where)}`:''}</span></li>`).join('')}</ul></li>`).join('\n');
 const steps=b.schedule.steps.map((s,i)=>{const text=b.steps[i]?.text??'';return `<li><span class="node">${esc(label(s.node))}</span> ${esc(text)} <span class="meta">${words(text)} words, ${(s.read-s.reveal).toFixed(1)} s</span></li>`;}).join('\n');
 const concepts=a.nodes.map(n=>{const p=pictures.get(n.id),pic=p?.shape?(p.drawn?`kit shape <code>${esc(p.shape)}</code>`:`icon <code>${esc(p.icon)}</code>; planned kit shape <code>${esc(p.shape)}</code> once it passes`):`icon <code>${esc(p?.icon??n.icon??'')}</code>`;
  return `<li><b>${esc(n.label)}</b>${Object.hasOwn(slots,n.id)?` <span class="slot">${esc(slots[n.id])}</span>`:''}${n.description?` — ${esc(n.description)}`:''}<br><span class="meta">Picture: ${pic}</span></li>`;}).join('\n');
 const rels=a.edges.filter(e=>items.has(`rel:${e.id}`)).map(e=>`<li>${esc(label(e.source))} → ${esc(label(e.target))}${e.label?`: <i>${esc(e.label)}</i>`:''}${(a.view?.feedback??[]).includes(e.id)?' <span class="meta">(loops back)</span>':''}${e.say?`<br>“${esc(e.say)}”`:''}</li>`).join('\n');
 const lanes=a.boundaries.length?`<p><b>Lanes:</b> ${a.boundaries.map(x=>esc(x.label)).join(', ')}</p>`:'';
 const stories=a.flows.filter(x=>b.stories.includes(x.id)).map(x=>`<p><b>Story:</b> ${esc(x.label)}${x.description?` — ${esc(x.description)}`:''}</p>`).join('');
 const factsSha=factsSha256(f);
 return `<section id="t-${esc(id)}" data-template="${esc(id)}" data-sha="${esc(b.textSha256)}" data-facts="${esc(factsSha)}">
<h2>${esc(b.entry.title)}</h2>
<p class="meta">${esc(b.entry.kind)} · ${esc(b.entry.subject)} · ${b.schedule.steps.length} steps · ${b.seconds916.toFixed(1)} s at 9:16 · text sha256 <code title="${esc(b.textSha256)}">${esc(b.textSha256.slice(0,12))}</code> · facts sha256 <code title="${esc(factsSha)}">${esc(factsSha.slice(0,12))}</code> · <span class="count" data-count="${esc(id)}">0 of ${f.facts.length}</span> confirmed</p>
${stillFigure(b,still)}
<h3>Facts to confirm</h3>
<ol class="facts">
${facts}
</ol>
<label class="note">Notes on this template (what is wrong, and what it should say)<textarea data-note="${esc(id)}" rows="3"></textarea></label>
<details><summary>The narration, as the captions show it</summary><ol class="steps">
${steps}
</ol></details>
<details><summary>Everything the reader sees</summary>
<p><b>Title:</b> ${esc(a.title)}</p><p><b>Summary:</b> ${esc(a.summary)}</p>${lanes}${stories}
<h4>Concepts</h4><ul class="plain">
${concepts}
</ul>
<h4>Links</h4><ul class="plain">
${rels}
</ul></details>
</section>`;
}

const STYLE=`:root{--bg:#fbfaf7;--fg:#1d1d1b;--muted:#5e5b55;--line:#dedad2;--card:#ffffff;--accent:#2b5fab;--ok:#2d7a46;--warn:#b26a00;--warnbg:#fff6e5;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#141413;--fg:#ecebe6;--muted:#a9a69d;--line:#3a3935;--card:#1e1e1c;--accent:#86b2f0;--ok:#79c48f;--warn:#e0a54a;--warnbg:#2a2214;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#141413;--fg:#ecebe6;--muted:#a9a69d;--line:#3a3935;--card:#1e1e1c;--accent:#86b2f0;--ok:#79c48f;--warn:#e0a54a;--warnbg:#2a2214;color-scheme:dark}
*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:760px;margin:0 auto;padding:16px}h1{font-size:1.5rem;margin:.5rem 0}h2{font-size:1.25rem;margin:0 0 .25rem}h3{font-size:1.05rem;margin:1rem 0 .5rem}h4{margin:.75rem 0 .25rem}
section{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px;margin:16px 0}a{color:var(--accent);overflow-wrap:anywhere}
.meta,.by{color:var(--muted);font-size:.875rem}
p.sub{margin:.4rem 0 0 2rem;font-size:.75rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}ul.covers{margin:.15rem 0 0 2rem;padding-left:1rem;font-size:.875rem;color:var(--muted)}ul.covers li{margin:.15rem 0}ul.covers .place{font-weight:600;color:var(--fg)}ul.covers q{color:var(--fg)}
p.look{margin:.35rem 0 0 2rem;padding:.4rem .6rem;border-left:3px solid var(--warn);background:var(--warnbg);font-size:.875rem;border-radius:0 6px 6px 0}code{font-size:.85em;overflow-wrap:anywhere}
ol.facts{padding-left:1.25rem}li.fact{margin:0 0 .9rem}li.fact label{display:flex;gap:.6rem;align-items:flex-start;cursor:pointer}
li.fact input{width:1.35rem;height:1.35rem;margin:.15rem 0 0;flex:none;accent-color:var(--ok)}li.fact input:checked+.claim{color:var(--ok)}
ul.sources{margin:.15rem 0 0 2rem;padding-left:1rem}ul.plain{padding-left:1.1rem}ul.plain li{margin:.35rem 0}.node{font-weight:600}.slot{border:1px solid var(--line);border-radius:4px;padding:0 .3rem;font-size:.8rem}
.note{display:block;margin-top:.75rem;font-size:.9rem;color:var(--muted)}textarea{display:block;width:100%;margin-top:.25rem;font:inherit;color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:.5rem}
details{margin-top:.75rem}summary{cursor:pointer;font-weight:600}nav ul{padding-left:1.1rem}nav li{margin:.2rem 0}
.bar{position:sticky;bottom:0;background:var(--bg);border-top:1px solid var(--line);padding:12px 16px;display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center}
button{font:inherit;padding:.55rem 1rem;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--fg);cursor:pointer}button.primary{background:var(--accent);color:var(--bg);border-color:var(--accent)}
#answers{margin-top:.5rem}
figure.still{margin:.75rem 0;display:flex;flex-direction:column;align-items:center;gap:.5rem}figure.still img{width:100%;max-width:360px;height:auto;border:1px solid var(--line);border-radius:8px;background:#fff}
figure.still figcaption{font-size:.875rem;color:var(--muted);max-width:360px}label.readable{display:flex;gap:.6rem;align-items:flex-start;margin-top:.4rem;color:var(--fg);cursor:pointer}label.readable input{width:1.35rem;height:1.35rem;margin:.1rem 0 0;flex:none;accent-color:var(--ok)}`;

const SCRIPT=`(function(){
var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
var sections=[].slice.call(document.querySelectorAll('section[data-template]'));
function key(s,suffix){return 'template-review:'+s.dataset.template+':'+s.dataset.sha.slice(0,12)+':'+s.dataset.facts.slice(0,12)+':'+suffix}
function count(s){var boxes=s.querySelectorAll('input[data-fact]'),n=0;for(var i=0;i<boxes.length;i++)if(boxes[i].checked)n++;var c=document.querySelectorAll('[data-count="'+s.dataset.template+'"]');for(var j=0;j<c.length;j++)c[j].textContent=n+' of '+boxes.length;}
sections.forEach(function(s){
 [].forEach.call(s.querySelectorAll('input[data-fact]'),function(b){b.checked=store.get(key(s,b.dataset.fact))==='1';b.addEventListener('change',function(){store.set(key(s,b.dataset.fact),b.checked?'1':'0');count(s);});});
 var note=s.querySelector('textarea[data-note]');note.value=store.get(key(s,'note'))||'';note.addEventListener('input',function(){store.set(key(s,'note'),note.value);});
 var read=s.querySelector('input[data-readable]');if(read){read.checked=store.get(key(s,'readable'))==='1';read.addEventListener('change',function(){store.set(key(s,'readable'),read.checked?'1':'0');});}
 count(s);
});
document.getElementById('copy').addEventListener('click',function(){
 var lines=['Template fact review'];
 sections.forEach(function(s){
  var boxes=[].slice.call(s.querySelectorAll('input[data-fact]')),open=boxes.filter(function(b){return !b.checked}).map(function(b){return b.dataset.fact.split('/')[1]});
  var note=s.querySelector('textarea[data-note]').value.trim(),read=s.querySelector('input[data-readable]');
  lines.push(s.dataset.template+' (text '+s.dataset.sha.slice(0,12)+', facts '+s.dataset.facts.slice(0,12)+'): '+(boxes.length-open.length)+' of '+boxes.length+' confirmed'+(open.length?'; not confirmed: '+open.join(', '):'')+(read?'; readable on a phone: '+(read.checked?'yes':'not confirmed'):'')+(note?'; note: '+note.replace(/\\s+/g,' '):''));
 });
 var out=document.getElementById('answers');out.hidden=false;out.value=lines.join('\\n');out.select();
 try{navigator.clipboard.writeText(out.value).then(function(){document.getElementById('copy').textContent='Copied';},function(){});}catch(e){}
});
})();`;

/** The sheet, as one HTML page. `commit` names the build it shows; `stills` holds each template's 9:16 still. */
export function sheetHtml(items:{built:Built;facts:FactsFile}[],commit='',stills:ReadonlyMap<string,SheetStill>=new Map()):string{
 const total=items.reduce((n,x)=>n+x.facts.facts.length,0);
 const nav=items.map(({built:b,facts:f})=>`<li><a href="#t-${esc(b.entry.id)}">${esc(b.entry.title)}</a> <span class="meta"><span data-count="${esc(b.entry.id)}">0 of ${f.facts.length}</span></span></li>`).join('\n');
 return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Template fact review</title><style>${STYLE}</style></head>
<body><main>
<h1>Template fact review</h1>
<p>${items.length} templates, ${total} facts. For each template, read each fact, the reader's words it covers (in quotes under it), and its source. Tick the fact when the source supports it and the words say it right. Where a fact says <b>Look closely</b>, read that first. If a fact is wrong or unclear, leave it unticked and say why in the notes. Then look at the still of its 9:16 video on your phone, and tick it if it is easy to read. When you are done, press <b>Copy my answers</b> and paste the text back.</p>
<p class="meta">The links were written without opening them: the build has no network. A link that does not open, or that does not say what the fact says, means the fact stays unticked. Your ticks are kept in this browser only. Each template's text and facts are pinned by their sha256: if either changes, that template comes back for review. Pictures do not need review: a kit shape swap changes the picture, not the text.${commit?` Built from ${esc(commit)}.`:''}</p>
<nav><ul>
${nav}
</ul></nav>
${items.map(x=>templateSection(x.built,x.facts,stills.get(x.built.entry.id))).join('\n')}
<section><h2>Your answers</h2><p class="meta">Press <b>Copy my answers</b>. The text below is copied too, so you can paste it into the chat.</p><textarea id="answers" rows="8" hidden aria-label="Your answers" readonly></textarea></section>
</main>
<div class="bar"><button id="copy" class="primary" type="button">Copy my answers</button></div>
<script>${SCRIPT}</script>
</body></html>
`;
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
 let commit='';try{commit=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim();}catch{}
 const built=buildTemplates().built,items=built.map(b=>({built:b,facts:readFacts(b.entry.id)})),stills=readStills();
 const problems=stills?[...stillProblems(built,stills.file),...built.filter(b=>!stills.images.has(b.entry.id)).map(b=>`${b.entry.id}: its still's image is missing`)]:['no stills'];
 if(problems.length){console.error(`template-sheet: ${problems.join('; ')}. Make the stills first: npm run -s export:templates -- --stills`);process.exit(1);}
 mkdirSync('outputs/p3-review',{recursive:true});writeFileSync(SHEET,sheetHtml(items,commit,stills!.images));
 console.log(`template-sheet: wrote ${SHEET}: ${items.length} templates, ${items.reduce((n,x)=>n+x.facts.facts.length,0)} facts, ${stills!.images.size} stills (Chromium ${stills!.file.chromium??'?'}).`);
}
