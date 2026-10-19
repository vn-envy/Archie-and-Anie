// Sept 193-icon import; fails on the 385-icon library with Error: analogy; kept for provenance.
// The library is now the 385-icon archie-anie-v3 import (assets/isometry/import-provenance.json). This script expects
// every index entry to have generator source, and analogy is the first that has none. See assets/isometry/README.md.
// Rebuild reviewed, capability-free geometry sources from the user's September 21 archive.
import vm from 'node:vm';
import {readFile,writeFile} from 'node:fs/promises';
const files=['isogen.js','icons-v7-arch.js','icons-v7-frontend.js','icons-v7-ai.js','icons-v7b-redesign.js','icons-v8-future.js','icons-v9-business.js','icons-v9-growth-org-cognition.js'];
const context=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
for(const file of files){
 const source=await readFile(`assets/isometry/source/${file}`,'utf8');
 if(/\b(?:require|import|process|fetch|eval|globalThis|window|document|XMLHttpRequest|WebSocket|constructor|prototype)\b/.test(source.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'')))throw Error(`Unreviewed capability in ${file}`);
 new vm.Script(source,{filename:file}).runInContext(context,{timeout:3000});
}
const index=JSON.parse(await readFile('assets/isometry/index.json','utf8'));
new vm.Script('('+JSON.stringify(index.icons)+').forEach(m=>{if(!ICONS[m.id])throw Error(m.id); Object.assign(ICONS[m.id],m)})').runInContext(context,{timeout:3000});
const output=new vm.Script('JSON.stringify(buildAll(STATES))').runInContext(context,{timeout:20000});
await writeFile('/tmp/archie-recovered-icons.json',output);
console.log('Regenerated geometry and authored loops for validation.');
