import fs from 'node:fs';
const rubric=JSON.parse(fs.readFileSync('scripts/benchmark/semantic-rubric.json','utf8'));
const report=JSON.parse(fs.readFileSync('public/benchmark.json','utf8'));
const reviews=[];
for(const r of report.repositories){
 const matches=report.records.filter(x=>x.id===r.id&&x.passed).map(x=>{const a=JSON.parse(fs.readFileSync(`../outputs/benchmark/${r.id}-${x.iteration}.json`)).architecture;const text=a.nodes.map(n=>`${n.label} ${n.description}`).join(' ');const checks=rubric[r.id].requiredConcepts.map(pattern=>({pattern,found:new RegExp(pattern,'i').test(text)}));return {iteration:x.iteration,checks,passed:checks.every(c=>c.found)};});
 reviews.push({id:r.id,rubric:rubric[r.id].review,conceptChecks:matches});
}
fs.writeFileSync('../outputs/benchmark/concept-review.json',JSON.stringify({reviews,scope:'Keyword concept coverage only. This is not an automated semantic correctness score.'},null,2));console.log(reviews.map(r=>({id:r.id,conceptPasses:r.conceptChecks.filter(c=>c.passed).length,runs:r.conceptChecks.length})));
