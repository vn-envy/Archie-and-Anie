import { fileURLToPath } from "node:url";
import type { Logger, Plugin } from "vite";

/** Keeps the bundled icon art out of chosen Vite environments (docs/strategy/p2-explain-foundation-plan.md, D7).
 *  lib/art/default.ts is the one module that pulls the 14 MB library into a bundle (through
 *  lib/architecture/isometry-assets.ts). In each environment named in `without` (by default the Worker's `rsc`
 *  environment, where every route handler lives) it resolves to lib/art/none.ts instead, and the share renders there
 *  load per-id art from static assets (lib/art/worker.ts). The `ssr` child environment and the client keep the
 *  bundled art. scripts/check-startup.ts proves the outcome on the built files; the plugin also says at build time
 *  which environments it saw, so a renamed environment cannot quietly put the art back. */
const DEFAULT = fileURLToPath(new URL("../lib/art/default.ts", import.meta.url));
const NONE = fileURLToPath(new URL("../lib/art/none.ts", import.meta.url));
const bare = (id: string) => id.split("?")[0].replace(/\\/g, "/");

export function artEnvPlugin(o: { without?: string[] } = {}): Plugin {
  const without = o.without ?? ["rsc"];
  const swapped = new Set<string>();
  const kept = new Set<string>();
  let command: "build" | "serve" = "build";
  let logger: Logger | undefined;
  return {
    name: "archie:art-env",
    enforce: "pre",
    configResolved(config) {
      command = config.command;
      logger = config.logger;
      const names = Object.keys(config.environments ?? {});
      const absent = without.filter((name) => !names.includes(name));
      if (absent.length)
        config.logger.warn(`[art-env] no environment named ${absent.join(", ")} (environments: ${names.join(", ") || "none"}); the bundled art stays everywhere.`);
    },
    async resolveId(source, importer, options) {
      if (!importer || !/(^|\/)default(\.ts)?$/.test(source)) return null;
      const name = this.environment?.name ?? "";
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved || bare(resolved.id) !== bare(DEFAULT)) return resolved;
      if (!without.includes(name)) {
        kept.add(name);
        return resolved;
      }
      swapped.add(name);
      return NONE;
    },
    buildEnd() {
      if (command !== "build") return;
      const name = this.environment?.name ?? "";
      if (swapped.has(name)) logger?.info(`[art-env] ${name}: lib/art/default.ts resolved to lib/art/none.ts (no bundled art)`);
      else if (kept.has(name)) logger?.info(`[art-env] ${name}: bundled art kept`);
    },
  };
}
