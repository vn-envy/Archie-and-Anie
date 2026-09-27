import {brandMarkDataUri, brandFaviconDataUri} from '../brand-assets';
import { renderSvg } from '../architecture/render';
import {diagramPalette} from '../architecture/palette';
import type { Project } from './project';
import { mountStory, playerConfig, playerCss } from './story-player';
export const escapeHtml = (v: string) => v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
/** Where "Made with Archie & Anie" and "Remix" lead. Callers pass the live origin; the fallback
 *  is only for files rendered with no site context. */
export const DEFAULT_ORIGIN = 'https://archie-anie-studio.neekhil007.chatgpt.site';
/** Which surface a visitor came from. A closed set, so the counter never stores free text. */
export const REFS = ['shared-diagram', 'download', 'embed', 'remix'] as const;
export type Ref = (typeof REFS)[number];
export function renderPresentation(p: Project, meta: {
    url?: string;
    preview?: string;
    /** Site origin for attribution links, e.g. https://example.com (no trailing slash). */
    origin?: string;
    ref?: Ref;
    /** Public share id; adds a "Remix this diagram" action that opens a copy in the studio. */
    remixId?: string;
} = {}) {
    const origin = escapeHtml((meta.origin || DEFAULT_ORIGIN).replace(/\/+$/, '')), ref = meta.ref ?? (meta.url ? 'shared-diagram' : 'download');
    const remix = meta.remixId && /^[a-f0-9]{32}$/.test(meta.remixId) ? `<a class="presentation-remix" href="${origin}/?remix=${meta.remixId}&amp;ref=remix#studio" target="_blank" rel="noopener">Remix this diagram</a>` : '';
    const colors=diagramPalette(p.dark,p.componentPalette);
    const title = escapeHtml(p.architecture.title), description = escapeHtml(p.architecture.summary.slice(0, 200));
    const config = JSON.stringify(playerConfig(p)).replace(/</g, '\\u003c');
    const svg = renderSvg(p.architecture, { dark: p.dark, componentPalette: p.componentPalette, nodePalettes: p.nodePalettes, positions: p.positions, flowId: p.flowId, speed: 1, animated: true });
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Archie &amp; Anie</title><link rel="icon" href="${brandFaviconDataUri}"><meta name="description" content="${description}">${meta.url ? `<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${escapeHtml(meta.url)}"><meta property="og:image" content="${escapeHtml(meta.preview!)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="627"><meta property="og:site_name" content="Archie &amp; Anie"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${escapeHtml(meta.preview!)}">` : ''}<style>*{box-sizing:border-box}body{margin:0;background:${colors.background};color:${colors.ink};font:14px/1.5 system-ui,sans-serif;height:100dvh;display:flex;flex-direction:column}header,footer{display:flex;align-items:center;gap:14px;padding:12px 20px;flex-wrap:wrap}header strong{flex:1;min-width:140px}.presentation-brand{display:inline-flex;align-items:center;gap:7px;white-space:nowrap;text-decoration:none;font:20px/1 Georgia,serif}.presentation-brand img{width:29px;height:29px;object-fit:contain}.presentation-brand small{font:11px/1.4 system-ui,sans-serif;opacity:.65}.presentation-remix{padding:8px 14px;border-radius:999px;background:${colors.accent};color:${colors.packetRim};text-decoration:none;font-weight:600;white-space:nowrap}a{color:inherit}#stage{position:relative;flex:1;min-height:0;overflow:hidden;--journey-surface:${colors.surface};--journey-ink:${colors.ink}}#stage>svg{width:100%;height:100%;display:block}button,select{font:inherit;background:${colors.surface};color:inherit;border:1px solid ${colors.ink}40;border-radius:8px;padding:7px 11px;cursor:pointer}button[aria-pressed=true]{background:${colors.accent};color:${colors.packetRim}}#status{margin-left:auto;font-variant-numeric:tabular-nums}button:focus-visible,a:focus-visible{outline:2px solid ${colors.accent};outline-offset:3px}${playerCss}</style></head><body><header><strong>${title}</strong><a class="presentation-brand" aria-label="Made with Archie &amp; Anie" href="${origin}/?ref=${ref}#studio" target="_blank" rel="noopener"><img src="${brandMarkDataUri(p.dark)}" alt="" width="29" height="29"><span><small>Made with</small> Archie <em>&amp;</em> Anie ↗</span></a>${remix}</header><main id="stage" aria-label="Animated diagram">${svg}</main><aside id="details" aria-label="Component details"></aside><footer><button id="play">Pause</button><button id="restart">Restart story</button><button id="story">Story</button><button id="flow">Full flow</button><button id="previous" aria-label="Previous component">←</button><button id="next" aria-label="Next component">→</button><span id="status" role="status"></span></footer><script>const config=${config};let state;const player=(${mountStory.toString()})(document.getElementById('stage'),config,s=>{state=s;document.getElementById('play').textContent=s.playing?'Pause':'Play';document.getElementById('story').setAttribute('aria-pressed',s.mode==='story');document.getElementById('flow').setAttribute('aria-pressed',s.mode==='flow');document.getElementById('status').textContent=s.time.toFixed(1)+' / '+s.duration.toFixed(1)+'s';},document.getElementById('details'));document.getElementById('play').onclick=()=>player.play(!state.playing);document.getElementById('restart').onclick=()=>player.restart();document.getElementById('story').onclick=()=>player.setMode('story');document.getElementById('flow').onclick=()=>player.setMode('flow');document.getElementById('previous').onclick=()=>player.step(-1);document.getElementById('next').onclick=()=>player.step(1);</script></body></html>`;
}
/** Only visible presentation data may leave the browser when the user chooses Share. */
export function publicProject(p: Project): Project {
    return { ...p, architecture: { ...p.architecture, notes: [], nodes: p.architecture.nodes.map(n => ({ ...n, evidence: '' })), edges: p.architecture.edges.map(e => ({ ...e, evidence: '' })), boundaries: p.architecture.boundaries.map(b => ({ ...b, evidence: '' })) } };
}
