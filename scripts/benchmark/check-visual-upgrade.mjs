import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {architectureFromReadme} from '../../lib/architecture/readme.ts';
import {renderSvg,renderHtml,layout} from '../../lib/architecture/render.ts';
import {roles,shape,packetShape} from '../../lib/architecture/shapes.ts';
import {routeEdges} from '../../lib/architecture/routing.ts';
const architecture='The frontend sends requests to the authenticated API. The API writes to PostgreSQL and publishes jobs to the queue. Workers consume the queue and persist results in storage. '.repeat(3);
const focused=architectureFromReadme('# Project\nMarketing\n## Architecture\n'+architecture+'\n### Security\nAuthentication is checked.\n## Installation\nnpm install');assert(focused.focused);assert(!focused.document.includes('npm install'));assert(focused.document.includes('Authentication'));
const readme='# Project\n'+architecture;assert.equal(architectureFromReadme(readme).document,readme);
assert.equal(architectureFromReadme('```md\n## Architecture\n'+architecture+'\n```').focused,false);
assert.equal(new Set(Object.keys(roles).map(k=>shape(k,roles[k].color,false))).size,8);assert.equal(new Set(['request','event','storage','dependency'].map(packetShape)).size,4);
for(const id of ['deno','tauri','rust-analyzer','lettuce','prometheus']){
 const a=JSON.parse(readFileSync(`public/examples/${id}.json`)).architecture;
 const pos=layout(a),routes=routeEdges(a,pos.points);for(const path of routes.values())assert(!/[CQAST]/.test(path));
 for(const dark of [false,true]){const svg=renderSvg(a,{dark,animated:true});assert(svg.includes('COMPONENT ROLES'));assert(svg.includes('data-packet-kind'));assert(!svg.includes('undefined'));assert(!svg.includes('NaN'));assert(renderHtml(a,{dark}).includes('data-callout'));}
}
console.log('PASS: README section selection/fallback/fences, 8 distinct 3D shapes, 4 packet shapes, all five fixtures in light/dark with orthogonal routes.');
