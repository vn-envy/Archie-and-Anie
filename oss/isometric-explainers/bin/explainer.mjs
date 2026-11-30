#!/usr/bin/env node
// explainer <command> [arguments]: one entry point for every tool in tools/. Run `explainer help` for the list.
// Each command runs tools/<file> with the same arguments, from the package root, and exits with its code.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMMANDS = {
  doctor:   ['doctor.mjs', '', 'check this machine can render: Node, packages, Chromium, ffmpeg, fonts; renders one test still'],
  new:      ['new-topic.mjs', '<slug> "How a <thing> <verb>s *word*"', 'scaffold topics/<slug>/ (world.ts, long.ts, short.ts, topic.json, script.md) that already renders'],
  timeline: ['timeline.mjs', '<slug> [--cut long|short|all] [--json]', 'each cut\'s length, chapters and beat timings, worked out from the words (no rendering)'],
  stills:   ['stills.mjs', '<slug> --cut long|short --palette <p> [--beats | --times 3,12.5] [--out dir]', 'PNG stills of a cut: look at them while you build'],
  qa:       ['qa.mjs', '--static <slug>  |  <run dir>', 'the QA gates: static (pacing and layout, seconds) or a made run (every frame and the MP4s)'],
  preview:  ['build.mjs', '<slug>', 'build the topic into one HTML page (out/.build/<slug>/explainer.html?cut=short&palette=mono-dark&t=12)'],
  palettes: ['pick-palettes.mjs', '[<slug>] [--list]', 'pick two palettes for today (series rules), or --list all eight'],
  make:     ['make.mjs', '<slug> --palette-16x9 <p> --palette-9x16 <p> [--only long|short]', 'render, mix, encode and QA both cuts (about 10 minutes)'],
  post:     ['post.mjs', '<run dir> [--check]', 'write post.md (copy for every channel) and chapters.txt from topic.json'],
  deliver:  ['deliver.mjs', '<run dir> [--to dir]', 'copy the finished files of a QA-green run (MP4s, contact sheets, post copy, chapters)'],
  sheet:    ['sheet.mjs', '<run dir> --cut long|short', 'a contact sheet (one still per beat) of a made cut'],
  ledger:   ['ledger.mjs', 'list | seen "<words>" | add --run <run dir>', 'series mode: the published days, and whether a topic was done'],
  sync:     ['sync.mjs', '[--remote origin] [--local-only]', 'series mode: bring in published days (ledger entries, topics) from every git branch'],
  selftest: ['selftest.mjs', '[--quick]', 'check the kit, the examples, the QA and the tools'],
};

function help() {
  const w = Math.max(...Object.keys(COMMANDS).map(k => k.length));
  console.log('explainer <command> [arguments]\n');
  for (const [k, [, use, what]] of Object.entries(COMMANDS)) console.log(`  ${k.padEnd(w)}  ${use}\n  ${' '.repeat(w)}  ${what}\n`);
  console.log('The workflow: explainer doctor -> explainer new -> (write world.ts, script.md, topic.json) -> explainer stills /');
  console.log('explainer qa --static until green -> explainer palettes -> explainer make -> explainer deliver. See SKILL.md.');
}

const [cmd, ...rest] = process.argv.slice(2);
if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') { help(); process.exit(0); }
if (cmd === 'palettes' && rest.includes('--list')) {
  const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'palettes.json'), 'utf8')).palettes;
  for (const [k, v] of Object.entries(P)) console.log(`${k.padEnd(14)} ${v.kind.padEnd(7)} ${v.label}`);
  process.exit(0);
}
const spec = COMMANDS[cmd];
if (!spec) { console.error(`explainer: unknown command "${cmd}"\n`); help(); process.exit(2); }
const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', spec[0]), ...rest], { cwd: ROOT, stdio: 'inherit' });
process.exit(r.status ?? 1);
