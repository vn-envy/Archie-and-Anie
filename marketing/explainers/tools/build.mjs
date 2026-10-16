// node tools/build.mjs <slug>
// Bundles <scene dir>/scene.ts with the kit (esbuild, one IIFE) and writes out/.build/<slug>/explainer.html: the
// house generator assets/isometry/source/isogen.js inlined unmodified, the brand marks from public/brand, the bundle.
// Open the html in a browser for a live preview (?aspect=9x16&palette=mono-dark&t=12).
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { KIT, REPO, args, sceneDir, buildDir, log } from './lib.mjs';

export async function buildScene(slug) {
  const dir = sceneDir(slug), out = buildDir(slug);
  fs.mkdirSync(out, { recursive: true });
  const r = await build({ entryPoints: [path.join(dir, 'scene.ts')], bundle: true, format: 'iife', target: 'es2020', write: false, logLevel: 'silent', loader: { '.json': 'json' }, legalComments: 'none' });
  if (r.warnings.length) log('build warnings:', r.warnings.map(w => w.text).join('; '));
  const js = r.outputFiles[0].text;
  const isogen = fs.readFileSync(path.join(REPO, 'assets/isometry/source/isogen.js'), 'utf8');
  const inner = f => fs.readFileSync(path.join(REPO, 'public/brand', f), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>|<desc>[\s\S]*?<\/desc>/g, '');
  const marks = { light: inner('archie-anie-light-static.svg'), dark: inner('archie-anie-dark-static.svg') };
  const fonts = path.relative(out, path.join(KIT, 'fonts', 'fonts.css'));
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${slug}</title>
<link rel="stylesheet" href="${fonts}">
<style>html,body{margin:0;overflow:hidden}#stage svg{display:block}</style></head>
<body><div id="stage"></div>
<script>/* assets/isometry/source/isogen.js (unmodified) */\n${isogen}\n</script>
<script>window.__MARKS=${JSON.stringify(marks)};</script>
<script>/* ${path.relative(KIT, dir)}/scene.ts + kit */\n${js}\n</script>
</body></html>`;
  fs.writeFileSync(path.join(out, 'explainer.html'), html);
  return { html: path.join(out, 'explainer.html'), kb: Math.round(html.length / 1024) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(); if (!a._[0]) { console.error('usage: node tools/build.mjs <slug>'); process.exit(2); }
  const r = await buildScene(a._[0]);
  log('built', path.relative(process.cwd(), r.html), r.kb + ' KB');
}
