import assert from 'node:assert/strict';
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolveIcon,THRESHOLDS,type IconResolution} from '../lib/ir/resolve-icon.ts';

/** Icon resolver (G1.4) against the labelled trap set, and agreement with the reviewed icons in
 *  the shipped examples. Run: node --import tsx scripts/check-resolver.ts [--split dev|heldout|all]
 *  [--write docs/evaluations/icon-resolver-2026-09-27] [--verbose]. The gate is prohibited
 *  mappings = 0 on every split; statuses and agreement are reported, not gated. */
const arg=(k:string)=>{const i=process.argv.indexOf(k);return i<0?undefined:process.argv[i+1];};
const split=arg('--split')??'all',out=arg('--write'),verbose=process.argv.includes('--verbose');
type Case={id:string;source:string;label:string;description:string;domain:string;role:string;accept:string[];prohibit:string[];split:'dev'|'heldout'};
const traps:Case[]=JSON.parse(readFileSync('scripts/fixtures/resolver/traps.json','utf8')).cases;
const rows=traps.filter(c=>split==='all'||c.split===split).map(c=>{
 const r=resolveIcon({label:c.label,description:c.description,domain:c.domain,role:c.role as never});
 const prohibited=c.prohibit.includes(r.icon);
 const acceptable=c.accept.includes(r.icon)||(r.status==='generic'&&c.accept.includes('generic'));
 return {...c,icon:r.icon,status:r.status,score:r.score,candidates:r.candidates.map(x=>`${x.icon}:${x.score}`).join(' '),prohibited,acceptable};
});
const tally=(rs:typeof rows)=>({cases:rs.length,prohibited:rs.filter(r=>r.prohibited).length,acceptable:rs.filter(r=>r.acceptable).length,exact:rs.filter(r=>r.status==='exact').length,review:rs.filter(r=>r.status==='needs-review').length,generic:rs.filter(r=>r.status==='generic').length});
const bySplit={dev:tally(rows.filter(r=>r.split==='dev')),heldout:tally(rows.filter(r=>r.split==='heldout'))};
if(verbose)for(const r of rows)console.log(`${r.prohibited?'✗':r.acceptable?'✓':'·'} ${r.id} ${r.split.padEnd(7)} ${r.label.padEnd(28)} → ${r.icon.padEnd(15)} ${r.status.padEnd(12)} ${r.candidates}`);

// Agreement with the icons in the shipped examples (V3 reviewed, benchmark and Dify examples). The
// examples were authored by the model and then reviewed, so this measures consistency with
// accepted output, not truth; the resolver gets no domain, only label, description and kind.
const agreement:{project:string;label:string;shipped:string;resolved:string;status:string}[]=[];
for(const f of readdirSync('public/examples').filter(f=>f.endsWith('.json')&&f!=='deno.json')){
 const {architecture:a}=JSON.parse(readFileSync(`public/examples/${f}`,'utf8'));
 // Document context stands in for the domain an extractor states per concept.
 const context=[a?.title,a?.summary,...(a?.nodes??[]).map((n:{label:string})=>n.label)].join(' ');
 for(const n of a?.nodes??[]){if(!n.icon)continue;const r:IconResolution=resolveIcon({label:n.label,description:n.description,kind:n.kind,context});agreement.push({project:f.replace('.json',''),label:n.label,shipped:n.icon,resolved:r.icon,status:r.status});}
}
const agree=(xs:typeof agreement)=>({nodes:xs.length,same:xs.filter(x=>x.shipped===x.resolved).length,exact:xs.filter(x=>x.status==='exact').length,exactSame:xs.filter(x=>x.status==='exact'&&x.shipped===x.resolved).length,review:xs.filter(x=>x.status==='needs-review').length,generic:xs.filter(x=>x.status==='generic').length});
const summary={thresholds:THRESHOLDS,traps:bySplit,examples:{all:agree(agreement),v3:agree(agreement.filter(x=>x.project.startsWith('v3-')))}};
console.log(JSON.stringify(summary));
if(out){mkdirSync(out,{recursive:true});writeFileSync(`${out}/traps.json`,JSON.stringify(rows,null,1));writeFileSync(`${out}/agreement.json`,JSON.stringify(agreement,null,1));writeFileSync(`${out}/summary.json`,JSON.stringify(summary,null,1));}
// Determinism: the same concept always resolves the same way.
assert.deepEqual(resolveIcon({label:'Calm buffer',description:'x',domain:'mind'}),resolveIcon({label:'Calm buffer',description:'x',domain:'mind'}));
for(const r of rows)if(r.prohibited)console.error(`PROHIBITED ${r.id} ${r.label} → ${r.icon}`);
assert.equal(rows.filter(r=>r.prohibited).length,0,'prohibited mappings');
console.log(`PASS: icon resolver — 0 prohibited mappings on ${rows.length} trap cases (${split}); needs-review ${rows.filter(r=>r.status==='needs-review').length}/${rows.length}.`);
