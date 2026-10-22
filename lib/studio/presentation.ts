import {brandMarkDataUri, brandFaviconDataUri} from '../brand-assets';
import { renderSvg } from '../architecture/render';
import { ROUTE_PATH, parsePath, MAX_ARC_RX, MAX_ARC_RY } from '../architecture/path';
import {diagramPalette} from '../architecture/palette';
import { projectNeedsV2, type Project } from './project';
import { MAX_SHAPES } from '../shapes/limits';
import { offer } from '../commerce/offer';
import { mountStory, playerConfig, playerCss } from './story-player';
export const escapeHtml = (v: string) => v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
/** Where "Made with Archie & Anie" and "Remix" lead. Callers pass the live origin; the fallback
 *  is only for files rendered with no site context. */
export const DEFAULT_ORIGIN = 'https://archieanie.app';
/** Which surface a visitor came from. A closed set, so the counter never stores free text. */
export { REFS, type Ref } from './refs';
import type { Ref } from './refs';
/** The animated diagram a presentation plays. Exported so one render can serve a share's page, embed and image. */
export const presentationSvg = (p: Project, routes?: Record<string, string>) => renderSvg(p.architecture, { dark: p.dark, componentPalette: p.componentPalette, nodePalettes: p.nodePalettes, positions: p.positions, routes, flowId: p.flowId, speed: 1, animated: true });
/** The largest diagram a public copy may hold. The Worker draws a share once, when it is published; at these
 *  sizes that one render stays within a few milliseconds of CPU (scripts/check-share-render.ts measures it).
 *  Bigger diagrams still download as animated HTML, video or SVG. `shapes` is MAX_SHAPES (lib/shapes/limits.ts). */
export const SHARE_LIMITS = { components: 30, connections: 60, groups: 30, flows: 30, bytes: 150000, shapes: MAX_SHAPES } as const;
/** A ring arc's radii, as the route grammar spells them (A<rx> <ry> 0 0 <sweep> <x> <y>). */
const ARC = /A(\d+(?:\.\d+)?) (\d+(?:\.\d+)?) /g;
/** The browser's edge routes for exactly this project's edges, or null. A bad route can only draw its own share
 *  badly: each one is numbers and four letters, never markup. Routes are ROUTE_PATH (a move, then horizontal and
 *  vertical runs, inside the canvas range), and D21 allows one ring arc in a cycle view's ring edge: an arc only on an
 *  edge from one loop member to the next (the closing edge included), at most one per route, rx at most 1,500 and ry
 *  at most 900, and only an arc parsePath reads, so the render that follows cannot throw on it. */
export function routesFor(p: Project, routes: unknown) {
    if (!routes || typeof routes !== 'object' || Array.isArray(routes) || Object.keys(routes).length !== p.architecture.edges.length) return null;
    const view = p.architecture.view, feedback = new Set(view?.feedback), loop = view?.kind === 'cycle' ? view.loop ?? [] : [];
    const ring = new Set(loop.map((id, i) => `${id}\u0000${loop[(i + 1) % loop.length]}`));
    const out: Record<string, string> = {};
    for (const e of p.architecture.edges) {
        const d = Object.hasOwn(routes, e.id) ? (routes as Record<string, unknown>)[e.id] : null;
        if (typeof d !== 'string' || d.length > 800 || !ROUTE_PATH.test(d) || d.match(/-?\d+(?:\.\d+)?/g)!.some(v => Math.abs(+v) > 20000)) return null;
        const arcs = [...d.matchAll(ARC)];
        if (arcs.length && (arcs.length > 1 || feedback.has(e.id) || !ring.has(`${e.source}\u0000${e.target}`) || +arcs[0][1] > MAX_ARC_RX || +arcs[0][2] > MAX_ARC_RY)) return null;
        if (arcs.length) try { parsePath(d); } catch { return null; }
        out[e.id] = d;
    }
    return out;
}
/** Why this diagram cannot be published as a public copy, or '' when it can. */
export function shareProblem(p: Project) {
    const a = p.architecture, L = SHARE_LIMITS;
    if (a.nodes.length > L.components || a.edges.length > L.connections || a.boundaries.length > L.groups || a.flows.length > L.flows)
        return `Public copies hold up to ${L.components} components and ${L.connections} connections. Download the animated HTML or a video to share this one.`;
    if (Object.keys(a.shapes ?? {}).length > L.shapes) return `Public copies hold up to ${L.shapes} kit shapes. Download the animated HTML or a video to share this one.`;
    if (JSON.stringify(p).length > L.bytes) return 'This diagram is too large for a public copy. Download the animated HTML or a video to share it.';
    return '';
}
const plainPage = (title: string, body: string, css = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)} · Archie &amp; Anie</title><link rel="icon" href="${brandFaviconDataUri}"><style>body{margin:0;min-height:100dvh;display:grid;place-content:center;gap:8px;padding:24px;box-sizing:border-box;text-align:center;font:14px/1.5 system-ui,sans-serif;background:#f8f9fc;color:#1d2129}a{color:#8060c9}@media(prefers-color-scheme:dark){body{background:#171923;color:#f3f5f8}a{color:#b49aef}}${css}</style></head><body>${body}</body></html>`;
/** What a removed or unknown share shows, on /s, /e and the report page alike: branded, with a way into the studio. */
export function removedPage(origin: string, ref: Ref) {
    const home = escapeHtml(`${origin.replace(/\/+$/, '')}/?ref=${ref}#studio`);
    return plainPage('Diagram removed', `<img src="${brandMarkDataUri(false)}" alt="" width="48" height="48" style="margin:auto"><p>This diagram is no longer available.</p><a href="${home}" target="_blank" rel="noopener">Make your own with Archie &amp; Anie ↗</a>`);
}
const legal = (origin: string, report: string) => `Shared by an Archie &amp; Anie user, who is responsible for it under our <a href="${origin}/terms#use" target="_blank" rel="noopener">acceptable use terms</a>. <a href="${report}" target="_blank" rel="noopener">Report this diagram</a>`;
/** A share published before its edge routes were stored (the Worker never routes): its card image, a link that
 *  plays it in the studio, and the same credit and report line as the full page. No script. */
export function renderStill(p: Project, meta: { url: string; origin: string; id: string; badge: boolean; report: string; embed?: boolean }) {
    const origin = escapeHtml(meta.origin.replace(/\/+$/, '')), title = escapeHtml(p.architecture.title);
    return plainPage(p.architecture.title, `<h1 style="margin:0;font-size:20px">${title}</h1><img src="${escapeHtml(meta.url)}/preview.png" alt="${title}" width="1200" height="627" style="max-width:min(100%,960px);height:auto;border-radius:12px;margin:auto"><p>This link shows a still picture of the diagram. <a href="${origin}/?remix=${meta.id}&amp;ref=remix#studio" target="_blank" rel="noopener">Play it in the studio ↗</a></p>${meta.badge ? `<a href="${origin}/?ref=${meta.embed ? 'embed' : 'shared-diagram'}#studio" target="_blank" rel="noopener">Made with Archie &amp; Anie ↗</a>` : ''}<p style="font-size:12px;opacity:.7">${legal(origin, escapeHtml(meta.report))}</p>`);
}
/** The form behind every shared page's Report link. Its one script posts JSON to /api/shares/{id}/report. */
export function reportPage(origin: string, id: string, title: string) {
    const base = escapeHtml(origin.replace(/\/+$/, '')), page = `${base}/s/${id}`;
    const reasons = [['phishing', 'Phishing, a scam or a fake sign-in'], ['spam', 'Spam or advertising'], ['impersonation', 'Pretends to be a person or company'], ['illegal', 'Illegal or harmful content'], ['other', 'Something else']];
    return plainPage('Report a shared diagram', `<form id="report"><h1>Report a shared diagram</h1><p>“${escapeHtml(title)}” at <a href="${page}">${page}</a>. We review every report and remove diagrams that break our <a href="${base}/terms#use">acceptable use terms</a>.</p><fieldset><legend>What is wrong with it?</legend>${reasons.map(([v, l], i) => `<label><input type="radio" name="reason" value="${v}"${i ? '' : ' required'}> ${l}</label>`).join('')}</fieldset><label>Anything we should know (optional)<textarea name="detail" maxlength="500" rows="4"></textarea></label><button type="submit">Send report</button><p id="status" role="status"></p><noscript><p>Reporting needs JavaScript. You can also email <a href="mailto:${offer.contact}">${offer.contact}</a>.</p></noscript></form><script>const f=document.getElementById('report'),s=document.getElementById('status'),b=f.querySelector('button');f.onsubmit=async e=>{e.preventDefault();const d=new FormData(f);b.disabled=true;s.textContent='Sending…';try{const r=await fetch('/api/shares/${id}/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reason:d.get('reason'),detail:d.get('detail')||''})}),j=await r.json();s.textContent=r.ok?'Thank you. We will review this diagram.':j.error||'The report could not be sent. Please try again.';if(r.ok)f.querySelectorAll('input,textarea').forEach(x=>x.disabled=true);else b.disabled=false;}catch{s.textContent='The report could not be sent. Please try again.';b.disabled=false;}};</script>`,
        'form{display:grid;gap:12px;text-align:left;max-width:440px;margin:auto}h1{margin:0;font-size:20px}p{margin:0}fieldset{display:grid;gap:6px;border:0;padding:0;margin:0}legend{font-weight:600;margin-bottom:4px}label{display:grid;gap:4px}fieldset label{display:block}textarea,button{font:inherit}button{padding:8px 14px;border-radius:8px;justify-self:start;cursor:pointer}input,textarea{accent-color:#8060c9}');
}
export function renderPresentation(p: Project, meta: {
    url?: string;
    preview?: string;
    /** Site origin for attribution links, e.g. https://example.com (no trailing slash). */
    origin?: string;
    ref?: Ref;
    /** Public share id; adds a "Remix this diagram" action that opens a copy in the studio. */
    remixId?: string;
    /** Framed on someone else's page: compact chrome, no feed metadata, a quiet credit and an
     *  "Open full view" link to `url` instead of calls to action. */
    embed?: boolean;
    /** false on Latte and Affogato downloads, embeds and shares: no "Made with" mark or credit. */
    badge?: boolean;
    /** Edge paths routed by the browser that published the share, so the Worker never routes. */
    routes?: Record<string, string>;
    /** The animated diagram already rendered with these options (one render serves page, embed and image). */
    svg?: string;
    /** A hosted share's report page: adds a "Report" link, and on the full page the acceptable-use line. */
    report?: string;
} = {}) {
    const origin = escapeHtml((meta.origin || DEFAULT_ORIGIN).replace(/\/+$/, '')), ref = meta.ref ?? (meta.url ? 'shared-diagram' : 'download');
    const embed = !!meta.embed, remix = !embed && meta.remixId && /^[a-f0-9]{32}$/.test(meta.remixId) ? `<a class="presentation-remix" href="${origin}/?remix=${meta.remixId}&amp;ref=remix#studio" target="_blank" rel="noopener">Remix this diagram</a>` : '';
    const colors=diagramPalette(p.dark,p.componentPalette), credit = meta.badge !== false, report = meta.report ? escapeHtml(meta.report) : '';
    const title = escapeHtml(p.architecture.title), description = escapeHtml(p.architecture.summary.slice(0, 200));
    const config = JSON.stringify(playerConfig(p)).replace(/</g, '\\u003c');
    const svg = meta.svg ?? presentationSvg(p, meta.routes);
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Archie &amp; Anie</title><link rel="icon" href="${brandFaviconDataUri}"><meta name="description" content="${description}">${embed || report ? '<meta name="robots" content="noindex">' : ''}${embed && meta.url ? `<link rel="canonical" href="${escapeHtml(meta.url)}">` : ''}${meta.url && !embed ? `<link rel="alternate" type="application/json+oembed" href="${origin}/api/oembed?url=${encodeURIComponent(meta.url)}&amp;format=json" title="${title}"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${escapeHtml(meta.url)}"><meta property="og:image" content="${escapeHtml(meta.preview!)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="627"><meta property="og:site_name" content="Archie &amp; Anie"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${escapeHtml(meta.preview!)}">` : ''}<style>*{box-sizing:border-box}body{margin:0;background:${colors.background};color:${colors.ink};font:14px/1.5 system-ui,sans-serif;height:100dvh;display:flex;flex-direction:column}header,footer{display:flex;align-items:center;gap:14px;padding:12px 20px;flex-wrap:wrap}header strong{flex:1;min-width:140px}.presentation-brand{display:inline-flex;align-items:center;gap:7px;white-space:nowrap;text-decoration:none;font:20px/1 Georgia,serif}.presentation-brand img{width:29px;height:29px;object-fit:contain}.presentation-brand small{font:11px/1.4 system-ui,sans-serif;opacity:.65}.presentation-remix{padding:8px 14px;border-radius:999px;background:${colors.accent};color:${colors.packetRim};text-decoration:none;font-weight:600;white-space:nowrap}a{color:inherit}#stage{position:relative;flex:1;min-height:0;overflow:hidden;--journey-surface:${colors.surface};--journey-ink:${colors.ink}}#stage>svg{width:100%;height:100%;display:block}button,select{font:inherit;background:${colors.surface};color:inherit;border:1px solid ${colors.ink}40;border-radius:8px;padding:7px 11px;cursor:pointer}button[aria-pressed=true]{background:${colors.accent};color:${colors.packetRim}}#status{margin-left:auto;font-variant-numeric:tabular-nums}button:focus-visible,a:focus-visible{outline:2px solid ${colors.accent};outline-offset:3px}.presentation-legal{margin:0;padding:0 20px 10px;font-size:12px;opacity:.7}.presentation-legal a,.embed-report{text-decoration:underline;text-underline-offset:2px}${embed ? `.embed header,.embed footer{padding:6px 12px;gap:8px;font-size:13px;flex-wrap:nowrap}.embed header strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.embed-open,.embed-credit{white-space:nowrap;text-decoration:none;opacity:.8}.embed-open:hover,.embed-credit:hover{opacity:1;text-decoration:underline}.embed-credit{display:inline-flex;align-items:center;gap:5px;font-size:12px}.embed footer button{padding:4px 9px;font-size:13px}.embed #status{font-size:12px;opacity:.7}.embed-report{white-space:nowrap;font-size:12px;opacity:.7}@media(max-width:520px){.embed #status,.embed #restart{display:none}.embed-credit{margin-left:auto}}` : ''}${playerCss}</style></head><body${embed ? ' class="embed"' : ''}>${embed ? `<header><strong title="${title}">${title}</strong>${meta.url ? `<a class="embed-open" href="${escapeHtml(meta.url)}" target="_blank" rel="noopener">Open full view ↗</a>` : ''}</header>` : `<header><strong>${title}</strong>${!credit?'':`<a class="presentation-brand" aria-label="Made with Archie &amp; Anie" href="${origin}/?ref=${ref}#studio" target="_blank" rel="noopener"><img src="${brandMarkDataUri(p.dark)}" alt="" width="29" height="29"><span><small>Made with</small> Archie <em>&amp;</em> Anie ↗</span></a>`}${remix}</header>`}<main id="stage" aria-label="Animated diagram">${svg}</main><footer><button id="play">Pause</button><button id="restart">Restart story</button><button id="story"${embed ? ' hidden' : ''}>Story</button><button id="flow"${embed ? ' hidden' : ''}>Full flow</button><button id="previous" aria-label="Previous component">←</button><button id="next" aria-label="Next component">→</button><span id="status" role="status"></span>${embed && credit ? `<a class="embed-credit" href="${origin}/?ref=embed#studio" target="_blank" rel="noopener"><img src="${brandMarkDataUri(p.dark)}" alt="" width="16" height="16">Made with Archie &amp; Anie</a>` : ''}${embed && report ? `<a class="embed-report" href="${report}" target="_blank" rel="noopener">Report</a>` : ''}</footer>${!embed && report ? `<p class="presentation-legal">${legal(origin, report)}</p>` : ''}<script>const config=${config};let state;const player=(${mountStory.toString()})(document.getElementById('stage'),config,s=>{state=s;document.getElementById('play').textContent=s.playing?'Pause':'Play';document.getElementById('story').setAttribute('aria-pressed',s.mode==='story');document.getElementById('flow').setAttribute('aria-pressed',s.mode==='flow');document.getElementById('status').textContent=s.time.toFixed(1)+' / '+s.duration.toFixed(1)+'s';});document.getElementById('play').onclick=()=>player.play(!state.playing);document.getElementById('restart').onclick=()=>player.restart();document.getElementById('story').onclick=()=>player.setMode('story');document.getElementById('flow').onclick=()=>player.setMode('flow');document.getElementById('previous').onclick=()=>player.step(-1);document.getElementById('next').onclick=()=>player.step(1);</script></body></html>`;
}
/** Only visible presentation data may leave the browser when the user chooses Share. A node's `rep` (how its icon
 *  was chosen) is editor metadata and stays behind; `subject`, `shapes`, `view`, `node.shape`, `carries` and `say` draw
 *  the diagram and go. The copy is version 2 only when it still needs a version-2 field, the presentation's included
 *  (a dwell above 7, a stepDwell), so a narrated share reopens, redraws and remixes as version 2. */
export function publicProject(p: Project): Project {
    const architecture = { ...p.architecture, notes: [], nodes: p.architecture.nodes.map(n => { const out = { ...n, evidence: '' }; delete out.rep; return out; }), edges: p.architecture.edges.map(e => ({ ...e, evidence: '' })), boundaries: p.architecture.boundaries.map(b => ({ ...b, evidence: '' })) };
    return { ...p, version: projectNeedsV2({ ...p, architecture }) ? 2 : 1, architecture };
}
