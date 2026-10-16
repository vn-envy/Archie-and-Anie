import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const sharp=(await import(process.env.ICON_SHARP_MODULE||'/Users/kshitijvatsa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.cjs')).default;
const source=resolve('assets/isometry'),out=resolve('../outputs/isometry-library');
const index=JSON.parse(await readFile(`${source}/index.json`,'utf8'));
const strip=s=>s.replace(/<metadata>[\s\S]*?<\/metadata>/g,'').replace(/^<svg\b[^>]*>/,'').replace(/<\/svg>\s*$/,'').replace(/<title>[\s\S]*?<\/title>/g,'');
// Keyed by icon, then state (isometry-assets.ts), so each icon's variants compress together.
const bank={};
for(const state of index.states){for(const mode of ['clean','animated'])await mkdir(`${out}/${mode==='clean'?'svg':'animated'}/${state}`,{recursive:true});await mkdir(`${out}/png/${state}`,{recursive:true});
 for(const icon of index.icons){const id=icon.id,clean=await readFile(`${source}/clean/${state}/${id}.svg`,'utf8'),animated=await readFile(`${source}/animated/${state}/${id}.svg`,'utf8');(bank[id]??={})[state]={clean:strip(clean),animated:strip(animated)};
 await writeFile(`${out}/svg/${state}/${id}.svg`,clean);await writeFile(`${out}/animated/${state}/${id}.svg`,animated);await sharp(Buffer.from(clean)).png().toFile(`${out}/png/${state}/${id}.png`);}
}
await writeFile('lib/architecture/isometry-data.json',JSON.stringify(bank));
const manifest={version:4,count:index.count,states:index.states,groups:Object.fromEntries(index.groups.map(g=>[g,index.icons.filter(i=>i.group===g).map(i=>i.id)])),icons:Object.fromEntries(index.icons.map(i=>[i.id,{...i,files:{svg:`svg/light/${i.id}.svg`,animated:`animated/light/${i.id}.svg`,png:`png/light/${i.id}.png`}}]))};
await writeFile(`${out}/catalog.json`,JSON.stringify(manifest,null,2)+'\n');
for(const name of ['index.json','import-provenance.json'])await copyFile(`${source}/${name}`,`${out}/${name}`);
await writeFile(`${out}/README.md`, `# Archie & Anie — isometric component library

${index.count} components across ${index.groups.length} categories. ${index.count*index.states.length} clean SVGs, animated SVGs and transparent PNGs each.

Open index.html to browse and compare use cases. REGISTRY.md contains the complete selection guide; catalog.json and recipes.json are machine-readable. Original geometry, colours and timing are preserved. Authored loops are restored from validated SVG preview mirrors in the supplied archive. Every still preserves supplied geometry; all animation mirrors match their flattened source geometry.

The application uses inline artwork so playback controls and reduced motion apply to components and flow. Standalone animated SVGs require a motion-aware host; the catalogue automatically shows stills for reduced motion.
`);
await import('./build-classified-catalogue.mjs');
console.log(`Built ${index.count} components in ${index.states.length} variants, plus inline renderer data.`);
