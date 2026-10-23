// Shared helpers for the scene pilot's tools: paths, the page builder, the shared zod install.
// The page builder mirrors tools/build.mjs (the same html: isogen inlined unmodified, the brand marks, the fonts, the
// bundle), so the kit's own tools (lib.mjs openPage, qa.mjs staticQA) load a pilot page exactly as they load a topic.
// It builds two kinds of page into out/.build/<name>/explainer.html:
//   - a reference copied into pilot/refs/<slug>/ (world.ts + long.ts + short.ts, whose `../../kit/src` import is aliased
//     to the kit), and
//   - a compiled spec (kit/spec/compile.ts on a spec JSON).
// Nothing here calls a network or a model.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

export const PILOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const KIT = path.resolve(PILOT, '..');                    // marketing/explainers
export const REPO = path.resolve(KIT, '../..');
export const OUT = path.join(KIT, 'out');
export const SPECS = path.join(PILOT, 'specs');
export const REFS = path.join(PILOT, 'refs');
/** zod is the product's own dependency (package-lock 3.25.76), not the kit's. The pilot never installs it: it resolves
 *  the copy in the shared install that marketing/explainers/node_modules already points into (its repo root's
 *  node_modules), or PILOT_NODE_MODULES. Read-only. */
export function sharedNodeModules() {
  const cands = [process.env.PILOT_NODE_MODULES, path.join(REPO, 'node_modules')];
  try { cands.push(path.resolve(fs.realpathSync(path.join(KIT, 'node_modules')), '../../../node_modules')); } catch { /* no kit install */ }
  for (const c of cands) if (c && fs.existsSync(path.join(c, 'zod/package.json'))) return c;
  throw new Error('zod is not installed in any shared node_modules: report it (the pilot never installs packages)');
}
export const zodVersion = () => JSON.parse(fs.readFileSync(path.join(sharedNodeModules(), 'zod/package.json'), 'utf8')).version;
export const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
export const buildDir = name => path.join(OUT, '.build', name);

/** a reference's `../../kit/src` (written for topics/<slug>/) resolves to the kit */
const kitAlias = { name: 'kit-alias', setup(b) { b.onResolve({ filter: /(^|\/)kit\/src$/ }, () => ({ path: path.join(KIT, 'kit/src/index.ts') })); } };

/** bundle an entry (ts source) into one IIFE string */
export async function bundle(contents, resolveDir, o = {}) {
  const r = await build({
    stdin: { contents, resolveDir, sourcefile: 'pilot-entry.ts', loader: 'ts' }, bundle: true, format: 'iife', target: 'es2020', write: false,
    logLevel: 'silent', loader: { '.json': 'json' }, legalComments: 'none', minify: !!o.minify, metafile: true, sourcemap: o.sourcemap ? 'inline' : false,
    nodePaths: [sharedNodeModules()], plugins: [kitAlias], define: o.define || {},
  }).catch(e => { throw new Error('pilot build failed:\n' + (e.errors || []).map(x => `  ${x.location ? x.location.file + ':' + x.location.line + ' ' : ''}${x.text}`).join('\n')); });
  return { js: r.outputFiles[0].text, meta: r.metafile };
}
/** write the page html exactly as tools/build.mjs does */
export function writePage(name, js, o = {}) {
  const out = buildDir(name); fs.mkdirSync(out, { recursive: true });
  const isogen = fs.readFileSync(path.join(REPO, 'assets/isometry/source/isogen.js'), 'utf8');
  const inner = f => fs.readFileSync(path.join(REPO, 'public/brand', f), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>|<desc>[\s\S]*?<\/desc>/g, '');
  const marks = { light: inner('archie-anie-light-static.svg'), dark: inner('archie-anie-dark-static.svg') };
  const fonts = path.relative(out, path.join(KIT, 'fonts', 'fonts.css')).split(path.sep).join('/');
  const win = o.windows ? `<script>window.__WINDOWS=${JSON.stringify(o.windows)};</script>\n` : '';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name}</title>
<link rel="stylesheet" href="${fonts}">
<style>html,body{margin:0;overflow:hidden}#stage svg{display:block}</style></head>
<body><div id="stage"></div>
<script>/* assets/isometry/source/isogen.js (unmodified) */\n${isogen}\n</script>
<script>window.__MARKS=${JSON.stringify(marks)};</script>
${win}<script>/* pilot page ${name} */\n${js}\n</script>
</body></html>`;
  fs.writeFileSync(path.join(out, 'explainer.html'), html);
  return path.join(out, 'explainer.html');
}
/** the entry for a reference copied into pilot/refs/<slug>/ */
export const refEntry = () => `import * as K from '../../../kit/src';\nimport world from './world';\nimport long from './long';\nimport short from './short';\nK.mount(world, { long, short });\n`;
/** the entry for a compiled spec. cutSet 'kit' mounts its long and short cuts; 'lesson' mounts the lesson cut in both
 *  aspects (the kit's runtime knows only long, short and x: a gap, logged in pilot/gaps.md). o.familyPreview compiles a
 *  family's declared additions as stand-ins (compile.ts FAMILY_ADDS; the compose arm before the family's first pack) */
export const specEntry = (specFile, cutSet = 'kit', o = {}) => `import * as K from '${path.relative(PILOT, path.join(KIT, 'kit/src')).split(path.sep).join('/')}';
import { compileSpec } from '${path.relative(PILOT, path.join(KIT, 'kit/spec/compile')).split(path.sep).join('/')}';
import spec from './${path.relative(PILOT, specFile).split(path.sep).join('/')}';
const c = compileSpec(spec${o.familyPreview ? ', { familyPreview: true }' : ''});
K.mount(c.world, ${cutSet === 'lesson' ? '{ long: c.lesson.h, short: c.lesson.v }' : '{ long: c.long, short: c.short }'});
(window as any).__SPEC = { id: c.id, bytes: c.bytes, warnings: c.warnings };
`;
/** build a reference page: name ref-<slug> */
export async function buildRef(slug, o = {}) {
  const dir = path.join(REFS, slug), name = o.name || `ref-${slug}`;
  const { js, meta } = await bundle(refEntry(), dir, o);
  return { name, html: writePage(name, js), js, meta };
}
/** build a spec page: name spec-<id> (or spec-<id>-lesson) */
export async function buildSpec(specFile, o = {}) {
  const spec = JSON.parse(fs.readFileSync(specFile, 'utf8')), cutSet = o.lesson ? 'lesson' : 'kit';
  const name = o.name || `spec-${spec.id}${o.lesson ? '-lesson' : ''}`;
  const { js, meta } = await bundle(specEntry(specFile, cutSet), PILOT, o);
  return { name, html: writePage(name, js), js, meta, spec };
}
export function args(argv = process.argv.slice(2)) {
  const o = { _: [] };
  // --key value, --key=value, or a bare --flag (true)
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { const eq = a.indexOf('='), k = eq > 0 ? a.slice(2, eq) : a.slice(2); const v = eq > 0 ? a.slice(eq + 1) : argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; o[k] = v; } else o._.push(a); }
  return o;
}
/** the compact timeline QA and the comparison read: per beat its clock marks */
export function compact(info) {
  return {
    slug: info.slug, cut: info.cut, aspect: info.aspect, duration: info.duration, warnings: info.warnings,
    beats: info.beats.map(b => ({ id: b.id, a: b.a, M: b.M, kRatio: b.kRatio, enter: b.enter, settleEnd: b.settleEnd, textAt: b.textAt, typedAt: b.typedAt, readEnd: b.readEnd, capOut: b.capOut, b: b.b,
      items: b.items.map(i => [i.id, i.at]) })),
  };
}
