import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {crowding,lineEnds} from './lib/screen-gates.ts';
import {nodeSha256} from './lib/shape-hash.ts';
import {compileReport,compileShape} from '../lib/shapes/compile.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {FLOATS_FILE,floatsIssues,type Floats} from '../lib/shapes/seat.ts';
import {parseShapeSpec} from '../lib/shapes/spec.ts';
import {validateShape} from '../lib/shapes/validate.ts';
import {ART_STATES,type CsId,type IconArt,type ShapeSpec} from '../lib/shapes/types.ts';

/** Builds the kit-shape registry (docs/strategy/p2-explain-foundation-plan.md, WS-C step 5, D5 and D17) from
 *  assets/shapes/*.json (current shapes, named by file) and assets/shapes/retired/*.json (shipped specs that were
 *  replaced: still drawable by id, hidden from the picker). For each spec it:
 *  - parses it with parseShapeSpec and requires the result to deep-equal the file;
 *  - names it csIdOf(canonicalJson(spec), nodeSha256);
 *  - requires validateShape to return [] (gates G0–G5 and G7; on kit 2 also G9, G10 and G13, with the id's intended
 *    floats from assets/shapes/floats.json, a missing file reading as none) and, on kit 2, G10 (e) and G12
 *    (scripts/lib/screen-gates.ts, with the compile report) to find nothing, when the id is new. An id the previous registry already
 *    holds was gated when it was added, can never change, and keeps its bytes through shapes-golden.json, so a later
 *    change to the gates can never make the registry unbuildable (check-shapes still gates every registry spec, so a
 *    gate change that would refuse a shipped id is caught where it is made, and belongs to a new kit major).
 *  It writes lib/shapes/registry-data.json ({names, specs, retired}: names for current files only, every spec ever
 *  shipped, the retired ids) and scripts/fixtures/shapes-golden.json (the sha256 of each id's 6 states × clean and
 *  animated). The registry is append-only: the script refuses to drop or alter an id the previous registry-data.json
 *  holds, to retire an id that was never shipped, or to change the golden bytes of an id it already pins.
 *  Run: npm run build:shapes (node --import tsx scripts/build-shapes.ts). With --check it writes nothing and fails
 *  when either file is not current. */
export const SHAPES_DIR='assets/shapes',RETIRED_DIR='assets/shapes/retired';
export const REGISTRY_FILE='lib/shapes/registry-data.json',GOLDEN_FILE='scripts/fixtures/shapes-golden.json';
export type Registry={names:Record<string,CsId>;specs:Record<string,ShapeSpec>;retired:CsId[]};
export type Golden={$comment:string;ids:Record<string,Record<string,{clean:string;animated:string}>>};
const sha=nodeSha256;
const sorted=<V>(o:Record<string,V>)=>Object.fromEntries(Object.keys(o).sort().map(k=>[k,o[k]]));
/** The JSON in assets/shapes that is not a spec (docs/strategy/p3-explain-anything-plan.md, 3.10, 3.11 and D31): the
 *  sidecars (<name>.meta.json), the approvals, the motif registry and the float allowlist. Briefs, review records and
 *  drafts sit in their own folders. */
export const NOT_SPECS=new Set(['approvals.json','motifs.json','floats.json']);
const jsonFiles=(dir:string)=>existsSync(dir)?readdirSync(dir).filter(f=>f.endsWith('.json')&&!f.endsWith('.meta.json')&&!NOT_SPECS.has(f)).sort():[];
export const registryText=(r:Registry)=>JSON.stringify({names:sorted(r.names),specs:sorted(r.specs),retired:[...r.retired].sort()},null,1)+'\n';
export const goldenText=(g:Golden)=>JSON.stringify({$comment:g.$comment,ids:sorted(g.ids)},null,1)+'\n';
export const GOLDEN_COMMENT='sha256 of every kit-shape registry id × art state × clean/animated (scripts/build-shapes.ts). An id here keeps these bytes for good: changing a shape adds a new id (assets/shapes/retired/README.md).';
/** The sha256 of each state and variant of compiled art. */
export function artDigest(art:IconArt){return Object.fromEntries(ART_STATES.map(s=>[s,{clean:sha(art[s].clean),animated:sha(art[s].animated)}]));}
/** The intended floats (D31), keyed by cs_ id: WS-Ba's file, which lands ({}) at the wave-1 merge. */
export function readFloats(root='.'):Floats{
 const f=join(root,FLOATS_FILE);if(!existsSync(f))return {};
 const v=JSON.parse(readFileSync(f,'utf8')) as unknown,bad=floatsIssues(v);
 assert.deepEqual(bad,[],`${FLOATS_FILE} reads`);
 return v as Floats;
}
/** Reads one spec file: parsed, named, and gated unless `shipped` already holds its id. */
export function readSpec(file:string,shipped:Readonly<Record<string,unknown>>={},floats:Floats={}):{id:CsId;spec:ShapeSpec}{
 const raw=JSON.parse(readFileSync(file,'utf8')) as unknown;
 const spec=parseShapeSpec(raw);
 assert.deepStrictEqual(spec,raw,`${file}: the parsed spec deep-equals the file`);
 const id=csIdOf(canonicalJson(raw),sha);
 if(!Object.hasOwn(shipped,id)){
  const r=spec.kit===2?compileReport(spec):undefined;
  const issues=[...validateShape(spec,undefined,{floats:floats[id]??[]}),...(r?[...lineEnds(r.art,r),...crowding(r.art,r)]:[])];
  assert.deepEqual(issues,[],`${file} fails its gates:\n${issues.map(i=>`  ${i.gate}${i.state?` ${i.state}`:''}${i.part?` ${i.part}`:''}: ${i.message}`).join('\n')}`);
 }
 return {id,spec:raw as ShapeSpec};
}
/** The registry and golden as they should be, given the specs on disk and the committed files (the append-only rule). */
export function buildRegistry(root='.'):{registry:Registry;golden:Golden;text:string;goldenText:string}{
 const prev=JSON.parse(readFileSync(join(root,REGISTRY_FILE),'utf8')) as Registry;
 const prevGolden:Golden=existsSync(join(root,GOLDEN_FILE))?JSON.parse(readFileSync(join(root,GOLDEN_FILE),'utf8')) as Golden:{$comment:GOLDEN_COMMENT,ids:{}};
 const registry:Registry={names:{},specs:{},retired:[]},floats=readFloats(root);
 for(const f of jsonFiles(join(root,SHAPES_DIR))){
  const {id,spec}=readSpec(join(root,SHAPES_DIR,f),prev.specs,floats),name=f.slice(0,-5);
  assert.ok(/^[a-z][a-z0-9_]*$/.test(name),`${f}: a shape file is named in lower case, with _ between words`);
  assert.ok(!Object.hasOwn(registry.specs,id),`${f} is the same spec as another current shape`);
  registry.names[name]=id;registry.specs[id]=spec;
 }
 for(const f of jsonFiles(join(root,RETIRED_DIR))){
  const {id,spec}=readSpec(join(root,RETIRED_DIR,f),prev.specs);
  assert.ok(Object.hasOwn(prev.specs,id),`${RETIRED_DIR}/${f} was never shipped: only a spec the registry already holds can be retired`);
  assert.ok(!Object.values(registry.names).includes(id),`${RETIRED_DIR}/${f} is also a current shape`);
  if(!registry.retired.includes(id))registry.retired.push(id);
  registry.specs[id]=spec;
 }
 for(const [id,spec] of Object.entries(prev.specs)){
  assert.ok(Object.hasOwn(registry.specs,id),`${id} (${Object.entries(prev.names).find(([,v])=>v===id)?.[0]??'retired'}) is in the registry but no longer in assets/shapes: move a replaced spec to ${RETIRED_DIR}, never delete it`);
  assert.equal(canonicalJson(registry.specs[id]),canonicalJson(spec),`${id} changed: a shipped spec never changes`);
 }
 for(const id of prev.retired)assert.ok(registry.retired.includes(id),`${id} was retired and must stay retired`);
 const golden:Golden={$comment:GOLDEN_COMMENT,ids:{}};
 for(const [id,spec] of Object.entries(registry.specs)){
  const d=artDigest(compileShape(spec));
  if(Object.hasOwn(prevGolden.ids,id))assert.deepEqual(d,prevGolden.ids[id],`${id} no longer compiles to the bytes shapes-golden.json pins`);
  golden.ids[id]=d;
 }
 for(const id of Object.keys(prevGolden.ids))assert.ok(Object.hasOwn(golden.ids,id),`${id} is pinned in shapes-golden.json but missing from the registry`);
 return {registry,golden,text:registryText(registry),goldenText:goldenText(golden)};
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
 const b=buildRegistry(),check=process.argv.includes('--check');
 const same=readFileSync(REGISTRY_FILE,'utf8')===b.text&&existsSync(GOLDEN_FILE)&&readFileSync(GOLDEN_FILE,'utf8')===b.goldenText;
 if(check){if(!same){console.error('build-shapes: registry-data.json or shapes-golden.json is not current; run npm run build:shapes');process.exit(1);}}
 else{writeFileSync(REGISTRY_FILE,b.text);writeFileSync(GOLDEN_FILE,b.goldenText);}
 console.log(`build-shapes: ${Object.keys(b.registry.names).length} current shapes, ${b.registry.retired.length} retired, ${Object.keys(b.registry.specs).length} ids${check?' (current)':''}`);
 for(const [name,id] of Object.entries(b.registry.names).sort())console.log(`  ${id}  ${name}`);
}
