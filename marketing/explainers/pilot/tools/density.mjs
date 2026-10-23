// How dense the single-use lines are, against the code the S cap was set against (the 23 Oct review, gates 1).
//   node pilot/tools/density.mjs <coverage.json> [--base 9b04d73] [--out file.json]
// It reads a coverage.mjs result (raw lines, --since <base>) and, with TypeScript's own scanner and parser, measures for
// each kit/spec file: the base's code lines (lines with a token, comment lines left out) in bytes, tokens and statement
// starts a line; then each spec's single-use lines at HEAD in the same three units, and the line count those lines would
// have at the base's density in each unit. C.5 counts lines; these are the other readings the integrator may rule on.
// It also prints how much each file at the base grows under coverage.mjs's formatter (--format): its formatted
// non-blank lines over its raw lines (non-blank, not starting with //, /* or *), the factor that turns a --format S
// back into base lines (compile.ts at 9b04d73: 1,357 / 858 = 1.582).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { args, KIT, REPO } from './lib.mjs';
import { formatTs } from './coverage.mjs';

const ts = createRequire(path.join(KIT, 'node_modules/'))('typescript');
function profile(src) {
  const sf = ts.createSourceFile('x.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS), lineOf = pos => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const tokens = new Map(), stmts = new Map(), add = (m, l) => m.set(l, (m.get(l) || 0) + 1);
  const leaf = n => { const ch = n.getChildren(sf); if (!ch.length) { if (n.kind !== ts.SyntaxKind.EndOfFileToken && n.kind !== ts.SyntaxKind.SyntaxList) add(tokens, lineOf(n.getStart(sf))); return; } ch.forEach(leaf); };
  leaf(sf);
  const visit = n => { if (ts.isStatement(n) && !ts.isBlock(n)) add(stmts, lineOf(n.getStart(sf))); ts.forEachChild(n, visit); };
  visit(sf);
  const lines = src.split('\n');
  return { lines, tokens, stmts, code: lines.map((x, i) => i + 1).filter(l => (tokens.get(l) || 0) > 0) };
}
const sum = (P, ls) => ls.reduce((a, l) => ({ n: a.n + 1, bytes: a.bytes + P.lines[l - 1].trim().length, tokens: a.tokens + (P.tokens.get(l) || 0), stmts: a.stmts + (P.stmts.get(l) || 0) }), { n: 0, bytes: 0, tokens: 0, stmts: 0 });
export function density(cov, base = '9b04d73') {
  const out = { base, files: {}, specs: {} };
  for (const [file, row] of Object.entries(cov.files)) {
    const head = profile(fs.readFileSync(path.join(KIT, file), 'utf8'));
    const b = profile(execFileSync('git', ['-C', REPO, 'show', `${base}:marketing/explainers/${file}`], { encoding: 'utf8', maxBuffer: 1 << 26 }));
    const B = sum(b, b.code), rate = { bytes: B.bytes / B.n, tokens: B.tokens / B.n, stmts: B.stmts / B.n };
    const rawLines = b.lines.filter(l => l.trim() && !/^\s*(\/\/|\/\*|\*)/.test(l)).length, fmtLines = formatTs(b.lines.join('\n')).split('\n').filter(l => l.trim()).length;
    out.files[file] = { baseCodeLines: B.n, perLine: { bytes: +rate.bytes.toFixed(1), tokens: +rate.tokens.toFixed(2), stmts: +rate.stmts.toFixed(3) },
      formatGrowth: { formatted: fmtLines, raw: rawLines, factor: +(fmtLines / rawLines).toFixed(3) }, specs: {} };
    for (const [spec, only] of Object.entries(row.only)) {
      const s = sum(head, only.lines);
      const r = { lines: s.n, perLine: { bytes: +(s.bytes / s.n).toFixed(1), tokens: +(s.tokens / s.n).toFixed(2), stmts: +(s.stmts / s.n).toFixed(3) },
        atBaseDensity: { bytes: Math.round(s.bytes / rate.bytes), tokens: Math.round(s.tokens / rate.tokens), stmts: Math.round(s.stmts / rate.stmts) } };
      out.files[file].specs[spec] = r;
      const t = out.specs[spec] || (out.specs[spec] = { lines: 0, bytes: 0, tokens: 0, stmts: 0 });
      t.lines += r.lines; t.bytes += r.atBaseDensity.bytes; t.tokens += r.atBaseDensity.tokens; t.stmts += r.atBaseDensity.stmts;
    }
  }
  return out;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(), cov = JSON.parse(fs.readFileSync(a._[0], 'utf8')), r = density(cov, a.base || cov.since || '9b04d73');
  for (const [file, f] of Object.entries(r.files)) {
    console.log(`${file} at ${r.base}: ${f.baseCodeLines} code lines, ${f.perLine.bytes} B, ${f.perLine.tokens} tokens, ${f.perLine.stmts} statements a line; formatted it grows ${f.formatGrowth.formatted} / ${f.formatGrowth.raw} = ${f.formatGrowth.factor}x`);
    for (const [s, x] of Object.entries(f.specs)) console.log(`  ${s.padEnd(26)} ${String(x.lines).padStart(4)} single-use lines: ${x.perLine.bytes} B, ${x.perLine.tokens} tokens, ${x.perLine.stmts} statements a line; at ${r.base}'s density ${x.atBaseDensity.bytes} by bytes, ${x.atBaseDensity.tokens} by tokens, ${x.atBaseDensity.stmts} by statements`);
  }
  for (const [s, t] of Object.entries(r.specs)) console.log(`${s}: S ${t.lines} lines; at the base's density ${t.bytes} by bytes, ${t.tokens} by tokens, ${t.stmts} by statements`);
  if (a.out) fs.writeFileSync(a.out, JSON.stringify(r, null, 1) + '\n');
}
