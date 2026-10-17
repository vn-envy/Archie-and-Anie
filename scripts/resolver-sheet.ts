import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {catalog,iconGroups,type IconId} from '../lib/architecture/icon-catalog.ts';
import {isometryShape} from '../lib/architecture/isometry-assets.ts';
import {SOFTWARE_GROUPS} from '../lib/architecture/software.ts';

/** The owner's review sheet for the founder set (docs/strategy/p2-explain-foundation-plan.md D8, D15 step 0). It shows
 *  every concept with thumbnails of its accept and prohibit icons, folds the software family into one chip, and
 *  highlights every accept list that allows an exact match. It reads founder77.json and the catalogue only; it never
 *  runs the resolver, so the sheet cannot lead the review. Run:
 *    node --import tsx scripts/resolver-sheet.ts [--out ../outputs/p2-review/founder77.html] */
const arg=(k:string)=>{const i=process.argv.indexOf(k);return i<0?undefined:process.argv[i+1];};
const FILE='scripts/fixtures/resolver/founder77.json',outFile=arg('--out')??'../outputs/p2-review/founder77.html';
type FCase={id:string;source:string;example:string;label:string;description:string;domain:string;role:string;accept:string[];prohibit:string[];split:'dev'|'heldout'|'extra'};
const raw=readFileSync(FILE,'utf8'),set=JSON.parse(raw) as {reviewedBy:string;cases:FCase[]};
const SOFTWARE=SOFTWARE_GROUPS.flatMap(g=>[...iconGroups[g]]) as IconId[],softwareSet=new Set<string>(SOFTWARE);
const groupOf=new Map<string,string>();for(const [g,ids] of Object.entries(iconGroups))for(const id of ids)groupOf.set(id,g);
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const used=new Set<IconId>();
const thumb=(id:string,tone:'ok'|'no')=>{used.add(id as IconId);const c=catalog[id as IconId];
 return `<figure class="t ${tone}" title="${esc(`${id} — ${c.label} (${groupOf.get(id)})\n${c.meaning}`)}"><svg viewBox="0 0 130 130" aria-hidden="true"><use href="#i-${id}" width="130" height="130"/></svg><figcaption><b>${esc(c.label)}</b><code>${id}</code></figcaption></figure>`;};
const allowsExact=(c:FCase)=>c.accept.some(a=>a!=='generic');
const familyFull=(c:FCase)=>SOFTWARE.every(id=>c.prohibit.includes(id));
const examples=[...new Set(set.cases.map(c=>`${c.source}:${c.example}`))];
const row=(c:FCase)=>{
 const own=c.prohibit.filter(id=>!(familyFull(c)&&softwareSet.has(id)));
 const accept=c.accept.map(a=>a==='generic'?'<span class="chip generic" title="A generic (neutral role) result is acceptable">generic</span>':thumb(a,'ok')).join('');
 const prohibit=own.map(id=>thumb(id,'no')).join('')+(familyFull(c)?`<span class="chip family" title="Every icon in the groups ${SOFTWARE_GROUPS.join(', ')}; see the reference at the end">+ ${SOFTWARE.length} software-family icons</span>`:'');
 return `<tr class="${allowsExact(c)?'exact':''}" id="${c.id}"><td class="id"><code>${c.id}</code><span class="split ${c.split}">${c.split}</span>${allowsExact(c)?'<span class="flag">exact allowed</span>':''}</td>
<td class="concept"><b>${esc(c.label)}</b><span class="desc">${c.description?esc(c.description):'<i>no description in list B</i>'}</span><span class="meta">${esc(c.role)} · ${esc(c.domain)}</span></td>
<td data-h="Accept"><div class="icons">${accept}</div></td><td data-h="Prohibit"><div class="icons">${prohibit||'<span class="none">none</span>'}</div></td></tr>`;};
const sections=examples.map(key=>{const [source,example]=key.split(':'),cs=set.cases.filter(c=>c.source===source&&c.example===example);
 return `<section><h2>${esc(example.replace(/_/g,' '))} <small>${source==='founder-b'?'list B extras':`list A · domain ${esc(cs[0].domain)}`} · ${cs.length} concept${cs.length>1?'s':''}</small></h2>
<table><thead><tr><th>Case</th><th>Concept</th><th>Accept (exact is right)</th><th>Prohibit (wrong at any status)</th></tr></thead><tbody>${cs.map(row).join('\n')}</tbody></table></section>`;}).join('\n');
const reference=`<section><h2>Reference: the software family <small>${SOFTWARE.length} icons, prohibited on every concept whose domain is not software or ai</small></h2><div class="grid">${SOFTWARE.map(id=>thumb(id,'no')).join('')}</div></section>`;
const main=set.cases.filter(c=>c.split!=='extra');
const stats={exact:set.cases.filter(allowsExact).length,heldout:main.filter(c=>c.split==='heldout').length,dev:main.filter(c=>c.split==='dev').length};
const symbols=[...used].sort().map(id=>`<symbol id="i-${id}" viewBox="-65 -65 130 130">${isometryShape(id,false)}</symbol>`).join('');
const sha=createHash('sha256').update(raw).digest('hex').slice(0,16);
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Founder set review</title>
<style>
:root{--bg:#fbfaf7;--ink:#1d1d1b;--soft:#6b6a65;--line:#e4e1d8;--ok:#1f7a4d;--okbg:#eaf5ee;--no:#a33a2a;--nobg:#fbecea;--mark:#fff4d6;--markline:#d9a520}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1280px;margin:0 auto;padding:24px 16px 64px}h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:32px 0 8px;text-transform:capitalize}h2 small{font-size:13px;font-weight:400;color:var(--soft);text-transform:none;margin-left:6px}
.intro{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));margin:16px 0}.box{background:#fff;border:1px solid var(--line);border-radius:8px;padding:12px 14px}.box h3{margin:0 0 6px;font-size:14px}.box p,.box ol,.box ul{margin:4px 0;padding-left:18px}.box p{padding:0}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:8px;overflow:hidden}th{text-align:left;font-size:12px;color:var(--soft);font-weight:600;padding:8px;border-bottom:1px solid var(--line);background:#f5f3ee}
td{vertical-align:top;padding:8px;border-bottom:1px solid var(--line)}tr.exact td{background:var(--mark)}tr.exact td.id{box-shadow:inset 4px 0 0 var(--markline)}
td.id{width:92px}td.id code{font-weight:600;display:block}td.concept{width:24%}td.concept b{display:block;font-size:15px}.desc{display:block}.meta{display:block;color:var(--soft);font-size:12px;margin-top:2px}
.split,.flag{display:inline-block;font-size:11px;border-radius:999px;padding:0 7px;margin-top:4px;border:1px solid var(--line);background:#fff}.split.heldout{border-color:#8a76c9;color:#5a479c}.split.extra{border-color:#2f7fb8;color:#215f8b}.flag{border-color:var(--markline);background:#fff;color:#7a5a00}
.icons{display:flex;flex-wrap:wrap;gap:6px;align-items:flex-start}
.t{margin:0;width:96px;border:1px solid var(--line);border-radius:6px;padding:4px;background:#fff;text-align:center}.t svg{width:56px;height:56px;display:block;margin:0 auto}.t figcaption{font-size:11px;line-height:1.25}.t figcaption b{display:block;font-weight:600}.t code{color:var(--soft);font-size:10px;word-break:break-all}
.t.ok{border-color:#9fd1b3;background:var(--okbg)}.t.no{border-color:#e6b0a8;background:var(--nobg)}.chip{display:inline-block;border-radius:6px;padding:6px 8px;font-size:12px;border:1px dashed var(--line);background:#fff;align-self:center}.chip.generic{border-color:#9fd1b3;color:var(--ok)}.chip.family{border-color:#e6b0a8;color:var(--no)}.none{color:var(--soft);font-size:12px;align-self:center}
.grid{display:flex;flex-wrap:wrap;gap:6px}footer{margin-top:32px;color:var(--soft);font-size:12px}
@media (max-width:760px){table,thead,tbody,tr,td,th{display:block}thead{display:none}td.id,td.concept{width:auto}td[data-h]::before{content:attr(data-h);display:block;font-size:11px;color:var(--soft);margin-bottom:4px}}
</style></head><body><svg width="0" height="0" style="position:absolute" aria-hidden="true">${symbols}</svg><main>
<h1>Founder set review</h1>
<p>${main.length} concepts from list A and ${set.cases.length-main.length} list-B extras, for the icon resolver's exit 1 (plan D8, D15). ${stats.dev} dev, ${stats.heldout} held out. ${stats.exact} accept lists allow an exact match; they are highlighted. Reviewer so far: ${set.reviewedBy?esc(set.reviewedBy):'<b>none</b>'}.</p>
<div class="intro">
<div class="box"><h3>What to check</h3><ol><li>Every <b>prohibit</b> list: each icon there would change the concept's meaning, so picking it fails at any status.</li><li>Every highlighted <b>accept</b> list: each icon there is right to draw with the status <i>exact</i>. Anything not listed counts as a wrong-exact if the resolver calls it exact.</li></ol></div>
<div class="box"><h3>How the lists are scored</h3><ul><li>Prohibited = the chosen icon is in prohibit, whatever its status.</li><li>Wrong-exact = status exact and the icon is not in accept. <i>generic</i> in accept means a neutral result is fine.</li><li>Needs-review and generic results are judged against prohibit only.</li><li>${set.cases.filter(c=>c.accept.includes('generic')).length} of ${set.cases.length} accept lists include <i>generic</i>, so a generic result is never wrong-exact there and <i>generic</i> changes only the acceptable count. Drop it where a neutral icon would itself be wrong.</li><li>Exit 1: 0 prohibited and 0 wrong-exact on the 77; 0 prohibited on the 3 extras.</li></ul></div>
<div class="box"><h3>How to answer</h3><p>Reply with the case id and the change, for example “f27 accept: add operator” or “f05 prohibit: drop prism”, or “approved as is”. The freeze commit applies your changes and records you in <code>reviewedBy</code>. The lists were written from the concept text and the catalogue only; the resolver's picks are not on this sheet.</p></div>
</div>
${sections}
${reference}
<footer>Generated by scripts/resolver-sheet.ts from ${FILE} (sha256 ${sha}…). Hover a thumbnail for its catalogue meaning. Light-theme artwork from the library.</footer>
</main></body></html>
`;
mkdirSync(dirname(outFile),{recursive:true});
writeFileSync(outFile,html);
console.log(`Wrote ${outFile}: ${set.cases.length} cases, ${used.size} distinct icons, ${(html.length/1024).toFixed(0)} KB.`);
