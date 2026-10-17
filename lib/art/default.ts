/** The default art source: the bundled library. lib/architecture/isometry-assets.ts imports this module, so every
 *  renderer has artwork with no import of its own. It is the only module the Worker's RSC build resolves to
 *  lib/art/none.ts (build/art-env-plugin.ts, WS-E); keep it a single side-effect import. */
import './bundled.ts';
