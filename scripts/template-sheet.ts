import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {buildTemplates,readFacts,textItems,type Built,type FactsFile} from './build-templates.ts';

/** The owner's fact review of the tier-0 templates (P3 plan WS-F step 4; fast track 1.5: the owner reviews all 10, no
 *  paid reviewer). One self-contained page, readable on a phone: for each template its facts to confirm (a checkbox
 *  each, with the text it covers and its sources), the narration as the captions show it, and every piece of text a
 *  reader sees, with each concept's picture. Ticks and notes stay in the viewer's own browser (localStorage, keyed by
 *  the text's sha256, so a changed text starts fresh), and "Copy my answers" gives a plain-text summary to paste back.
 *    node --import tsx scripts/template-sheet.ts      writes outputs/p3-review/templates.html
 *  check-templates renders it in memory and checks that every fact, source link and narrated step is on it. */
export const SHEET='outputs/p3-review/templates.html';
export const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const words=(s:string)=>s.trim().split(/\s+/).filter(Boolean).length;

/** Where a fact's text sits, in the reader's words: "Ocean", "Ocean → Evaporation", "the summary", "the story". */
function placeName(b:Built,key:string):string{
 const a=b.project.architecture,[kind,id]=key.split(/:(.*)/s);
 if(kind==='summary')return 'the summary';
 if(kind==='concept')return a.nodes.find(n=>n.id===id)?.label??id;
 if(kind==='rel'){const e=a.edges.find(x=>x.id===id),l=(n:string)=>a.nodes.find(x=>x.id===n)?.label??n;return e?`${l(e.source)} → ${l(e.target)}`:id;}
 if(kind==='story')return `the story “${a.flows.find(f=>f.id===id)?.label??id}”`;
 return key;
}

function templateSection(b:Built,f:FactsFile):string{
 const a=b.project.architecture,id=b.entry.id,sources=new Map(f.sources.map(s=>[s.id,s])),label=(n:string)=>a.nodes.find(x=>x.id===n)?.label??n;
 const slots=a.view?.slots??{},pictures=new Map(b.pictures.map(p=>[p.concept,p])),items=textItems(b);
 const facts=f.facts.map(x=>`<li class="fact"><label><input type="checkbox" data-fact="${esc(`${id}/${x.id}`)}"><span class="claim">${esc(x.claim)}</span></label>
<p class="where">In: ${x.on.map(k=>esc(placeName(b,k))).join('; ')}</p>
<ul class="sources">${x.sources.map(s=>sources.get(s)!).map(s=>`<li><a href="${esc(s.url)}" rel="noreferrer noopener" target="_blank">${esc(s.title)}</a> <span class="by">${esc(s.by)}${s.where?`, ${esc(s.where)}`:''}</span></li>`).join('')}</ul></li>`).join('\n');
 const steps=b.schedule.steps.map((s,i)=>{const text=b.steps[i]?.text??'';return `<li><span class="node">${esc(label(s.node))}</span> ${esc(text)} <span class="meta">${words(text)} words, ${(s.read-s.reveal).toFixed(1)} s</span></li>`;}).join('\n');
 const concepts=a.nodes.map(n=>{const p=pictures.get(n.id),pic=p?.shape?(p.drawn?`kit shape <code>${esc(p.shape)}</code>`:`icon <code>${esc(p.icon)}</code>; planned kit shape <code>${esc(p.shape)}</code> once it passes`):`icon <code>${esc(p?.icon??n.icon??'')}</code>`;
  return `<li><b>${esc(n.label)}</b>${Object.hasOwn(slots,n.id)?` <span class="slot">${esc(slots[n.id])}</span>`:''}${n.description?` — ${esc(n.description)}`:''}<br><span class="meta">Picture: ${pic}</span></li>`;}).join('\n');
 const rels=a.edges.filter(e=>items.has(`rel:${e.id}`)).map(e=>`<li>${esc(label(e.source))} → ${esc(label(e.target))}${e.label?`: <i>${esc(e.label)}</i>`:''}${(a.view?.feedback??[]).includes(e.id)?' <span class="meta">(loops back)</span>':''}${e.say?`<br>“${esc(e.say)}”`:''}</li>`).join('\n');
 const lanes=a.boundaries.length?`<p><b>Lanes:</b> ${a.boundaries.map(x=>esc(x.label)).join(', ')}</p>`:'';
 const stories=a.flows.filter(x=>b.stories.includes(x.id)).map(x=>`<p><b>Story:</b> ${esc(x.label)}${x.description?` — ${esc(x.description)}`:''}</p>`).join('');
 return `<section id="t-${esc(id)}" data-template="${esc(id)}" data-sha="${esc(b.textSha256)}">
<h2>${esc(b.entry.title)}</h2>
<p class="meta">${esc(b.entry.kind)} · ${esc(b.entry.subject)} · ${b.schedule.steps.length} steps · ${b.seconds916.toFixed(1)} s at 9:16 · text sha256 <code title="${esc(b.textSha256)}">${esc(b.textSha256.slice(0,12))}</code> · <span class="count" data-count="${esc(id)}">0 of ${f.facts.length}</span> confirmed</p>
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

const STYLE=`:root{--bg:#fbfaf7;--fg:#1d1d1b;--muted:#5e5b55;--line:#dedad2;--card:#ffffff;--accent:#2b5fab;--ok:#2d7a46;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#141413;--fg:#ecebe6;--muted:#a9a69d;--line:#3a3935;--card:#1e1e1c;--accent:#86b2f0;--ok:#79c48f;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#141413;--fg:#ecebe6;--muted:#a9a69d;--line:#3a3935;--card:#1e1e1c;--accent:#86b2f0;--ok:#79c48f;color-scheme:dark}
*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:760px;margin:0 auto;padding:16px}h1{font-size:1.5rem;margin:.5rem 0}h2{font-size:1.25rem;margin:0 0 .25rem}h3{font-size:1.05rem;margin:1rem 0 .5rem}h4{margin:.75rem 0 .25rem}
section{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px;margin:16px 0}a{color:var(--accent);overflow-wrap:anywhere}
.meta,.by,.where{color:var(--muted);font-size:.875rem}.where{margin:.25rem 0 0 2rem}code{font-size:.85em;overflow-wrap:anywhere}
ol.facts{padding-left:1.25rem}li.fact{margin:0 0 .9rem}li.fact label{display:flex;gap:.6rem;align-items:flex-start;cursor:pointer}
li.fact input{width:1.35rem;height:1.35rem;margin:.15rem 0 0;flex:none;accent-color:var(--ok)}li.fact input:checked+.claim{color:var(--ok)}
ul.sources{margin:.25rem 0 0 2rem;padding-left:1rem}ul.plain{padding-left:1.1rem}ul.plain li{margin:.35rem 0}.node{font-weight:600}.slot{border:1px solid var(--line);border-radius:4px;padding:0 .3rem;font-size:.8rem}
.note{display:block;margin-top:.75rem;font-size:.9rem;color:var(--muted)}textarea{display:block;width:100%;margin-top:.25rem;font:inherit;color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:.5rem}
details{margin-top:.75rem}summary{cursor:pointer;font-weight:600}nav ul{padding-left:1.1rem}nav li{margin:.2rem 0}
.bar{position:sticky;bottom:0;background:var(--bg);border-top:1px solid var(--line);padding:12px 16px;display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center}
button{font:inherit;padding:.55rem 1rem;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--fg);cursor:pointer}button.primary{background:var(--accent);color:var(--bg);border-color:var(--accent)}
#answers{margin-top:.5rem}`;

const SCRIPT=`(function(){
var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
var sections=[].slice.call(document.querySelectorAll('section[data-template]'));
function key(s,suffix){return 'template-review:'+s.dataset.template+':'+s.dataset.sha.slice(0,12)+':'+suffix}
function count(s){var boxes=s.querySelectorAll('input[data-fact]'),n=0;for(var i=0;i<boxes.length;i++)if(boxes[i].checked)n++;var c=document.querySelectorAll('[data-count="'+s.dataset.template+'"]');for(var j=0;j<c.length;j++)c[j].textContent=n+' of '+boxes.length;}
sections.forEach(function(s){
 [].forEach.call(s.querySelectorAll('input[data-fact]'),function(b){b.checked=store.get(key(s,b.dataset.fact))==='1';b.addEventListener('change',function(){store.set(key(s,b.dataset.fact),b.checked?'1':'0');count(s);});});
 var note=s.querySelector('textarea[data-note]');note.value=store.get(key(s,'note'))||'';note.addEventListener('input',function(){store.set(key(s,'note'),note.value);});
 count(s);
});
document.getElementById('copy').addEventListener('click',function(){
 var lines=['Template fact review'];
 sections.forEach(function(s){
  var boxes=[].slice.call(s.querySelectorAll('input[data-fact]')),open=boxes.filter(function(b){return !b.checked}).map(function(b){return b.dataset.fact.split('/')[1]});
  var note=s.querySelector('textarea[data-note]').value.trim();
  lines.push(s.dataset.template+' (text '+s.dataset.sha.slice(0,12)+'): '+(boxes.length-open.length)+' of '+boxes.length+' confirmed'+(open.length?'; not confirmed: '+open.join(', '):'')+(note?'; note: '+note.replace(/\\s+/g,' '):''));
 });
 var out=document.getElementById('answers');out.hidden=false;out.value=lines.join('\\n');out.select();
 try{navigator.clipboard.writeText(out.value).then(function(){document.getElementById('copy').textContent='Copied';},function(){});}catch(e){}
});
})();`;

/** The sheet, as one HTML page. `commit` names the build it shows. */
export function sheetHtml(items:{built:Built;facts:FactsFile}[],commit=''):string{
 const total=items.reduce((n,x)=>n+x.facts.facts.length,0);
 const nav=items.map(({built:b,facts:f})=>`<li><a href="#t-${esc(b.entry.id)}">${esc(b.entry.title)}</a> <span class="meta"><span data-count="${esc(b.entry.id)}">0 of ${f.facts.length}</span></span></li>`).join('\n');
 return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Template fact review</title><style>${STYLE}</style></head>
<body><main>
<h1>Template fact review</h1>
<p>${items.length} templates, ${total} facts. For each template, read each fact and open its source. Tick the fact when the source supports it. If a fact is wrong or unclear, leave it unticked and say why in the notes. When you are done, press <b>Copy my answers</b> and paste the text back.</p>
<p class="meta">The links were written without opening them: the build has no network. A link that does not open, or that does not say what the fact says, means the fact stays unticked. Your ticks are kept in this browser only. Each template's text is pinned by its sha256: if the text changes, that template comes back for review. Pictures do not need review: a kit shape swap changes the picture, not the text.${commit?` Built from ${esc(commit)}.`:''}</p>
<nav><ul>
${nav}
</ul></nav>
${items.map(x=>templateSection(x.built,x.facts)).join('\n')}
<section><h2>Your answers</h2><p class="meta">Press <b>Copy my answers</b>. The text below is copied too, so you can paste it into the chat.</p><textarea id="answers" rows="8" hidden aria-label="Your answers" readonly></textarea></section>
</main>
<div class="bar"><button id="copy" class="primary" type="button">Copy my answers</button></div>
<script>${SCRIPT}</script>
</body></html>
`;
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
 let commit='';try{commit=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim();}catch{}
 const items=buildTemplates().built.map(built=>({built,facts:readFacts(built.entry.id)}));
 mkdirSync('outputs/p3-review',{recursive:true});writeFileSync(SHEET,sheetHtml(items,commit));
 console.log(`template-sheet: wrote ${SHEET}: ${items.length} templates, ${items.reduce((n,x)=>n+x.facts.facts.length,0)} facts.`);
}
