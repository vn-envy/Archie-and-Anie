// node pilot/tools/tsc.mjs: type-check kit/spec/** with the kit's own tsc and compiler options. zod is mapped to the
// shared install (lib.mjs sharedNodeModules) in a generated tsconfig under out/.build/pilot-tsc (gitignored).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { KIT, OUT, sharedNodeModules } from './lib.mjs';

const dir = path.join(OUT, '.build', 'pilot-tsc'); fs.mkdirSync(dir, { recursive: true });
const base = JSON.parse(fs.readFileSync(path.join(KIT, 'tsconfig.json'), 'utf8'));
const cfg = { compilerOptions: { ...base.compilerOptions, baseUrl: KIT, paths: { zod: [path.join(sharedNodeModules(), 'zod')] } },
  include: [path.join(KIT, 'kit/spec/**/*.ts'), path.join(KIT, 'kit/src/**/*.ts')] };
fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify(cfg, null, 1));
const r = spawnSync(path.join(KIT, 'node_modules/.bin/tsc'), ['-p', path.join(dir, 'tsconfig.json')], { encoding: 'utf8' });
process.stdout.write(r.stdout + r.stderr);
console.log(r.status === 0 ? 'tsc: kit/spec clean' : `tsc: exit ${r.status}`);
process.exit(r.status);
