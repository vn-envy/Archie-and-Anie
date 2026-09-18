import assert from 'node:assert/strict';
import {validateArchitecture} from '../../lib/architecture/model.ts';
import {renderSvg,renderHtml,layout} from '../../lib/architecture/render.ts';
const a={title:'Test <script>',summary:'Untrusted & escaped',nodes:[{id:'a',label:'A </text><script>x</script>',kind:'service',description:'A',evidence:'Component A'},{id:'b',label:'B',kind:'database',description:'B',evidence:'Component B'}],edges:[{id:'ab',source:'a',target:'b',label:'write',kind:'storage',evidence:'A writes B',inferred:false},{id:'ba',source:'b',target:'a',label:'reply',kind:'request',evidence:'B returns A',inferred:false}],flows:[{id:'f',label:'Flow',description:'Cycle',edgeIds:['ab','ba']}],notes:[]};
validateArchitecture(a,'Component A, Component B. A writes B; B returns A');
assert.throws(()=>validateArchitecture({...a,edges:[{...a.edges[0],target:'missing'}]}));
assert.throws(()=>validateArchitecture({...a,nodes:[a.nodes[0],a.nodes[0]]}));
assert.throws(()=>validateArchitecture(a,'Fabricated evidence'));
assert.throws(()=>validateArchitecture({...a,flows:[{...a.flows[0],edgeIds:['missing']}]}));
const svg=renderSvg(a,{animated:true});assert(!svg.includes('<script>'));assert(svg.includes('&lt;script&gt;'));assert(svg.includes('animateMotion'));assert(svg.includes('prefers-reduced-motion'));assert(!renderSvg(a).includes('animateMotion'));
const p=layout(a);assert(Number.isFinite(p.width)&&p.width>0);assert(Number.isFinite(p.height)&&p.height>0);
assert(!renderHtml(a).includes('<title>Test <script>'));
// Evidence resolution: components stay strict, connections degrade rather than discard the graph.
const {resolveEvidence}=await import('../../lib/architecture/generate.ts');
const src=['Component A talks to B.','','Component B stores things.'];
const graph=()=>({nodes:[{id:'a',label:'A',kind:'service',description:'A',evidence:1},{id:'b',label:'B',kind:'database',description:'B',evidence:3}],
 edges:[{id:'ab',source:'a',target:'b',label:'writes',kind:'storage',evidence:1,inferred:false},
        {id:'ba',source:'b',target:'a',label:'replies',kind:'request',evidence:2,inferred:false}],flows:[],notes:[]});
const g=graph();
assert.equal(resolveEvidence(g,src),1,'the edge citing a blank line should be downgraded');
assert.equal(g.edges[0].inferred,false,'a verifiable edge stays solid');
assert.equal(g.edges[0].evidence,'Component A talks to B.','a verifiable edge keeps its cited line');
assert.equal(g.edges[1].inferred,true,'an unverifiable edge becomes an interpretation');
assert.equal(g.edges[1].evidence,'','a downgraded edge carries no evidence');
// A component citing a blank line is still fatal: there is no honest fallback for a fabricated component.
const bad=graph();bad.nodes[1].evidence=2;
assert.throws(()=>resolveEvidence(bad,src),/Component needs a valid nonempty evidence line/);
// Out-of-range and non-integer citations degrade the same way.
const wild=graph();wild.edges[0].evidence=99;wild.edges[1].evidence='L2';
assert.equal(resolveEvidence(wild,src),2);
assert(wild.edges.every(e=>e.inferred&&e.evidence===''));
// An edge already declaring itself inferred with evidence 0 is untouched and not counted.
const dec=graph();dec.edges[1].inferred=true;dec.edges[1].evidence=0;
assert.equal(resolveEvidence(dec,src),0);
// Regions house components rather than being one, and are grounded like everything else.
const {layout:layoutFn,renderSvg:renderFn}=await import('../../lib/architecture/render.ts');
const rNode=(id,label)=>({id,label,kind:'service',description:'A component.',evidence:`${label} is described here`});
const region=()=>({title:'Regions',summary:'Two zones inside one network boundary.',
 nodes:[rNode('a','Alpha'),rNode('b','Bravo'),rNode('c','Charlie'),rNode('d','Delta')],
 edges:[{id:'ab',source:'a',target:'b',label:'calls',kind:'request',evidence:'Alpha calls Bravo',inferred:false},
        {id:'cd',source:'c',target:'d',label:'calls',kind:'request',evidence:'Charlie calls Delta',inferred:false}],
 boundaries:[{id:'net',label:'Network',parent:'',nodeIds:[],evidence:'Network boundary'},
             {id:'z1',label:'Zone one',parent:'net',nodeIds:['a','b'],evidence:'Zone one holds these'},
             {id:'z2',label:'Zone two',parent:'net',nodeIds:['c','d'],evidence:'Zone two holds these'}],
 flows:[{id:'f',label:'Path',description:'A call.',edgeIds:['ab','cd']}],notes:[]});
const rDoc=['Alpha is described here','Bravo is described here','Charlie is described here','Delta is described here','Echo is described here',
 'Network boundary','Zone one holds these','Zone two holds these','Alpha calls Bravo','Charlie calls Delta'].join('\n');
const withRegions=validateArchitecture(region(),rDoc);
const laid=layoutFn(withRegions);
assert.equal(laid.boxes.length,3,'all three regions should be drawn');
assert.equal(laid.boxes[0].depth,0,'the parent must be painted first or it covers its children');
assert(laid.boxes.slice(1).every(b=>b.depth===1));
// Every region must actually enclose its own members and nothing else.
for(const box of laid.boxes){
 const own=new Set(withRegions.boundaries.find(b=>b.id===box.id).nodeIds);
 for(const child of withRegions.boundaries.filter(b=>b.parent===box.id)) child.nodeIds.forEach(id=>own.add(id));
 for(const n of withRegions.nodes){const p=laid.points.get(n.id);
  const inside=p.x>box.x&&p.x<box.x+box.w&&p.y>box.y&&p.y<box.y+box.h;
  assert.equal(inside,own.has(n.id),`${n.label} should ${own.has(n.id)?'':'not '}sit inside ${box.label}`);}
}
// Two sibling regions may never collide, and a child must stay wholly inside its parent. Sibling
// plinths in neighbouring lanes always overlap horizontally, so their separation is the row gap —
// which an over-eager row compaction can silently flatten.
const sibling=region();sibling.nodes.push(rNode('e','Echo'));
sibling.edges.push({id:'ae',source:'a',target:'e',label:'calls',kind:'request',evidence:'Alpha calls Echo',inferred:false});
sibling.boundaries[0].nodeIds=['e'];
const sibDoc=rDoc+'\nAlpha calls Echo';
const sibLaid=layoutFn(validateArchitecture(sibling,sibDoc));
assert.equal(sibLaid.boxes.length,3);
const boundaryOf=new Map(validateArchitecture(sibling,sibDoc).boundaries.map(b=>[b.id,b]));
for(let i=0;i<sibLaid.boxes.length;i++)for(let j=i+1;j<sibLaid.boxes.length;j++){
 const p=sibLaid.boxes[i],q=sibLaid.boxes[j];
 const nested=boundaryOf.get(q.id).parent===p.id||boundaryOf.get(p.id).parent===q.id;
 const overlap=p.x<q.x+q.w&&q.x<p.x+p.w&&p.y<q.y+q.h&&q.y<p.y+p.h;
 if(nested){const [outer,inner]=boundaryOf.get(q.id).parent===p.id?[p,q]:[q,p];
  assert(inner.x>=outer.x&&inner.y>=outer.y&&inner.x+inner.w<=outer.x+outer.w&&inner.y+inner.h<=outer.y+outer.h,
   `${inner.label} must sit wholly inside ${outer.label}`);}
 else assert(!overlap,`${p.label} and ${q.label} must not overlap`);
}
const rSvg=renderFn(withRegions,{});
assert.equal((rSvg.match(/data-region=/g)||[]).length,3);
assert(rSvg.indexOf('data-region=')<rSvg.indexOf('data-edge='),'regions must be drawn behind the connections');
// A component may sit in only one region, nesting stops at two levels, and a region cannot be empty.
const twice=region();twice.boundaries[2].nodeIds=['c','d','a'];
assert.throws(()=>validateArchitecture(twice,rDoc),/cannot sit in two regions/);
const deep=region();deep.nodes.push(rNode('e','Echo'));
deep.boundaries.push({id:'z3',label:'Zone three',parent:'z1',nodeIds:['e'],evidence:'Zone one holds these'});
assert.throws(()=>validateArchitecture(deep,rDoc),/only two levels/);
const empty=region();empty.boundaries[1].nodeIds=[];empty.boundaries[2].nodeIds=['a','b','c','d'];
assert.throws(()=>validateArchitecture(empty,rDoc),/at least one component/);
const ghost=region();ghost.boundaries[1].nodeIds=['nope'];
assert.throws(()=>validateArchitecture(ghost,rDoc),/not in the diagram/);
const unfounded=region();unfounded.boundaries[1].evidence='a region nobody wrote down';
assert.throws(()=>validateArchitecture(unfounded,rDoc),/could not be verified/);
// A diagram with no regions keeps the original placement, which is tuned for fewer crossings.
assert.equal(layoutFn({...region(),boundaries:[]}).boxes.length,0);
// Bands stack vertically, so a region must spend lanes before it spends rows: same-rank members
// stand side by side while the band fits its lane budget, and only stack once it does not.
const band=(count)=>{const names=[...Array(count)].map((_,i)=>`N${i+1}`);
 const arch={title:'Band',summary:'One region fed by one hub outside it.',
  nodes:[rNode('hub','Hub'),...names.map((label,i)=>rNode(`n${i+1}`,label))],
  edges:names.map((label,i)=>({id:`e${i+1}`,source:'hub',target:`n${i+1}`,label:'calls',kind:'request',evidence:`Hub calls ${label}`,inferred:false})),
  boundaries:[{id:'zone',label:'Zone',parent:'',nodeIds:names.map((_,i)=>`n${i+1}`),evidence:'Zone holds these'}],
  flows:[{id:'f',label:'Path',description:'A call.',edgeIds:['e1','e2']}],notes:[]};
 const doc=['Hub is described here',...names.map(l=>`${l} is described here`),'Zone holds these',...names.map(l=>`Hub calls ${l}`)].join('\n');
 const laid=layoutFn(validateArchitecture(arch,doc));
 const members=names.map((_,i)=>laid.points.get(`n${i+1}`));
 return {rows:new Set(members.map(p=>p.y)).size,lanes:new Set(members.map(p=>p.x)).size};};
const roomy=band(5);
assert.equal(roomy.rows,1,'five same-rank members fit one row; stacking them makes a tall thin region');
assert.equal(roomy.lanes,5,'each should take its own lane');
const crowded=band(9);
assert(crowded.lanes<=6,`a band may not exceed its lane budget, got ${crowded.lanes}`);
assert(crowded.rows>1,'past the budget a band stacks instead of growing wider forever');
console.log('PASS: graph validation, source grounding, cycles, SVG injection escaping, static/animated separation, reduced motion, evidence resolution, nested regions, band lane budget.');
