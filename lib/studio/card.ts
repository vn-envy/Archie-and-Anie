import { renderSvg, escapeXml, layout } from '../architecture/render';
import { diagramPalette } from '../architecture/palette';
import { brandMarkDataUri } from '../brand-assets';
import type { Project } from './project';
import { surfaceCopy } from './copy';
/** Feed card and carousel pages as plain SVG strings: pure, so node can test what the
 *  browser later rasterises. System fonts only — an SVG drawn through <img> cannot load webfonts. */
export const CARD = { width: 1200, height: 627 } as const;
export const PAGE = { width: 1080, height: 1350 } as const;
const FONT = "'IBM Plex Sans',Inter,'Segoe UI',Arial,sans-serif", SERIF = "Georgia,'Times New Roman',serif";
/** Greedy word wrap on an average glyph width; the last kept line gets an ellipsis when cut. */
export function wrap(text: string, max: number, maxLines: number) {
    const out: string[] = [];
    for (const word of text.trim().split(/\s+/).filter(Boolean)) {
        const last = out.length - 1, piece = word.length > max ? word.slice(0, max - 1) + '…' : word;
        if (last >= 0 && (out[last] + ' ' + piece).length <= max) out[last] += ' ' + piece;
        else out.push(piece);
    }
    if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = out[maxLines - 1].replace(/[\s.,;:]*$/, '').slice(0, max - 1) + '…'; }
    return out;
}
/** The brand mark is inlined as a nested <svg>, not a data: <image>, so every rasteriser
 *  (and Safari's canvas taint rules) treats the card as one self-contained document. */
function brandMark(x: number, y: number, size: number, dark: boolean) {
    const mark = decodeURIComponent(brandMarkDataUri(dark).slice('data:image/svg+xml,'.length));
    return mark.replace(/<title>[\s\S]*?<\/desc>/, '').replace(/^<svg\b[^>]*?viewBox="([^"]+)"[^>]*>/, (_m, box) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${box}" aria-hidden="true">`);
}
const brandLine = (x: number, y: number, size: number, dark: boolean, ink: string) => `${brandMark(x, y - size * .78, size, dark)}<text x="${x + size + 10}" y="${y}" font-family="${SERIF}" font-size="${size * .78}" fill="${ink}">Archie <tspan font-style="italic">&amp;</tspan> Anie</text>`;
/** The diagram as a nested viewport: its own viewBox keeps geometry intact while it is scaled
 *  into the given box. Editor framing (interactive) is tight and carries no legend, which is
 *  noise at thumbnail size. Extra CSS lets carousel pages spotlight one step. */
export function diagramInto(p: Project, box: { x: number; y: number; width: number; height: number }, css = '', focus?: string[]) {
    let svg = renderSvg(p.architecture, { dark: p.dark, componentPalette: p.componentPalette, nodePalettes: p.nodePalettes, positions: p.positions, interactive: true, transparent: true });
    if (focus) svg = svg.replace(/viewBox="([^"]+)"/, (m, view: string) => { const v = zoomTo(p, focus, view.split(' ').map(Number), box.width / box.height); return v ? `viewBox="${v.join(' ')}"` : m; });
    return svg.replace(/^<svg\b([^>]*)>/, (_m, attrs: string) => `<svg${attrs.replace(/\s(?:width|height|role|aria-labelledby|style)="[^"]*"/g, '')} x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" aria-hidden="true">`).replace('</defs>', `</defs>${css ? `<style>${css}</style>` : ''}`);
}
/** A viewBox around the given components (icon, caption and a little context), stretched to the
 *  panel's aspect ratio and kept inside the full drawing. Portrait carousel pages would otherwise
 *  shrink a wide diagram until one step's labels are unreadable. */
function zoomTo(p: Project, ids: string[], [x0, y0, w0, h0]: number[], aspect: number) {
    const points = layout(p.architecture, p.positions).points, at = ids.map(id => points.get(id)).filter((v): v is { x: number; y: number } => !!v);
    if (!at.length) return null;
    let x = Math.min(...at.map(v => v.x)) - 250, y = Math.min(...at.map(v => v.y)) - 230, w = Math.max(...at.map(v => v.x)) + 250 - x, h = Math.max(...at.map(v => v.y)) + 230 - y;
    if (w / h < aspect) { const grow = h * aspect - w; x -= grow / 2; w += grow; } else { const grow = w / aspect - h; y -= grow / 2; h += grow; }
    if (w >= w0 * .9 || h >= h0 * .9) return null;
    x = Math.min(Math.max(x, x0), x0 + w0 - w); y = Math.min(Math.max(y, y0), y0 + h0 - h);
    return [x, y, w, h].map(v => Math.round(v));
}
function backdrop(width: number, height: number, p: Project) {
    const c = diagramPalette(p.dark, p.componentPalette);
    return `<defs><pattern id="card-dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="${c.dots}"/></pattern></defs><rect width="${width}" height="${height}" fill="${c.background}"/><rect width="${width}" height="${height}" fill="url(#card-dots)"/>`;
}
/** Rough rendered width of a line: capitals, arrows and other symbols run wider than the average glyph wrap()
 *  assumes, so a title full of them is set smaller rather than run into the diagram or off the card. */
const ink = (line: string, size: number) => [...line].reduce((w, ch) => w + (/[MW]|[^\x00-\x7f]/.test(ch) ? .95 : /[mw]/.test(ch) ? .82 : /[A-Z0-9]/.test(ch) ? .7 : /[\sil.,:;'|!]/.test(ch) ? .3 : .56), 0) * size;
const fit = (lines: string[], size: number, room: number) => Math.min(size, Math.floor(room * size / Math.max(1, ...lines.map(l => ink(l, size)))));
const open = (w: number, h: number, label: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(label)}">`;
/** 1200×627 link-preview card: brand, a title large enough to read in a phone feed, then the
 *  diagram. Wide diagrams sit under the title; tall ones beside it, whichever draws them larger.
 *  `badge: false` (Latte and Affogato) leaves the brand off: beside a tall diagram the title moves up into its
 *  place; above a wide one the component count takes it, so the title never runs into that line. */
export function cardSvg(p: Project, o: { badge?: boolean } = {}) {
    const { width: W, height: H } = CARD, c = diagramPalette(p.dark, p.componentPalette), a = p.architecture;
    const title = a.title.trim() || surfaceCopy(a.subject).cardFallbackTitle, graph = a.nodes.length ? diagramInto(p, { x: 0, y: 0, width: 1, height: 1 }) : '';
    const [dw, dh] = (graph.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/)?.slice(1) || ['16', '9']).map(Number);
    const meta = `${a.nodes.length} component${a.nodes.length === 1 ? '' : 's'} · ${a.flows.length} flow${a.flows.length === 1 ? '' : 's'} · press play`;
    const panel = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${c.surface}" fill-opacity=".72" stroke="${c.accent}" stroke-opacity=".22"/>`
        + (graph ? graph.replace(/ x="0" y="0" width="1" height="1"/, ` x="${x + 16}" y="${y + 14}" width="${w - 32}" height="${h - 28}"`) : '');
    const heading = (x: number, y: number, size: number, lines: string[]) => `<text font-family="${FONT}" font-size="${size}" font-weight="700" letter-spacing="-.5" fill="${c.ink}">${lines.map((l, i) => `<tspan x="${x}" y="${y + i * size * 1.14}">${escapeXml(l)}</tspan>`).join('')}</text>`;
    // The accent rule is brand colour; a mono palette's accent is plain ink and would read as a glitch.
    const out = open(W, H, `${title} · Archie & Anie`) + backdrop(W, H, p) + (c.mono ? '' : `<rect width="${W}" height="10" fill="${c.accent}"/>`);
    const brand = o.badge !== false, lift = brand ? 0 : 56;
    const sideScale = Math.min(656 / dw, 535 / dh), wanted = title.length > 44 ? 42 : 52, lines = wrap(title, Math.floor(1080 / (wanted * .56)), 2), size = fit(lines, wanted, W - 112);
    const top = 140 + (lines.length - 1) * size * 1.14 + 30, stackScale = Math.min(1088 / dw, (H - top - 52) / dh);
    if (sideScale > stackScale * 1.15) {
        const side = wrap(title, 15, 4), s = fit(side, side.length > 3 ? 44 : 52, 416);
        return out + (brand ? brandLine(56, 80, 36, p.dark, c.ink) : '') + heading(56, 190 - lift * 1.3, s, side)
            + `<text x="56" y="${H - 60}" font-family="${FONT}" font-size="20" fill="${c.muted}">${escapeXml(meta)}</text>` + panel(488, 36, 676, H - 72) + '</svg>';
    }
    return out + (brand ? brandLine(56, 72, 36, p.dark, c.ink) : '') + `<text x="${brand ? W - 56 : 56}" y="70"${brand ? ' text-anchor="end"' : ''} font-family="${FONT}" font-size="20" fill="${c.muted}">${escapeXml(meta)}</text>`
        + heading(56, 140, size, lines) + panel(40, top, W - 80, H - top - 24) + '</svg>';
}
/** The tour a carousel walks: the chosen flow, else the longest, matching the renderer. */
export function tourEdges(p: Project) {
    const a = p.architecture, flow = a.flows.find(f => f.id === p.flowId) || [...a.flows].sort((x, y) => y.edgeIds.length - x.edgeIds.length)[0];
    return (flow?.edgeIds || []).map(id => a.edges.find(e => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e);
}
/** Attribute selectors need their value quoted and escaped; ids are author text. */
const sel = (attr: string, v: string) => `[${attr}="${v.replace(/["\\]/g, '\\$&')}"]`;
function textBlock(x: number, y: number, lines: string[], size: number, fill: string, weight = 400, family = FONT) {
    return `<text font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}">${lines.map((l, i) => `<tspan x="${x}" y="${y + i * size * 1.3}">${escapeXml(l)}</tspan>`).join('')}</text>`;
}
/** LinkedIn document carousel: a title page, one page per tour step with that connection and
 *  its two components lit, and an end page with the brand and link. 1080×1350 (4:5) pages.
 *  `badge: false` (Latte and Affogato) drops the brand from every footer and from the end page. */
export function carouselPages(p: Project, link: string, o: { badge?: boolean } = {}) {
    const { width: W, height: H } = PAGE, c = diagramPalette(p.dark, p.componentPalette), a = p.architecture, steps = tourEdges(p), copy = surfaceCopy(a.subject);
    const label = (id: string) => a.nodes.find(n => n.id === id)?.label || id, host = link.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const brand = o.badge !== false, frame = (inner: string, page: number) => open(W, H, a.title) + backdrop(W, H, p) + (c.mono ? '' : `<rect width="${W}" height="12" fill="${c.accent}"/>`) + inner
        + (brand ? brandLine(64, H - 58, 34, p.dark, c.ink) : '') + `<text x="${W - 64}" y="${H - 60}" text-anchor="end" font-family="${FONT}" font-size="22" fill="${c.muted}">${page} / ${steps.length + 2}</text></svg>`;
    const kicker = (text: string) => `<text x="64" y="120" font-family="${FONT}" font-size="22" font-weight="700" letter-spacing="3" fill="${c.accent}">${text}</text>`;
    const titleLines = wrap(a.title, 30, 3), summary = wrap(a.summary, 58, 4), summaryTop = 200 + titleLines.length * 83 + 12, shotTop = summaryTop + summary.length * 36 + 30;
    const pages = [frame(kicker(copy.cardKicker) + textBlock(64, 200, titleLines, 64, c.ink, 700) + textBlock(64, summaryTop, summary, 28, c.muted)
        + (a.nodes.length ? diagramInto(p, { x: 48, y: shotTop, width: W - 96, height: 1150 - shotTop }) : '')
        + `<text x="64" y="1200" font-family="${FONT}" font-size="26" font-weight="600" fill="${c.accent}">${steps.length ? `${steps.length} steps · swipe →` : 'Swipe →'}</text>`, 1)];
    steps.forEach((e, i) => {
        const on = [sel('data-node', e.source), sel('data-node', e.target), sel('data-edge', e.id), sel('data-edge-label', e.id)].join(',');
        const css = `[data-node],[data-edge],[data-edge-label],[data-region]{opacity:.16}${on}{opacity:1}${sel('data-edge', e.id)}{stroke-width:5;stroke-opacity:1}`;
        const target = a.nodes.find(n => n.id === e.target), heading = wrap(`${label(e.source)} → ${label(e.target)}`, 32, 2), sub = e.label.trim() && !heading.join(' ').replace(/\s+/g, ' ').includes(e.label.trim()) ? wrap(e.label, 50, 2) : [];
        const story = wrap(target?.description || '', 60, 3), top = 190 + heading.length * 68 + sub.length * 39 + 10, bottom = 1200 - story.length * 36 - 30;
        pages.push(frame(kicker(`STEP ${i + 1} OF ${steps.length}`) + textBlock(64, 190, heading, 52, c.ink, 700) + textBlock(64, 190 + heading.length * 68 + 6, sub, 30, c.accent, 600)
            + `<rect x="40" y="${top}" width="${W - 80}" height="${bottom - top}" rx="22" fill="${c.surface}" fill-opacity=".72" stroke="${c.accent}" stroke-opacity=".22"/>`
            + diagramInto(p, { x: 56, y: top + 14, width: W - 112, height: bottom - top - 28 }, css, [e.source, e.target])
            + textBlock(64, bottom + 56, story, 28, c.ink), i + 2));
    });
    const invite = wrap(`Play the animated version of ${a.title}`, 30, 4);
    pages.push(frame(kicker('SEE IT MOVE') + textBlock(64, 220, invite, 60, c.ink, 700) + textBlock(64, 220 + invite.length * 78 + 30, [host], 34, c.accent, 600)
        + (brand ? brandMark(W / 2 - 140, 720, 280, p.dark)
        + `<text x="${W / 2}" y="1110" text-anchor="middle" font-family="${SERIF}" font-size="56" fill="${c.ink}">Archie <tspan font-style="italic">&amp;</tspan> Anie</text>`
        + `<text x="${W / 2}" y="1156" text-anchor="middle" font-family="${FONT}" font-size="24" fill="${c.muted}">${copy.cardFooter}</text>` : (a.nodes.length ? diagramInto(p, { x: 48, y: 640, width: W - 96, height: 560 }) : '')), steps.length + 2));
    return pages;
}
