import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseProject, type Project } from '../lib/studio/project';
import { edgeRoutes } from '../lib/architecture/render';
import { shareProblem, routesFor } from '../lib/studio/presentation';
/** Shares published before migration 0009 keep their project in D1 and have no stored edge routes. The Worker never
 *  runs the route search (a 15-component diagram can take 400 ms of CPU, far over the Workers Free limit), so it shows
 *  them as a still picture. This computes their routes here, with the code the studio uses, writes
 *  shares/<id>/source.json to R2 and deletes any still render already stored, so the next view of each is drawn
 *  animated from the stored routes. Shares over today's caps stay still. Safe to rerun: it rewrites the same files.
 *
 *    node --import tsx scripts/backfill-share-routes.ts <staging|production>            report only, no writes
 *    node --import tsx scripts/backfill-share-routes.ts <staging|production> --apply    write source.json, clear stills
 *    node --import tsx scripts/backfill-share-routes.ts --local <wrangler.json> <state dir> [--apply]   a local runtime
 *  Remote runs need CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Only share ids and counts are printed. */
const argv = process.argv.slice(2), apply = argv.includes('--apply'), local = argv[0] === '--local';
const fail = (m: string) => { console.error(m); process.exit(2); };
if (!local && !['staging', 'production'].includes(argv[0])) fail('Usage: node --import tsx scripts/backfill-share-routes.ts staging|production [--apply]  (or --local <wrangler.json> <state dir> [--apply])');
const work = mkdtempSync(path.join(tmpdir(), 'share-routes-'));
let config: string, db: string, bucket: string, where: string[];
if (local) {
    [config, where] = [argv[1], ['--local', '--persist-to', argv[2]]];
    const c = JSON.parse(readFileSync(config, 'utf8'));
    [db, bucket] = [c.d1_databases[0].binding, c.r2_buckets[0].bucket_name];
}
else {
    for (const v of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']) if (!process.env[v]) fail(`Set ${v} (a token with D1 and R2 edit on the account).`);
    const cfg = JSON.parse(readFileSync(`config/${argv[0]}.json`, 'utf8'));
    [db, bucket, where, config] = [cfg.d1.binding, cfg.r2.name, ['--remote'], path.join(work, 'wrangler.json')];
    writeFileSync(config, JSON.stringify({ name: cfg.worker, compatibility_date: '2026-09-01', d1_databases: [{ binding: cfg.d1.binding, database_name: cfg.d1.name, database_id: cfg.d1.id }], r2_buckets: [{ binding: cfg.r2.binding, bucket_name: cfg.r2.name }] }));
}
const wrangler = (args: string[]) => { const r = spawnSync(process.execPath, ['./node_modules/wrangler/bin/wrangler.js', ...args, ...where, '--config', config], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }); if (r.status !== 0) throw Error(`wrangler ${args.slice(0, 3).join(' ')} failed:\n${(r.stderr || r.stdout).slice(-2000)}`); return r.stdout; };
// Stored renders live under r1 … r<RENDER_VERSION>; the Worker module cannot load outside the runtime, so read the number.
const versions = Number(readFileSync('lib/studio/shares.ts', 'utf8').match(/export const RENDER_VERSION = (\d+);/)![1]);
const stats = { old: 0, written: 0, still: 0, unreadable: 0 };
try {
    for (let after = '';;) {
        const out = wrangler(['d1', 'execute', db, '--json', '--command', `SELECT id, project FROM diagram_shares WHERE project <> '' AND id > '${after}' ORDER BY id LIMIT 25`]);
        const rows = (JSON.parse(out.slice(out.indexOf('['))) as { results: { id: string; project: string }[] }[])[0].results;
        if (!rows.length) break;
        for (const row of rows) {
            if (!/^[a-f0-9]{32}$/.test(row.id)) throw Error('Unexpected share id in diagram_shares.');
            after = row.id; stats.old++;
            let project: Project;
            try { project = parseProject(row.project); }
            catch { stats.unreadable++; console.log(`${row.id}  unreadable project, left as it is`); continue; }
            // Over today's caps a share stays a still picture: drawing it could still cost more CPU than a view gets.
            const routes = shareProblem(project) ? null : routesFor(project, edgeRoutes(project.architecture, project.positions));
            if (!routes) { stats.still++; console.log(`${row.id}  over the caps, stays still`); continue; }
            stats.written++;
            if (!apply) continue;
            const file = path.join(work, `${row.id}.json`);
            writeFileSync(file, JSON.stringify({ project, routes }));
            wrangler(['r2', 'object', 'put', `${bucket}/shares/${row.id}/source.json`, '--file', file, '--content-type', 'application/json']);
            for (let v = 1; v <= versions; v++) for (const name of ['page.html', 'embed.html', 'animated.svg']) wrangler(['r2', 'object', 'delete', `${bucket}/shares/${row.id}/r${v}/${name}`]);
            rmSync(file);
            console.log(`${row.id}  routes stored`);
        }
    }
}
finally { rmSync(work, { recursive: true, force: true }); }
console.log(`${stats.old} shares from before 0009: ${stats.written} ${apply ? 'now have stored routes' : 'would get stored routes (run again with --apply)'}, ${stats.still} stay still (over the caps), ${stats.unreadable} unreadable.`);
