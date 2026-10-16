// node tools/build.mjs <slug>
// Bundles a topic (world.ts + long.ts + short.ts in topics/<slug>/ or examples/<slug>/) with the kit (esbuild, one
// IIFE) and writes out/.build/<slug>/explainer.html: the house generator assets/isometry/source/isogen.js inlined
// unmodified, the brand marks from public/brand, the fonts (kit fonts/, OFL), a topic window if topic.json records one,
// and the bundle.
// Open the html in a browser for a live preview: explainer.html?cut=short&palette=mono-dark&t=12
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { KIT, REPO, args, sceneDir, buildDir, log, windowsFor } from './lib.mjs';

export async function buildScene(slug) {
  const dir = sceneDir(slug), out = buildDir(slug);
  fs.mkdirSync(out, { recursive: true });
  const kit = path.relative(dir, path.join(KIT, 'kit/src')).split(path.sep).join('/');
  const entry = `import * as K from '${kit}';\nimport world from './world';\nimport long from './long';\nimport short from './short';\nK.mount(world, { long, short });\n`;
  const r = await build({ stdin: { contents: entry, resolveDir: dir, sourcefile: `${slug}-entry.ts`, loader: 'ts' }, bundle: true, format: 'iife', target: 'es2020', write: false, logLevel: 'silent', loader: { '.json': 'json' }, legalComments: 'none' })
    .catch(e => { throw new Error(`build ${slug} failed:\n` + (e.errors || []).map(x => `  ${x.location ? x.location.file + ':' + x.location.line + ' ' : ''}${x.text}`).join('\n')); });
  if (r.warnings.length) log('build warnings:', r.warnings.map(w => w.text).join('; '));
  const js = r.outputFiles[0].text;
  const isogen = fs.readFileSync(path.join(REPO, 'assets/isometry/source/isogen.js'), 'utf8');
  const inner = f => fs.readFileSync(path.join(REPO, 'public/brand', f), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>|<desc>[\s\S]*?<\/desc>/g, '');
  const marks = { light: inner('archie-anie-light-static.svg'), dark: inner('archie-anie-dark-static.svg') };
  const fonts = path.relative(out, path.join(KIT, 'fonts', 'fonts.css')).split(path.sep).join('/');
  // a founder-decided window for this topic (topic.json windows, checked by lib.mjs): the page fits and reports against
  // it, QA reads the same record; every other topic gets the house windows
  const ranges = windowsFor(dir).ranges, win = Object.keys(ranges).length ? `<script>window.__WINDOWS=${JSON.stringify(ranges)};</script>\n` : '';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${slug}</title>
<link rel="stylesheet" href="${fonts}">
<style>html,body{margin:0;overflow:hidden}#stage svg{display:block}</style></head>
<body><div id="stage"></div>
<script>/* assets/isometry/source/isogen.js (unmodified) */\n${isogen}\n</script>
<script>window.__MARKS=${JSON.stringify(marks)};</script>
${win}<script>/* ${path.relative(KIT, dir)} + kit */\n${js}\n</script>
</body></html>`;
  fs.writeFileSync(path.join(out, 'explainer.html'), html);
  return { html: path.join(out, 'explainer.html'), kb: Math.round(html.length / 1024) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(); if (!a._[0]) { console.error('usage: node tools/build.mjs <slug>'); process.exit(2); }
  const r = await buildScene(a._[0]);
  log('built', path.relative(process.cwd(), r.html), r.kb + ' KB');
}
