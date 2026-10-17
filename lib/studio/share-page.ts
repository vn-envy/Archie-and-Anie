import { parseProject, type Project } from './project';
import { publicProject, presentationSvg, renderPresentation, renderStill, routesFor } from './presentation';
import { readmeSvg } from './readme-svg';
/** A share's stored files, drawn exactly as the Worker draws them (lib/studio/shares.ts). This module has no Worker
 *  imports, so Node draws the very same bytes from the bundled art: the switch matrix and the staging smoke compare
 *  what the Worker stored, with its per-id art from static assets, against these. */
export type Artifact = 'page' | 'embed' | 'readme';
export type ShareContext = { id: string; origin: string; badge: boolean; routes?: Record<string, string> };
/** The page, embed or README image of share `c.id` for `c.origin`. `svg` is the diagram render the page and the embed
 *  share at publish time; `still` is the page for a share whose routes were never stored. */
export function shareBody(p: Project, kind: Artifact, c: ShareContext, svg?: string, still = false): string {
    const url = `${c.origin}/s/${c.id}`, report = `${url}/report`;
    if (kind === 'readme') return readmeSvg(p, { badge: c.badge, routes: c.routes, svg: (p.speed || 1) === 1 ? svg : undefined });
    if (still) return renderStill(p, { url, origin: c.origin, id: c.id, badge: c.badge, report, embed: kind === 'embed' });
    return kind === 'page'
        ? renderPresentation(p, { url, preview: url + '/preview.png', origin: c.origin, ref: 'shared-diagram', remixId: c.id, badge: c.badge, routes: c.routes, report, svg })
        : renderPresentation(p, { url, origin: c.origin, ref: 'embed', embed: true, badge: c.badge, routes: c.routes, report, svg });
}
const PLAYER = 'const player=(', CALL = ")(document.getElementById('stage'),config,";
/** The source text of the story player inlined in a page or embed (mountStory.toString()), or null. The Worker's
 *  bundle minifies that function and Node's does not, so it is the one part of a page whose bytes depend on the build. */
export function playerSource(html: string): string | null {
    const start = html.indexOf(PLAYER), end = start < 0 ? -1 : html.indexOf(CALL, start);
    return end < 0 ? null : html.slice(start + PLAYER.length, end);
}
/** `expected` (drawn in Node) with the player source of `actual` (drawn by the Worker) in place of its own, so the two
 *  compare byte for byte everywhere else: the diagram, its art, the config, the styles and the markup. Check
 *  separately that the adopted source is the built mountStory (scripts/check-startup.ts finds it in dist/server). */
export function adoptPlayer(expected: string, actual: string): string {
    const mine = playerSource(expected), theirs = playerSource(actual);
    if (mine === null || theirs === null) return expected;
    const at = expected.indexOf(PLAYER) + PLAYER.length;
    return expected.slice(0, at) + theirs + expected.slice(at + mine.length);
}
/** What publishing `project` with `routes` (the body the studio posts) stores as share `c.id`: `published` is
 *  r1/page.html and r1/embed.html as written at publish time; `drawn(origin)` is what a later draw from source.json
 *  gives (the README image on its first request, and any redraw for another origin). Throws when the project would
 *  not publish or the routes do not fit it. */
export function expectedShare(project: unknown, routes: unknown, c: { id: string; origin: string; badge: boolean }) {
    const p = publicProject(parseProject(JSON.stringify(project))), r = routesFor(p, routes);
    if (!r) throw new Error('These routes do not belong to this project.');
    const ctx: ShareContext = { ...c, routes: r }, svg = presentationSvg(p, r), stored = parseProject(JSON.stringify(p));
    return {
        project: p,
        published: { page: shareBody(p, 'page', ctx, svg), embed: shareBody(p, 'embed', ctx, svg) },
        drawn: (origin = c.origin) => { const at = { ...ctx, origin }; return { page: shareBody(stored, 'page', at), embed: shareBody(stored, 'embed', at), readme: shareBody(stored, 'readme', at) }; },
    };
}
