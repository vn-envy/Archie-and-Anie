import { renderSvg } from '../architecture/render';
import { diagramPalette } from '../architecture/palette';
import type { Project } from './project';
/** The animated diagram as a standalone image for READMEs. GitHub shows it through its camo
 *  image proxy as an <img>: SMIL and CSS animation run there, scripts and external fetches never
 *  do. The renderer already animates with SMIL alone; this adds a credit line and refuses to
 *  return anything that would be stripped or blocked on the way. */
export function readmeSvg(p: Project, o: { badge?: boolean; routes?: Record<string, string>; svg?: string } = {}) {
    const svg = o.svg ?? renderSvg(p.architecture, { dark: p.dark, componentPalette: p.componentPalette, nodePalettes: p.nodePalettes, positions: p.positions, routes: o.routes, flowId: p.flowId, speed: p.speed || 1, animated: true });
    const box = svg.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/)!.slice(1).map(Number), c = diagramPalette(p.dark, p.componentPalette);
    // Latte and Affogato images leave without the credit line, like every other export.
    const credit = o.badge === false ? '' : `<text x="${box[0] + box[2] - 24}" y="${box[1] + box[3] - 14}" text-anchor="end" font-size="11" fill="${c.muted}">Made with Archie &amp; Anie</text>`;
    // An <img> ignores max-width:100% set on itself, and a README column is narrow: drop it so
    // the width/height attributes size the image and GitHub scales it down.
    const out = svg.replace(/style="max-width:100%;height:auto;/, 'style="').replace(/<\/svg>$/, `${credit}</svg>`);
    const problem = readmeSvgProblem(out);
    if (problem) throw Error(`Animated SVG is not image-safe: ${problem}.`);
    return out;
}
/** What would stop an SVG rendering as an animated <img>, or '' when it is safe. */
export function readmeSvgProblem(svg: string) {
    if (/<script\b/i.test(svg)) return 'script element';
    if (/<foreignObject\b/i.test(svg)) return 'foreignObject';
    // Attribute names only: escaped author text such as "onerror=" inside a label or value is harmless.
    if (/<[^>]*\son[a-z]+\s*=/i.test(svg.replace(/"[^"]*"/g, "\"\""))) return 'event handler attribute';
    // References may only point inside the document (#id) or at inline data.
    for (const m of svg.matchAll(/\s(?:xlink:)?href\s*=\s*"([^"]*)"/gi)) if (!/^(#|data:)/.test(m[1])) return `external reference ${m[1].slice(0, 40)}`;
    // url() only fetches from paint/reference attributes and stylesheets; the same words in a
    // label's text or aria-label are just text.
    const styled = [...svg.matchAll(/\s(?:fill|stroke|filter|clip-path|mask|marker-start|marker-mid|marker-end|cursor|style)\s*=\s*"([^"]*)"/gi), ...svg.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
    for (const m of styled.matchAll(/url\(\s*['"]?([^'")]*)/gi)) if (!/^(#|data:)/.test(m[1])) return `external url() ${m[1].slice(0, 40)}`;
    if (/@import/i.test(svg)) return 'CSS @import';
    if (!/<animate(Motion|Transform)?\b/.test(svg)) return 'no animation';
    return '';
}
export const readmeMarkdown = (title: string, imageUrl: string, pageUrl: string) => `[![${title.replace(/[[\]\\]/g, '\\$&').replace(/\s+/g, ' ')}](${imageUrl})](${pageUrl})`;
