import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { minifySync } from "rolldown/utils";
import type { Plugin } from "vite";

/** The byte ledger's view of the build (docs/strategy/p3-explain-anything-plan.md, section 7, WS-E step 7): which
 *  source module each character of every minified chunk came from. It changes nothing in the build. For each chunk of
 *  an environment in `place` (by default the Worker's rsc and ssr) it keeps the code rolldown is about to minify, where
 *  each module sits between `//#region <id>` and `//#endregion`, minifies it again with the same options and a source
 *  map, and keeps the result only when it is the chunk's code (up to the hash placeholders rolldown fills in
 *  afterwards). JSON modules reach the bundle with no map of their own, so the build's source maps cannot place them;
 *  this way every token is placed by the line it came from. Of the other environments in `envs` (by default the
 *  client) it records only which modules each chunk holds. It writes dist/.module-ledger/<environment>.json:
 *  {env, outDir, chunks: [{file, bytes, sha256, modules, why?, members?}]}, where `modules` maps each module (relative
 *  to the project root) to its [start, end, start, end, …] offsets in the chunk's code (UTF-16 units, as source-map
 *  columns are), or is null with `why` and `members` (the modules the chunk renders) when it could not be placed.
 *  Bundler glue belongs to no module.
 *  scripts/check-startup.ts measures each item's gzip per copy from it, and finds guarded modules by it (gate j), after
 *  checking it against the built files. */
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const DIGIT = new Map([...B64].map((c, i) => [c.charCodeAt(0), i]));
const PLACEHOLDER = /!~\{[^}~]+\}~/g;

/** Per generated line, [column, original line] for each segment (-1 when the segment names no source). */
export function segments(mappings: string): number[][] {
  const lines: number[][] = [[]], seg: number[] = [];
  let col = 0, line = 0, value = 0, shift = 0;
  const end = () => {
    if (!seg.length) return;
    col += seg[0];
    if (seg.length >= 4) line += seg[2];
    lines[lines.length - 1].push(col, seg.length >= 4 ? line : -1);
    seg.length = 0;
  };
  for (let i = 0; i < mappings.length; i++) {
    const c = mappings.charCodeAt(i);
    if (c === 59) { end(); lines.push([]); col = 0; continue; }
    if (c === 44) { end(); continue; }
    const d = DIGIT.get(c);
    if (d === undefined) throw new Error(`[module-ledger] bad mappings character ${JSON.stringify(mappings[i])} at ${i}`);
    value += (d & 31) * 2 ** shift;
    if (d & 32) { shift += 5; continue; }
    seg.push(value % 2 ? -(value - 1) / 2 : value / 2);
    value = 0; shift = 0;
  }
  end();
  return lines;
}

/** The module of each line of a rendered chunk, from rolldown's region comments ("" outside every region). */
export function regionLines(code: string): string[] {
  let current = "";
  return code.split("\n").map((l) => {
    if (l.startsWith("//#region ")) current = l.slice(10).trim();
    else if (l.startsWith("//#endregion")) { current = ""; return ""; }
    return current;
  });
}

/** Each module's ranges in the minified `code`: from a segment's start to the next segment's (or the end of its line),
 *  owned by the region its original line is in, with adjacent ranges of one module joined. */
export function moduleRanges(code: string, mappings: string, owners: string[]): Record<string, number[]> {
  const out: Record<string, number[]> = {}, lines = segments(mappings);
  for (let l = 0, at = 0; l < lines.length && at <= code.length; l++) {
    const nl = code.indexOf("\n", at), stop = nl < 0 ? code.length : nl, s = lines[l];
    for (let k = 0; k < s.length; k += 2) {
      const owner = s[k + 1] < 0 ? "" : owners[s[k + 1]] ?? "";
      const from = at + s[k], to = k + 2 < s.length ? at + s[k + 2] : stop;
      if (!owner || to <= from) continue;
      const r = (out[owner] ??= []);
      if (r.length && r[r.length - 1] === from) r[r.length - 1] = to;
      else r.push(from, to);
    }
    at = stop + 1;
  }
  return out;
}

/** Whether `mine` is `built` with rolldown's hash placeholders still in it: same length, equal outside them. */
export function samePlaced(mine: string, built: string): boolean {
  if (mine.length !== built.length) return false;
  let at = 0;
  for (const m of mine.matchAll(PLACEHOLDER)) {
    if (mine.slice(at, m.index) !== built.slice(at, m.index)) return false;
    at = m.index + m[0].length;
  }
  return mine.slice(at) === built.slice(at);
}

/** The build's minify options, as minifySync takes them. Vite gives the client build "es9999" among its targets. The
 *  bundler's own minify pass accepts it, but minifySync refuses it ("Invalid target 'es9999'") and returns no code, so
 *  no client chunk could be placed. "esnext" is the same target, and with it every client chunk minifies again to its
 *  built code, byte for byte. */
export function minifyAgain<T extends object>(m: T): T {
  const c = (m as { compress?: unknown }).compress;
  if (!c || typeof c !== "object") return m;
  const t = (c as { target?: unknown }).target, es = (x: string) => (x.trim() === "es9999" ? "esnext" : x);
  const target = typeof t === "string" ? t.split(",").map(es).join(",") : Array.isArray(t) ? t.map((x) => (typeof x === "string" ? es(x) : x)) : t;
  return { ...m, compress: { ...c, target } };
}

type Chunk = { file: string; bytes: number; sha256: string; modules: Record<string, number[]> | null; why?: string; members?: string[] };

export function moduleLedgerPlugin(o: { envs?: string[]; place?: string[] } = {}): Plugin {
  const envs = o.envs ?? ["rsc", "ssr", "client"], place = o.place ?? ["rsc", "ssr"];
  const rendered = new Map<string, Map<string, string>>(), ledgers = new Map<string, { env: string; outDir: string; chunks: Chunk[] }>();
  let root = process.cwd();
  const file = (env: string) => path.join(root, "dist", ".module-ledger", `${env}.json`);
  const ours = (env: string | undefined) => !!env && envs.includes(env);
  return {
    name: "archie:module-ledger",
    apply: "build",
    configResolved(config) {
      root = config.root;
    },
    buildStart() {
      if (ours(this.environment?.name)) rmSync(file(this.environment.name), { force: true });
    },
    renderStart() {
      if (ours(this.environment?.name)) rendered.set(this.environment.name, new Map());
    },
    renderChunk: {
      order: "post",
      handler(code, chunk) {
        const env = this.environment?.name ?? "";
        if (place.includes(env)) rendered.get(env)?.set((chunk as { preliminaryFileName?: string }).preliminaryFileName ?? chunk.fileName, code);
        return null;
      },
    },
    generateBundle: {
      order: "post",
      handler(options, bundle) {
        const env = this.environment?.name ?? "";
        if (!ours(env)) return;
        const outDir = path.resolve(root, this.environment.config.build.outDir), chunks: Chunk[] = [];
        const minify = typeof options.minify === "object" ? minifyAgain(options.minify) : null;
        for (const out of Object.values(bundle)) {
          if (out.type !== "chunk") continue;
          const base = { file: out.fileName, bytes: Buffer.byteLength(out.code), sha256: createHash("sha256").update(out.code).digest("hex") };
          const pre = rendered.get(env)?.get(out.preliminaryFileName) ?? rendered.get(env)?.get(out.fileName);
          const unplaced = (why: string) => chunks.push({ ...base, modules: null, why, members: Object.entries(out.modules).filter(([, m]) => m.renderedLength > 0).map(([id]) => (/^\0|^[\w-]+:/.test(id) ? id : path.relative(root, id).replace(/\\/g, "/"))).sort() });
          if (!place.includes(env)) { unplaced("only the modules it holds are recorded in this environment"); continue; }
          if (pre === undefined || !minify) { unplaced(pre === undefined ? "no rendered code was seen" : "the build does not minify"); continue; }
          const again = minifySync(out.fileName, pre, { ...minify, sourcemap: true } as Parameters<typeof minifySync>[2]);
          if (!again.map || !samePlaced(again.code, out.code)) { unplaced("minifying the rendered code again does not give the built code"); continue; }
          chunks.push({ ...base, modules: moduleRanges(out.code, again.map.mappings, regionLines(pre)) });
        }
        ledgers.set(env, { env, outDir: path.relative(root, outDir).replace(/\\/g, "/"), chunks: chunks.sort((a, b) => a.file.localeCompare(b.file)) });
        rendered.delete(env);
      },
    },
    writeBundle() {
      const env = this.environment?.name ?? "", ledger = ledgers.get(env);
      if (!ledger) return;
      mkdirSync(path.dirname(file(env)), { recursive: true });
      writeFileSync(file(env), JSON.stringify(ledger) + "\n");
    },
  };
}
