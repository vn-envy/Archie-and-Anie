import { fileURLToPath } from "node:url";
import type { Logger, Plugin } from "vite";

/** Keeps bundled art out of chosen Vite environments (docs/strategy/p2-explain-foundation-plan.md, D7; P3 plan, D8).
 *  Each swap names a default module and the empty module it resolves to instead:
 *  - lib/art/default.ts pulls the 14 MB icon library into a bundle (through lib/architecture/isometry-assets.ts). In
 *    each environment named in `without` (by default the Worker's `rsc` environment, where every route handler lives)
 *    it becomes lib/art/none.ts, and the share renders there load per-id art from static assets (lib/art/worker.ts).
 *    The `ssr` child environment and the client keep the bundled art.
 *  - lib/art/kit-default.ts (the art of every kit-shape id) and lib/shapes/registry-default.ts (every spec) are for
 *    Node only. In each environment named in `kitWithout` (by default rsc, ssr and client: every bundle) they become
 *    lib/art/kit-none.ts and lib/shapes/registry-none.ts, so a bundle holds only the frozen six and loads any other id
 *    from /kit/<id>.json.
 *  scripts/check-startup.ts proves the outcome on the built files; the plugin also says at build time which
 *  environments it saw, so a renamed environment cannot quietly put the art back. */
const at = (file: string) => fileURLToPath(new URL(`../${file}`, import.meta.url));
const bare = (id: string) => id.split("?")[0].replace(/\\/g, "/");
type Swap = { from: string; to: string; envs: string[]; what: string };

export function artEnvPlugin(o: { without?: string[]; kitWithout?: string[] } = {}): Plugin {
  const kitEnvs = o.kitWithout ?? ["rsc", "ssr", "client"];
  const swaps: Swap[] = [
    { from: "lib/art/default.ts", to: "lib/art/none.ts", envs: o.without ?? ["rsc"], what: "bundled art" },
    { from: "lib/art/kit-default.ts", to: "lib/art/kit-none.ts", envs: kitEnvs, what: "kit art beyond the six" },
    { from: "lib/shapes/registry-default.ts", to: "lib/shapes/registry-none.ts", envs: kitEnvs, what: "kit specs beyond the six" },
  ];
  const resolved = swaps.map((s) => ({ ...s, path: bare(at(s.from)), none: at(s.to) }));
  const swapped = new Map<string, Set<string>>(), kept = new Map<string, Set<string>>();
  const note = (m: Map<string, Set<string>>, env: string, from: string) => (m.get(env) ?? m.set(env, new Set()).get(env)!).add(from);
  let command: "build" | "serve" = "build";
  let logger: Logger | undefined;
  return {
    name: "archie:art-env",
    enforce: "pre",
    configResolved(config) {
      command = config.command;
      logger = config.logger;
      const names = Object.keys(config.environments ?? {});
      for (const s of swaps) {
        const absent = s.envs.filter((name) => !names.includes(name));
        if (absent.length)
          config.logger.warn(`[art-env] no environment named ${absent.join(", ")} (environments: ${names.join(", ") || "none"}); ${s.from} keeps its ${s.what} there.`);
      }
    },
    async resolveId(source, importer, options) {
      if (!importer || !/(^|\/)(kit-|registry-)?default(\.ts)?$/.test(source)) return null;
      const name = this.environment?.name ?? "";
      const r = await this.resolve(source, importer, { ...options, skipSelf: true });
      const swap = r && resolved.find((s) => s.path === bare(r.id));
      if (!r || !swap) return r;
      if (!swap.envs.includes(name)) {
        note(kept, name, swap.from);
        return r;
      }
      note(swapped, name, swap.from);
      return swap.none;
    },
    buildEnd() {
      if (command !== "build") return;
      const name = this.environment?.name ?? "";
      for (const s of swaps) {
        if (swapped.get(name)?.has(s.from)) logger?.info(`[art-env] ${name}: ${s.from} resolved to ${s.to} (no ${s.what})`);
        else if (kept.get(name)?.has(s.from)) logger?.info(`[art-env] ${name}: ${s.what} kept`);
      }
    },
  };
}
