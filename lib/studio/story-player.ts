import type { Project } from './project';
import { layout } from '../architecture/render';
import { packetShape } from '../architecture/shapes';
import {diagramPalette,componentColorsOf} from '../architecture/palette';
import {nodeArt} from '../architecture/node-art';
import {stepPlan,type StepPlan} from './story-schedule';
export type PlayerConfig = {
    nodes: {
        id: string;
        label: string;
        description: string;
        x: number;
        y: number;
        dwell: number;
        accent?: string;
    }[];
    edges: {
        id: string;
        source: string;
        target: string;
        label: string;
        packet: string;
    }[];
    edgeIds: string[];
    mode: 'compose' | 'story' | 'flow';
    afterStory: boolean;
    focus: boolean;
    /** Story camera. shallow: the whole diagram stays framed and focus is pulled along the journey;
     *  deep: framed and everything sharp; follow: the camera moves in on each step. */
    lens: 'shallow' | 'deep' | 'follow';
    /** Focus strength for the shallow lens: .5 subtle, 1 standard, 2 dramatic. */
    aperture: number;
    /** A slow, eased push toward each step while the frame otherwise holds still. */
    push: boolean;
    popups: boolean;
    loop: boolean;
    speed: number;
    dark: boolean;
    colors?: ReturnType<typeof diagramPalette>;
    /** On-screen size of captions and connection names; 1 is the studio's own size (13 px body). Video raises it. */
    textScale?: number;
    /** A narrated story's per-step dwell and text (story-schedule.ts stepPlan); omitted when the project narrates nothing. */
    steps?: StepPlan[];
    /** The caption safe box, as a fraction of the visible view; only a narrated 9:16 video export sets it (D11). */
    safe?: { x0: number; y0: number; x1: number; y1: number };
};
/** The player's input. A narrated story adds `steps` (stepPlan) at the end; `stepDwell` stays out, since `steps` carries it.
 *  Without narration the config is today's, key for key. */
export function playerConfig(p: Project, mode: 'compose' | 'story' | 'flow' = p.presentation.mode): PlayerConfig {
 const positions=layout(p.architecture,p.positions).points,{stepDwell:_,...presentation}=p.presentation,steps=stepPlan(p);void _;
 const colors=diagramPalette(p.dark,p.componentPalette);
 // A node's accent follows what it is drawn with (node-art.ts), so a kit shape's packets and captions match it.
 const nodeColors=(id:string)=>componentColorsOf(nodeArt(p.architecture.nodes.find(n=>n.id===id)!,p.architecture).family,p.nodePalettes[id]||p.componentPalette);
 return {nodes:p.architecture.nodes.map(n=>({id:n.id,label:n.label,description:n.description,...positions.get(n.id)!,dwell:p.presentation.dwell[n.id]||3.5,accent:nodeColors(n.id).primary})),edges:p.architecture.edges.map(e=>({id:e.id,source:e.source,target:e.target,label:e.label,packet:packetShape(e.kind,{fill:nodeColors(e.target).primary,stroke:nodeColors(e.target).rim},e.carries)})),edgeIds:p.architecture.flows.find(f=>f.id===p.flowId)?.edgeIds||[],...presentation,lens:p.presentation.lens??(p.presentation.focus?'shallow':'deep'),aperture:p.presentation.aperture??1,push:p.presentation.push??true,mode,speed:p.speed,dark:p.dark,colors,...(steps?{steps}:{})};
}
/** Self-contained: the same player runs in the editor, downloadable HTML and public presentation. */
export function mountStory(host: HTMLElement, config: PlayerConfig, onUpdate: ((s: {
    time: number;
    duration: number;
    mode: string;
    playing: boolean;
    step: number;
}) => void) | undefined, onCue?: (cue: 'arrive' | 'tick' | 'depart' | 'land' | 'complete', at: number, n: number) => void) {
    const svg = host.querySelector('svg') as SVGSVGElement;
    if (!svg)
        return null;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)'), ns = 'http://www.w3.org/2000/svg';
    let mode = config.mode, playing = mode !== 'compose' && !reduce.matches, time = 0, frame = 0, last = 0, hidden = false, step = -1, disposed = false, lastNotify = 0;
    const base = svg.getAttribute('viewBox')!.split(/\s+/).map(Number), view = [...base], nodes = new Map(config.nodes.map(n => [n.id, n])), edges = new Map(config.edges.map(e => [e.id, e])), tour = config.edgeIds.map(id => edges.get(id)).filter(Boolean) as PlayerConfig['edges'];
    const sequence = tour.length ? [tour[0].source, ...tour.map(e => e.target)] : config.nodes.length === 1 ? [config.nodes[0].id] : [];
    let total = 0;
    const timings = sequence.map((id, i) => { const dwell = config.steps?.[i]?.dwell ?? (nodes.get(id)?.dwell || 3.5), t = { start: total, reveal: total + .55, read: total + .55 + dwell, end: total + .55 + dwell + (i < sequence.length - 1 ? 1.3 : 0) }; total = t.end; return t; });
    total = Math.round(total * 1000) / 1000;
    if (!total)
        playing = false;
    const nodeEls = new Map([...svg.querySelectorAll<SVGGElement>('[data-node]')].map(el => [el.dataset.node!, el])), edgeEls = [...svg.querySelectorAll<SVGElement>('[data-edge],[data-edge-label]')], regions = [...svg.querySelectorAll<SVGElement>('[data-region]')], legend = svg.querySelector<SVGGElement>('[aria-label="Component and flow legend"]');
    svg.pauseAnimations();
    svg.setAttribute('data-story-managed', '');
    const packet = document.createElementNS(ns, 'g');
    packet.classList.add('journey-packet');
    packet.setAttribute('pointer-events', 'none');
    svg.appendChild(packet);
    // The lens: one Gaussian blur per component and per connection, pulled toward the subject each
    // frame, plus a vignette. Filters live inside the SVG so video snapshots carry the same focus.
    const uid = 'dof' + Math.random().toString(36).slice(2, 8), lensDefs = document.createElementNS(ns, 'defs'), blurs = new Map<string, { blur: SVGFEGaussianBlurElement; value: number; els: SVGElement[]; x: number; y: number; }>();
    const unit = Math.max(base[2], base[3]) / 1100, pad = Math.max(base[2], base[3]) * .1;
    function clampAperture(v: number) { return Number.isFinite(v) ? Math.max(.5, Math.min(2, v)) : 1; }
    const lensFilter = (key: string, els: SVGElement[], x: number, y: number) => { const f = document.createElementNS(ns, 'filter'), blur = document.createElementNS(ns, 'feGaussianBlur'); f.id = `${uid}-${blurs.size}`; f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('color-interpolation-filters', 'sRGB'); [['x', base[0] - pad], ['y', base[1] - pad], ['width', base[2] + pad * 2], ['height', base[3] + pad * 2]].forEach(([k, v]) => f.setAttribute(String(k), String(v))); blur.setAttribute('stdDeviation', '0'); f.appendChild(blur); lensDefs.appendChild(f); blurs.set(key, { blur, value: 0, els, x, y }); };
    const vignette = document.createElementNS(ns, 'rect'), bokeh = document.createElementNS(ns, 'g');
    const aperture = clampAperture(config.aperture);
    if (config.lens === 'shallow') {
        const ink = config.colors?.background || (config.dark ? '#171923' : '#f8f9fc');
        lensDefs.innerHTML = `<radialGradient id="${uid}-v" cx="50%" cy="50%" r="80%"><stop offset=".6" stop-color="${ink}" stop-opacity="0"/><stop offset="1" stop-color="${ink}" stop-opacity=".78"/></radialGradient>`;
        svg.querySelectorAll<SVGGElement>('[data-node]').forEach(el => { const n = nodes.get(el.dataset.node!); if (n) lensFilter('n:' + n.id, [el], n.x, n.y); });
        edges.forEach(e => { const a = nodes.get(e.source), b = nodes.get(e.target), els = [...svg.querySelectorAll<SVGElement>(`[data-edge="${CSS.escape(e.id)}"]:not([role=button]),[data-edge-label="${CSS.escape(e.id)}"]`)]; if (a && b && els.length) lensFilter('e:' + e.id, els, (a.x + b.x) / 2, (a.y + b.y) / 2); });
        svg.querySelectorAll<SVGElement>('[data-region]').forEach((el, i) => { let r: DOMRect | undefined; try { r = (el as SVGGraphicsElement).getBBox(); } catch { r = undefined; } lensFilter('r:' + i, [el], r ? r.x + r.width / 2 : base[0] + base[2] / 2, r ? r.y + r.height / 2 : base[1] + base[3] / 2); });
        [['x', base[0] - pad], ['y', base[1] - pad], ['width', base[2] + pad * 2], ['height', base[3] + pad * 2]].forEach(([k, v]) => vignette.setAttribute(String(k), String(v)));
        vignette.setAttribute('fill', `url(#${uid}-v)`); vignette.setAttribute('pointer-events', 'none'); vignette.setAttribute('opacity', '0');
        lensDefs.insertAdjacentHTML('beforeend', `<filter id="${uid}-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="${(7 * unit).toFixed(2)}"/></filter><filter id="${uid}-disc" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="${(1.1 * unit).toFixed(2)}"/></filter>`);
        // Bokeh: a soft halo on the packet and out-of-focus discs trailing it, like highlights on a film lens.
        bokeh.setAttribute('pointer-events', 'none'); bokeh.style.opacity = '0';
        bokeh.innerHTML = `<circle r="${(20 * unit).toFixed(1)}" filter="url(#${uid}-glow)"/>` + [0, 1, 2, 3].map(j => `<circle r="${((5 + j * 2.4) * unit).toFixed(1)}" stroke-width="${(1.1 * unit).toFixed(2)}" filter="url(#${uid}-disc)"/>`).join('');
        svg.insertBefore(lensDefs, svg.firstChild); svg.insertBefore(vignette, packet); svg.insertBefore(bokeh, packet);
    }
    const camVelocity = [0, 0, 0, 0];
    const focal = { x: base[0] + base[2] / 2, y: base[1] + base[3] / 2, depth: 0 };
    // Live text: the story's words are drawn inside the diagram, beside the component they describe, at a
    // steady on-screen size. Machine text (step counters, connection names) is monospace; names and prose are
    // Plex Sans. Everything below is a pure function of story time, so a video frame types exactly as live.
    const mono = "'IBM Plex Mono','SF Mono',Menlo,Consolas,monospace", sans = "'IBM Plex Sans',Inter,Arial,sans-serif";
    const ink = config.colors?.ink || (config.dark ? '#eeeaf8' : '#252838'), muted = config.colors?.muted || (config.dark ? '#b0acc0' : '#686778'), surface = config.colors?.surface || (config.dark ? '#242536' : '#ffffff'), brand = config.colors?.accent || '#8060c9';
    const textScale = Number.isFinite(config.textScale) ? Math.max(.5, Math.min(4, config.textScale!)) : 1;
    const make = (tag: string, attrs: Record<string, string | number> = {}, parent?: Element) => { const e = document.createElementNS(ns, tag) as SVGElement; for (const k in attrs) e.setAttribute(k, String(attrs[k])); if (parent) parent.appendChild(e); return e; };
    const font = (e: SVGElement, family: string, size: number, weight = 400, spacing = 0) => { e.setAttribute('font-size', String(size)); e.setAttribute('font-weight', String(weight)); if (spacing) e.setAttribute('letter-spacing', String(spacing)); e.style.fontFamily = family; };
    const layer = make('g', { class: 'journey-text', 'pointer-events': 'none', 'aria-hidden': 'true' });
    const meter = make('text', { x: -99999, y: -99999, opacity: 0 });
    const widths = new Map<string, number>();
    function measure(text: string, size: number, weight: number, family: string) {
        const key = `${size}|${weight}|${family === mono ? 'm' : 's'}|${text}`;
        let w = widths.get(key);
        if (w === undefined) {
            if (widths.size > 4000) widths.clear();
            font(meter, family, size, weight); meter.textContent = text;
            const m = meter as unknown as { getComputedTextLength?: () => number };
            w = typeof m.getComputedTextLength === 'function' ? m.getComputedTextLength() : 0;
            // Hidden or detached hosts report 0; an average advance keeps layout sane there.
            if (!w && text) w = text.length * size * (family === mono ? .6 : .54);
            widths.set(key, w);
        }
        return w;
    }
    function wrap(text: string, max: number, size: number, weight: number, family: string, limit: number) {
        const words = text.trim().split(/\s+/).filter(Boolean), out: string[] = [];
        let line = '';
        for (let j = 0; j < words.length; j++) {
            const next = line ? line + ' ' + words[j] : words[j];
            if (measure(next, size, weight, family) <= max || !line) { line = next; continue; }
            out.push(line); line = words[j];
            if (out.length === limit) { line = ''; let last = [out.pop(), ...words.slice(j)].join(' '); while (last && measure(last + '…', size, weight, family) > max) last = last.slice(0, -1); out.push(last.trimEnd() + '…'); return out; }
        }
        if (line) { let last = line; while (last.length > 1 && measure(last, size, weight, family) > max) last = last.slice(0, -1); out.push(last === line ? line : last.trimEnd() + '…'); }
        return out;
    }
    // Caption box, in on-screen pixels (the group is scaled into diagram units every frame). It is drawn the way the
    // diagram draws itself: a leader runs out of the component like an edge, then the outline traces from that port.
    const W = 272, P = 14;
    const cap = make('g', { class: 'journey-caption', opacity: 0 }, layer);
    const plate = make('rect', { rx: 2, fill: surface, 'fill-opacity': 0 }, cap);
    const edges2 = [0, 1].map(() => make('path', { fill: 'none', 'stroke-width': 1.2, 'stroke-linejoin': 'miter', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, cap));
    const eyebrow = make('text', { x: P, y: P + 9 }, cap);
    font(eyebrow, mono, 10, 500, 1);
    const status = make('g', {}, cap);
    const spinner = make('path', { d: 'M0 -4.5A4.5 4.5 0 1 1 -4.5 0', fill: 'none', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, status);
    const check = make('path', { d: 'M-4 .2 -1.3 2.9 4 -2.7', fill: 'none', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, status);
    const body = make('text', { fill: ink }, cap), caret = make('rect', { width: 1.6, height: 14, rx: .8, opacity: 0 }, cap);
    font(body, sans, 13, 400);
    // The leader lives in diagram units, like the edges it echoes, with a port dot at each end.
    const leader = make('path', { fill: 'none', 'stroke-width': 1.6, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, opacity: 0 }, layer);
    const portA = make('circle', { r: 3, opacity: 0 }, layer), portB = make('circle', { r: 3, opacity: 0 }, layer);
    // The connection's name rides with the packet: it decodes as it leaves and turns into a check on arrival.
    const payload = make('g', { class: 'journey-payload', opacity: 0 }, layer);
    const payPlate = make('rect', { height: 22, rx: 2, fill: surface, 'fill-opacity': .95, 'stroke-width': 1 }, payload);
    const payText = make('text', { x: 9, y: 15 }, payload), payStatus = make('g', {}, payload);
    font(payText, mono, 11, 500);
    const paySpin = make('path', { d: 'M0 -4A4 4 0 1 1 -4 0', fill: 'none', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, payStatus);
    const payCheck = make('path', { d: 'M-3.6 .2 -1.1 2.6 3.6 -2.4', fill: 'none', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, payStatus);
    svg.appendChild(meter); svg.appendChild(layer);
    // The transcript: each component the story has passed keeps its step number, dimmed, with a check.
    const order = new Map<string, number>();
    sequence.forEach((id, j) => { if (!order.has(id)) order.set(id, j); });
    const tags = new Map<string, SVGElement>();
    order.forEach((j, id) => {
        const host = nodeEls.get(id); if (!host) return;
        const label = String(j + 1).padStart(2, '0'), w = 40;
        const tag = make('g', { class: 'journey-step-tag', transform: 'translate(0 -94)', opacity: 0, 'pointer-events': 'none', 'aria-hidden': 'true' }, host);
        make('rect', { x: -w / 2, y: -9, width: w, height: 18, rx: 2, fill: surface, 'fill-opacity': .9, stroke: nodes.get(id)?.accent || brand, 'stroke-opacity': .35 }, tag);
        const t = make('text', { x: -w / 2 + 8, y: 3.6, fill: muted }, tag); font(t, mono, 10, 500, .5); t.textContent = label;
        make('path', { d: `M${w / 2 - 15} .3l2.4 2.5 4.6 -5`, fill: 'none', stroke: nodes.get(id)?.accent || brand, 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, tag);
        tags.set(id, tag);
    });
    // Screen readers hear each step once, when it arrives, never letter by letter.
    const live = document.createElement('div');
    live.className = 'journey-live'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
    live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
    host.appendChild(live);
    let inspected = '', focused = '', clearHover = 0;
    // A narrated video's caption safe box (config.safe, fractions of the visible view), in diagram units, each paint.
    let zone: number[] | null = null;
    const narrated = !!(config.steps || config.safe);
    // Caption state for the component on show.
    let capWords: number[] = [], capKey = '', capLines: SVGElement[] = [], capText: string[] = [], capTotal = 0, capWidth = W, capHeight = 0, capSide = 0, capFull = false, capAccent = brand, capRate = 60, payFor = '', payLabel = '', payWidth = 0;
    function clear(e: Element) { while (e.firstChild) (e.firstChild as Element).remove(); }
    /** Only what the step does: the step number, then the description. The component names itself on the canvas. */
    function compose(detail: PlayerConfig['nodes'][number], i: number, inspect: boolean) {
        const max = W - P * 2;
        capAccent = detail.accent || brand;
        eyebrow.textContent = inspect ? '' : `${String(i + 1).padStart(2, '0')} / ${String(sequence.length).padStart(2, '0')}`;
        eyebrow.setAttribute('fill', capAccent);
        clear(body);
        const own = inspect ? undefined : config.steps?.[i], prose = wrap(own?.text ?? (detail.description || detail.label), max, 13, 400, sans, 7), top = inspect ? P + 13 : P + 9 + 22;
        capLines = prose.map((_, j) => make('tspan', { x: P, y: top + j * 19 }, body));
        capText = prose; capTotal = prose.reduce((n, l) => n + l.length, 0);
        // Where each word starts in the typed text (lines lose the space they broke on): one key sound per word.
        capWords = []; let at = 0; prose.forEach(line => { [...line].forEach((c, k) => { if (c !== ' ' && (k === 0 || line[k - 1] === ' ')) capWords.push(at + k); }); at += line.length; });
        // The box hugs its text, so short steps get short boxes.
        capWidth = Math.max(inspect ? 120 : 150, Math.min(W, Math.ceil(Math.max(0, ...prose.map(l => measure(l, 13, 400, sans)))) + P * 2 + 4));
        capHeight = top + (prose.length - 1) * 19 + P - 1;
        plate.setAttribute('width', String(capWidth)); plate.setAttribute('height', String(capHeight));
        status.setAttribute('transform', `translate(${capWidth - P - 4} ${P + 5.5})`);
        edges2.forEach(e => e.setAttribute('stroke', capAccent));
        [leader, portA, portB].forEach(e => { e.setAttribute(e === leader ? 'stroke' : 'fill', capAccent); });
        caret.setAttribute('fill', capAccent); spinner.setAttribute('stroke', capAccent); check.setAttribute('stroke', capAccent);
        // Typing finishes within about half the dwell, however long the description is.
        capRate = Math.max(55, capTotal / Math.max(.8, (own ? own.dwell : detail.dwell) * .5));
        capFull = false;
    }
    /** Straight out from the component: level with it to the right or left, or centred above or below, so the leader
     *  is one clean line. Returns the box, the leader's two ends (units) and the port on the box (box pixels). */
    function place(detail: PlayerConfig['nodes'][number], j: number, s: number) {
        const w = capWidth * s, h = capHeight * s, gap = 30 * s, m = 10 * s, z = zone, vx = (z ? z[0] : view[0]) + m, vy = (z ? z[1] : view[1]) + m, vw = (z ? z[2] : view[0] + view[2]) - m, vh = (z ? z[3] : view[1] + view[3]) - m;
        if (j < 2) {
            const free = j === 0 ? detail.x + 104 + gap : detail.x - 104 - gap - w, x = z ? clamp(free, vx, Math.max(vx, vw - w)) : free;
            const y = clamp(detail.y - 4 - h / 2, vy, Math.max(vy, vh - h));
            const ly = clamp(detail.y - 4, y + 12 * s, y + h - 12 * s), from = detail.x + (j === 0 ? 104 : -104), to = j === 0 ? x : x + w;
            // A box the safe area pulled in toward its own component gets no leader: shorter than the gap, it would crowd
            // or cross the words. `moved` is how far the safe area moved the box (0 when it fits where it was placed).
            return { x, y, w, h, a: [(j === 0 ? x < free : x > free) ? to : from, ly], b: [to, ly], port: [j === 0 ? 0 : capWidth, (ly - y) / s], side: j, moved: Math.abs(x - free) };
        }
        const x = clamp(detail.x - w / 2, vx, Math.max(vx, vw - w)), free = j === 2 ? detail.y - 84 - gap - h : detail.y + 160 + gap, y = z ? clamp(free, vy, Math.max(vy, vh - h)) : free;
        const lx = clamp(detail.x, x + 12 * s, x + w - 12 * s), ay = j === 2 ? detail.y - 84 : detail.y + 160, by = j === 2 ? y + h : y;
        return { x, y, w, h, a: [lx, (j === 2 ? y > free : y < free) ? by : ay], b: [lx, by], port: [(lx - x) / s, j === 2 ? capHeight : 0], side: j, moved: Math.abs(y - free) };
    }
    /** The clearest side: inside the frame, off the component itself and away from the story's next stop. */
    function side(detail: PlayerConfig['nodes'][number], s: number, next?: string) {
        let best = 0, low = Infinity;
        for (let j = 0; j < 4; j++) {
            const r = place(detail, j, s);
            const outside = Math.max(0, view[0] - r.x) + Math.max(0, r.x + r.w - view[0] - view[2]) + Math.max(0, view[1] - r.y) + Math.max(0, r.y + r.h - view[1] - view[3]);
            let score = j * 30 * s * s + outside * (r.w + r.h) * 4;
            // Inside a safe area the clamp is the last resort. A box it had to move loses to every box that fits where it was
            // placed, so the choice is the unclamped one whenever that fits; then the least moved wins, and a box pulled in
            // over its own leader comes last.
            if (zone && r.moved) score += 1e12 + r.moved * (r.w + r.h) * 4 + (r.a[0] === r.b[0] && r.a[1] === r.b[1] ? 1e12 : 0);
            nodes.forEach(n => { if (nodeEls.get(n.id)?.style.opacity === '0') return; const c = Math.max(0, Math.min(r.x + r.w, n.x + 108) - Math.max(r.x, n.x - 108)) * Math.max(0, Math.min(r.y + r.h, n.y + 156) - Math.max(r.y, n.y - 78)); score += c * (n.id === detail.id ? 6 : n.id === next ? 2 : 1); });
            if (score < low) { low = score; best = j; }
        }
        return best;
    }
    /** Two halves of the outline, from the leader's port round to the opposite side, so the box traces itself. */
    function outline(r: ReturnType<typeof place>) {
        const w = capWidth, h = capHeight, [px, py] = r.port;
        const halves = r.side === 0 ? [`M0 ${py}V0H${w}V${py}`, `M0 ${py}V${h}H${w}V${py}`] : r.side === 1 ? [`M${w} ${py}V0H0V${py}`, `M${w} ${py}V${h}H0V${py}`]
            : r.side === 2 ? [`M${px} ${h}H0V0H${px}`, `M${px} ${h}H${w}V0H${px}`] : [`M${px} 0H0V${h}H${px}`, `M${px} 0H${w}V${h}H${px}`];
        edges2.forEach((e, k) => { if (e.getAttribute('d') !== halves[k]) e.setAttribute('d', halves[k]); });
    }
    const units = () => { const r = svg.getBoundingClientRect(), k = Math.min(r.width / view[2], r.height / view[3]); return k > 0 && Number.isFinite(k) ? 1 / k : view[2] / 1000; };
    const scramble = '#*+=/\\<>%&$@';
    const nativeTitles: {el: SVGGElement; title: SVGTitleElement; description: string | null; label: string | null}[] = [];
    // Captions replace browser-native hover balloons; keep the description available to assistive technology.
    nodeEls.forEach((el, id) => {
        const native = el.querySelector<SVGTitleElement>('title');
        if (native) {
            nativeTitles.push({el, title: native, description: el.getAttribute('aria-description'), label: el.getAttribute('aria-label')});
            el.setAttribute('aria-description', native.textContent || nodes.get(id)?.description || '');
            if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', nodes.get(id)?.label || id);
            native.remove();
        }
    });
    function cancelHover() { clearTimeout(clearHover); }
    function clearInspection() { inspected = ''; paint(); }
    function leaveNode() { cancelHover(); clearHover = window.setTimeout(clearInspection, 160); }
    const listeners: (() => void)[] = [];
    nodeEls.forEach((el, id) => {
        const enter = (e: PointerEvent) => { if (e.pointerType === 'touch') return; cancelHover(); inspected = id; paint(); };
        const focus = () => { cancelHover(); focused = id; paint(); };
        const blur = () => { focused = ''; paint(); };
        el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leaveNode);
        el.addEventListener('focus', focus); el.addEventListener('blur', blur);
        listeners.push(() => { el.removeEventListener('pointerenter', enter); el.removeEventListener('pointerleave', leaveNode); el.removeEventListener('focus', focus); el.removeEventListener('blur', blur); });
    });
    function resetDetails() { inspected = ''; focused = ''; }
    // Scripted: the video exporter owns the clock, so rAF never advances or repaints and reduced motion is not applied to the file.
    let packetFor = '', cameraMoving = true, paintTime = -1, scripted = false, cueTime = 0;
    const still = () => reduce.matches && !scripted;
    const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
    const signal = () => onUpdate?.({ time, duration: total, mode, playing, step });
    function paint(dt = 0) {
        if (disposed)
            return;
        const complete = time >= total;
        let i = timings.findIndex(t => time < t.end);
        if (i < 0)
            i = sequence.length - 1;
        const t = timings[i], id = sequence[i], node = nodes.get(id), connect = !!t && time >= t.read && !complete && i < sequence.length - 1, isStory = mode === 'story', past = new Set(sequence.slice(0, i));
        step = i;
        const shallow = isStory && config.lens === 'shallow', framed = isStory && config.lens !== 'follow';
        nodeEls.forEach((el, nid) => { const visible = !isStory || framed || complete || past.has(nid) || nid === id, now = nid === id; el.classList.toggle('journey-current', mode !== 'compose' && now && !connect && !complete); el.style.opacity = visible ? (isStory && !complete && !now ? (shallow ? (past.has(nid) ? '.94' : '.78') : framed ? (past.has(nid) ? '1' : '.42') : '.32') : '1') : '0'; el.style.pointerEvents = visible ? '' : 'none'; el.setAttribute('aria-hidden', String(!visible)); el.tabIndex = visible ? 0 : -1; if (isStory && now && !complete && !still() && !framed) {
            const k = clamp((time - t.start) / .55, 0, 1);
            el.style.opacity = String(1 - (1 - k) ** 3);
        } });
        const passed = new Set(tour.slice(0, i).map(e => e.id)), current = tour[i];
        edgeEls.forEach(el => { const eid = el.getAttribute('data-edge') || el.getAttribute('data-edge-label')!, visible = !isStory || framed || complete || passed.has(eid) || (connect && current?.id === eid); el.style.opacity = visible ? (isStory && !complete ? (framed && !(connect && current?.id === eid) ? (passed.has(eid) ? '.6' : '.42') : '.6') : '1') : '0'; el.style.pointerEvents = visible ? '' : 'none'; el.setAttribute('aria-hidden', String(!visible)); if (el.getAttribute('role') === 'button')
            el.tabIndex = visible ? 0 : -1; });
        regions.forEach(el => el.style.opacity = isStory && !complete ? (framed ? '.7' : '.12') : '1');
        if (legend)
            legend.style.opacity = isStory && !complete ? '0' : '1';
        const path = current ? svg.querySelector<SVGPathElement>(`#edge-${CSS.escape(current.id)}`) : null;
        let point: {
            x: number;
            y: number;
        } | undefined;
        if (connect && path) {
            point = path.getPointAtLength(path.getTotalLength() * clamp((time - t.read) / 1.3, 0, 1));
            if (packetFor !== current.id) {
                packet.innerHTML = current.packet;
                packetFor = current.id;
            }
            packet.setAttribute('transform', `translate(${point.x} ${point.y})`);
        }
        packet.style.opacity = connect && mode !== 'compose' && !still() ? '1' : '0';
        if (bokeh.parentNode) {
            const lit = connect && isStory && point && path && !still(), accent = (current && nodes.get(current.target)?.accent) || config.colors?.accent || '#9278dc';
            bokeh.style.opacity = lit ? String(Math.min(1, .55 + aperture * .25)) : '0';
            if (lit) {
                // Light on a light canvas reads as a smudge, so bokeh is quieter there.
                const glow = config.dark ? '.38' : '.12', soft = config.dark ? 1 : .5, length = path!.getTotalLength(), k = clamp((time - t.read) / 1.3, 0, 1), rings = bokeh.children;
                rings[0].setAttribute('fill', accent); rings[0].setAttribute('opacity', glow); rings[0].setAttribute('cx', String(point!.x)); rings[0].setAttribute('cy', String(point!.y));
                for (let j = 1; j < rings.length; j++) {
                    // Each disc lags further behind, grows and fades: nearer the camera's focus, smaller and brighter.
                    const at = path!.getPointAtLength(length * clamp(k - j * .065, 0, 1)), fade = clamp(k * 6 - j * .4, 0, 1) * (1 - j * .2) * soft;
                    rings[j].setAttribute('cx', String(at.x)); rings[j].setAttribute('cy', String(at.y)); rings[j].setAttribute('fill', accent); rings[j].setAttribute('stroke', accent);
                    rings[j].setAttribute('fill-opacity', (.16 * fade).toFixed(3)); rings[j].setAttribute('stroke-opacity', (.5 * fade).toFixed(3));
                    rings[j].setAttribute('transform', `translate(${at.x} ${at.y}) scale(${(.8 + aperture * .2).toFixed(3)}) translate(${-at.x} ${-at.y})`);
                }
            }
        }
        const box = host.getBoundingClientRect(), target = [...base];
        // Focus pull: the focal point rides the packet between steps, so the next component sharpens as it arrives.
        let lensMoving = false;
        if (blurs.size) {
            const on = shallow && !complete && !!node, subject = point || node, k = still() || !dt ? 1 : 1 - Math.exp(-dt * 7), span = Math.max(base[2], base[3]) * .55;
            if (subject) { focal.x += (subject.x - focal.x) * k; focal.y += (subject.y - focal.y) * k; }
            focal.depth += ((on ? 1 : 0) - focal.depth) * (still() || !dt ? 1 : 1 - Math.exp(-dt * 3.2));
            const onPath = new Set(sequence);
            blurs.forEach((b, key) => {
                const [kind, ref] = [key.slice(0, 1), key.slice(2)];
                // The subject is always sharp; the rest softens with distance from it, more for what the story has not reached.
                const sharp = (kind === 'n' && ref === id && !connect) || (kind === 'e' && connect && current?.id === ref);
                const floor = kind === 'n' ? (past.has(ref) ? .45 : onPath.has(ref) ? .9 : 1.3) : kind === 'e' ? (passed.has(ref) ? .6 : 1.1) : 1.1;
                const optical = Math.min(1, Math.hypot((b.x - focal.x) * .55, b.y - focal.y) / span);
                const target = on && !sharp ? aperture * (floor + optical * 2.3) * (kind === 'n' && connect && current?.target === ref ? optical : 1) : 0;
                b.value += (target - b.value) * k; if (Math.abs(target - b.value) > .02) lensMoving = true;
                const v = b.value * focal.depth * unit, filter = v > .04 ? `url(#${b.blur.parentElement!.id})` : '';
                const sd = v.toFixed(2); if (b.blur.getAttribute('stdDeviation') !== sd) b.blur.setAttribute('stdDeviation', sd);
                b.els.forEach(el => { if (el.style.filter !== filter) el.style.filter = filter; });
            });
            vignette.setAttribute('opacity', (focal.depth * Math.min(1, .55 + aperture * .35)).toFixed(3));
            if (Math.abs((on ? 1 : 0) - focal.depth) > .01 || (subject && Math.hypot(subject.x - focal.x, subject.y - focal.y) > .5)) lensMoving = true;
        }
        if (isStory && config.lens === 'follow' && !complete && node) {
            const subject = point || node;
            const ratio = Math.max(.5, box.width / Math.max(1, box.height)), h = 430, w = Math.max(360, h * ratio);
            target.splice(0, 4, subject.x - w / 2, subject.y - h * (point ? .5 : .43), w, h);
        }
        // Push-in: a slow, eased move toward the subject across its dwell. Between steps the camera only
        // partly releases while it glides toward the next subject, so the move never stops or jumps;
        // every phase starts and ends at rest (ease in-out). Driven by story time, not frame time, so
        // it is identical live and in a video export.
        let pushing = false;
        if (framed && config.push && !complete && node && t && !still()) {
            const inOut = (x: number) => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, next = nodes.get(sequence[i + 1]);
            let ax = node.x, ay = node.y, level: number;
            if (connect && next) { const v = inOut(clamp((time - t.read) / Math.max(.1, t.end - t.read), 0, 1)); ax += (next.x - node.x) * v; ay += (next.y - node.y) * v; level = 1 - .6 * v; }
            else { const from = i ? .4 : 0; level = from + (1 - from) * inOut(clamp((time - t.start) / Math.max(.1, t.read - t.start), 0, 1)); }
            // The anchor holds its place on screen while the frame closes in around it.
            const zoom = 1 - .045 * level, cx = ax + (base[0] + base[2] / 2 - ax) * zoom, cy = ay + (base[1] + base[3] / 2 - ay) * zoom;
            target.splice(0, 4, cx - base[2] * zoom / 2, cy - base[3] * zoom / 2, base[2] * zoom, base[3] * zoom);
            pushing = true;
        }
        if (framed) {
            // Settling back (story end, pause on a step) uses a critically damped spring: it leaves from rest.
            const w = 3.2;
            for (let j = 0; j < 4; j++) {
                if (pushing || still() || !dt) { view[j] = target[j]; camVelocity[j] = 0; continue; }
                camVelocity[j] += (w * w * (target[j] - view[j]) - 2 * w * camVelocity[j]) * dt; view[j] += camVelocity[j] * dt;
            }
        }
        else {
            const ease = still() || !dt ? 1 : 1 - Math.exp(-dt * 9);
            for (let j = 0; j < 4; j++)
                view[j] += (target[j] - view[j]) * ease;
        }
        svg.setAttribute('viewBox', view.join(' '));
        cameraMoving = lensMoving || pushing || view.some((v, j) => Math.abs(v - target[j]) > .1);
        paintTime = time;
        const previewId = focused || inspected, detail = nodes.get(previewId) || node, u = units(), s = u * textScale, safe = config.safe;
        if (safe) { const r = svg.getBoundingClientRect(), w = r.width * u, h = r.height * u, x = view[0] + view[2] / 2 - w / 2, y = view[1] + view[3] / 2 - h / 2; zone = [x + safe.x0 * w, y + safe.y0 * h, x + safe.x1 * w, y + safe.y1 * h]; }
        const fit = (x: number, y: number, w: number, h: number) => [clamp(x, view[0] + 10 * u, view[0] + view[2] - 10 * u - w), clamp(y, view[1] + 10 * u, view[1] + view[3] - 10 * u - h)];
        // Caption: a leader runs out of the component, the box outline traces from its port, then the step types in.
        // Leaving, it un-draws in reverse as the packet sets off. Hover, pause and reduced motion draw it whole.
        const leaving = connect ? clamp((time - t.read) / .5, 0, 1) : 0;
        const show = config.popups && !!detail && (!!previewId || (mode !== 'compose' && !complete && !!t && time - t.start > .08 && leaving < 1));
        nodeEls.forEach((el, nid) => el.classList.toggle('journey-detail-target', show && !!previewId && nid === detail?.id));
        if (show && detail) {
            const key = `${previewId ? 'inspect' : i}:${detail.id}`;
            if (key !== capKey) {
                capKey = key; compose(detail, i, !!previewId); capSide = side(detail, s, previewId ? undefined : sequence[i + 1]);
                if (!previewId && (playing || scripted)) live.textContent = `Step ${i + 1} of ${sequence.length}. ${detail.label}. ${detail.description}`;
            }
            if (previewId || still() || (!playing && !scripted)) capFull = true;
            const inOut = (x: number) => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, seg = (v: number, a: number, b: number) => clamp((v - a) / (b - a), 0, 1);
            const built = capFull ? 9 : time - t.start, since = built - .9;
            const lead = inOut(seg(built, .1, .4)) * (1 - inOut(seg(leaving, .55, 1))), edge = inOut(seg(built, .34, .84)) * (1 - inOut(seg(leaving, .2, .7)));
            const fill = seg(built, .5, .9) * (1 - seg(leaving, .15, .6)), words = seg(built, .7, .9) * (1 - seg(leaving, 0, .3));
            // A leader the safe area shortened (place() gives it no length) is not drawn, and nor are its ports.
            const r = place(detail, capSide, s), bare = r.a[0] === r.b[0] && r.a[1] === r.b[1];
            outline(r);
            cap.setAttribute('transform', `translate(${r.x.toFixed(2)} ${r.y.toFixed(2)}) scale(${s.toFixed(4)})`);
            cap.setAttribute('opacity', '1');
            if (narrated) { if (previewId) cap.removeAttribute('data-caption-step'); else cap.setAttribute('data-caption-step', String(i)); }
            edges2.forEach(e => e.setAttribute('stroke-dashoffset', (1 - edge).toFixed(4)));
            plate.setAttribute('fill-opacity', (.94 * fill).toFixed(3));
            leader.setAttribute('d', `M${r.a[0].toFixed(2)} ${r.a[1].toFixed(2)}L${r.b[0].toFixed(2)} ${r.b[1].toFixed(2)}`);
            leader.setAttribute('stroke-width', (1.4 * s).toFixed(3)); leader.setAttribute('stroke-dashoffset', (1 - lead).toFixed(4)); leader.setAttribute('opacity', lead > 0 && !bare ? '.75' : '0');
            portA.setAttribute('cx', r.a[0].toFixed(2)); portA.setAttribute('cy', r.a[1].toFixed(2)); portB.setAttribute('cx', r.b[0].toFixed(2)); portB.setAttribute('cy', r.b[1].toFixed(2));
            portA.setAttribute('r', (2.6 * s).toFixed(2)); portB.setAttribute('r', (2.6 * s).toFixed(2));
            portA.setAttribute('opacity', lead > 0 && !bare ? '1' : '0'); portB.setAttribute('opacity', lead >= .98 && !bare ? '1' : '0');
            const typed = capFull ? capTotal : clamp(Math.floor(since * capRate), 0, capTotal), typing = typed < capTotal, doneFor = capFull ? 9 : since - capTotal / capRate;
            let left = typed, line = -1, lineText = '';
            capLines.forEach((el, j) => { const shown = capText[j].slice(0, Math.max(0, left)); left -= capText[j].length; if (el.textContent !== shown) el.textContent = shown; if (line < 0 && shown.length < capText[j].length) { line = j; lineText = shown; } });
            if (line < 0) { line = capLines.length - 1; lineText = capText[line] || ''; }
            const lineY = capLines.length ? Number(capLines[line].getAttribute('y')) : P + 31;
            [eyebrow, body, status].forEach(e => e.setAttribute('opacity', words.toFixed(3)));
            const blink = typing || (doneFor < 1.2 && Math.floor(doneFor * 2.6) % 2 === 0);
            caret.setAttribute('opacity', capLines.length && blink && !capFull && words > .5 ? '1' : '0');
            caret.setAttribute('x', String(P + measure(lineText, 13, 400, sans) + 1.5)); caret.setAttribute('y', String(lineY - 11));
            if (previewId) status.setAttribute('opacity', '0');
            spinner.setAttribute('opacity', typing ? '1' : '0'); check.setAttribute('opacity', typing ? '0' : '1');
            spinner.setAttribute('transform', `rotate(${((time * 400) % 360).toFixed(1)})`);
        } else { cap.setAttribute('opacity', '0'); [leader, portA, portB].forEach(e => e.setAttribute('opacity', '0')); capKey = ''; if (narrated) cap.removeAttribute('data-caption-step'); }
        // Payload: the connection's name leaves with the packet, decoding as it goes, and lands with a check.
        let pay: { edge: PlayerConfig['edges'][number]; k: number; at: { x: number; y: number }; alpha: number } | null = null;
        if (mode !== 'compose' && !still() && !complete && t) {
            if (connect && current && point) { const k = clamp((time - t.read) / 1.3, 0, 1); pay = { edge: current, k, at: point, alpha: clamp(k / .08, 0, 1) }; }
            else if (i > 0 && time - t.start < .35) {
                const prev = tour[i - 1], prevPath = prev && svg.querySelector<SVGPathElement>(`#edge-${CSS.escape(prev.id)}`);
                if (prevPath) pay = { edge: prev, k: 1, at: prevPath.getPointAtLength(prevPath.getTotalLength()), alpha: 1 - clamp((time - t.start - .1) / .25, 0, 1) };
            }
        }
        if (pay && pay.edge.label && pay.alpha > 0) {
            const e = pay.edge, len = e.label.length;
            if (payFor !== e.id) {
                payFor = e.id; payLabel = e.label; payWidth = measure(e.label, 11, 500, mono) + 40;
                const accent = nodes.get(e.target)?.accent || brand;
                payPlate.setAttribute('width', String(payWidth)); payPlate.setAttribute('stroke', accent); payPlate.setAttribute('stroke-opacity', '.4');
                payText.setAttribute('fill', ink); paySpin.setAttribute('stroke', accent); payCheck.setAttribute('stroke', accent);
                payStatus.setAttribute('transform', `translate(${payWidth - 14} 11)`);
            }
            const seed = Math.floor(time * 24), shown = [...payLabel].map((c, j) => c === ' ' || pay!.k >= .06 + (j / Math.max(1, len)) * .34 ? c : scramble[(j * 7 + seed * 13 + j * seed) % scramble.length]).join('');
            if (payText.textContent !== shown) payText.textContent = shown;
            const landed = pay.k >= .92;
            paySpin.setAttribute('opacity', landed ? '0' : '1'); payCheck.setAttribute('opacity', landed ? '1' : '0');
            paySpin.setAttribute('transform', `rotate(${((time * 420) % 360).toFixed(1)})`);
            const [x, y] = fit(pay.at.x - payWidth * s / 2, pay.at.y - 36 * s, payWidth * s, 22 * s);
            payload.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(4)})`);
            payload.setAttribute('opacity', pay.alpha.toFixed(3));
            // The travelling name replaces the fixed label on that connection while it is on the move.
            edgeEls.forEach(el => { if (el.getAttribute('data-edge-label') === e.id) el.style.opacity = '0'; });
        } else payload.setAttribute('opacity', '0');
        // Sound cues: every moment crossed since the last paint, stamped with the story time it happens at, so live
        // playback and a video export hear the same thing. Seeks, loops and jumps never fire a burst of cues.
        if (onCue && mode !== 'compose' && !still() && time > cueTime && time - cueTime < .5) {
            const emit = (at: number, cue: 'arrive' | 'tick' | 'depart' | 'land' | 'complete', n: number) => { if (at > cueTime && at <= time) onCue(cue, at, n); };
            timings.forEach((tt, j) => { if (config.popups) emit(tt.start + .1, 'arrive', j); if (j < sequence.length - 1) { emit(tt.read, 'depart', j); emit(tt.read + 1.3 * .92, 'land', j); } });
            if (show && !previewId && !capFull && t) capWords.forEach((k, j) => emit(t.start + .9 + k / capRate, 'tick', i * 31 + j));
            if (mode === 'story') emit(total, 'complete', 0);
        }
        cueTime = time;
        tags.forEach((tag, id) => { const j = order.get(id)!, on = isStory && (complete || j < i); tag.setAttribute('opacity', on ? '.8' : '0'); if (on) tag.setAttribute('transform', `translate(0 ${(-84 - 10 * s).toFixed(2)}) scale(${s.toFixed(4)})`); });
        try {
            svg.setCurrentTime(still() || mode === 'compose' ? .35 : time);
        }
        catch { }
    }
    // The story's last beat, when the clock is about to wrap before a paint could see it end.
    const storyDone = () => { if (onCue && !still()) onCue('complete', total, 0); cueTime = 0; };
    function tick(now: number) { if (scripted) return; const dt = last ? Math.min((now - last) / 1000, .06) : 0; last = now; if (playing && !document.hidden && !hidden && total && mode !== 'compose') {
        time += dt * config.speed;
        if (time >= total) {
            if (mode === 'flow') {
                if (config.loop)
                    time = 0;
                else {
                    time = total;
                    playing = false;
                    signal();
                }
            }
            else if (config.afterStory) {
                storyDone();
                mode = 'flow';
                time = 0;
                signal();
            }
            else if (config.loop) {
                storyDone();
                time = 0;
            }
            else {
                time = total;
                playing = false;
                signal();
            }
        }
    } if (!hidden && !document.hidden && (playing || cameraMoving || paintTime !== time))
        paint(dt); if (now - lastNotify > 100) {
        lastNotify = now;
        signal();
    } frame = requestAnimationFrame(tick); }
    const visibility = () => last = 0, motion = () => { if (scripted) return; if (reduce.matches)
        playing = false; paint(); signal(); };
    document.addEventListener('visibilitychange', visibility);
    reduce.addEventListener('change', motion);
    const observer = new IntersectionObserver(es => { hidden = !es[0].isIntersecting; last = 0; });
    observer.observe(host);
    let resizeFrame = 0;
    // Captions keep a steady on-screen size, so a resize or canvas zoom repaints them.
    const resize = new ResizeObserver(() => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
            // A scripted clock owns every paint: an async resize repaint (dt=0 snaps the camera) would make frames depend on timing.
            if (disposed || scripted) return;
            capKey = '';
            paint();
        });
    });
    resize.observe(host);
    paint();
    signal();
    frame = requestAnimationFrame(tick);
    return { /** Paints exactly `value` (player seconds), easing the camera by `dt` as live playback would; stops the live clock for good. */
        renderAt(value: number, dt = 0) { if (!scripted) { scripted = true; cancelAnimationFrame(frame); resetDetails(); } playing = false; time = clamp(value, 0, total); paint(dt); return { duration: total, step, complete: time >= total }; }, play(value: boolean) { playing = value && !!total; paintTime = -1; signal(); }, seek(value: number) { resetDetails(); time = clamp(value, 0, total); playing = false; paint(); signal(); }, step(direction: number) { resetDetails(); if (timings.length) {
            time = timings[clamp(step + direction, 0, timings.length - 1)].reveal + .1;
            playing = false;
            paint();
            signal();
        } }, go(index: number) { resetDetails(); if (timings[index]) {
            time = timings[index].reveal + .1;
            playing = false;
            paint();
            signal();
        } }, restart() { resetDetails(); time = 0; mode = 'story'; playing = !!total && !reduce.matches; paint(); signal(); }, setMode(value: 'compose' | 'story' | 'flow') { resetDetails(); mode = value; time = 0; playing = !!total && value !== 'compose' && !reduce.matches; paint(); signal(); }, dispose() { disposed = true; cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect(); cancelAnimationFrame(resizeFrame); cancelHover(); listeners.forEach(remove => remove()); nodeEls.forEach(el => el.classList.remove('journey-detail-target')); nativeTitles.forEach(({el, title, description, label}) => { el.insertBefore(title, el.firstChild); if (description === null) el.removeAttribute('aria-description'); else el.setAttribute('aria-description', description); if (label === null) el.removeAttribute('aria-label'); else el.setAttribute('aria-label', label); }); document.removeEventListener('visibilitychange', visibility); reduce.removeEventListener('change', motion); tags.forEach(tag => tag.remove()); layer.remove(); meter.remove(); live.remove(); packet.remove(); blurs.forEach(b => b.els.forEach(el => el.style.filter = '')); lensDefs.remove(); vignette.remove(); bokeh.remove(); svg.removeAttribute('data-story-managed'); svg.setAttribute('viewBox', base.join(' ')); } };
}
export const playerCss = `
[data-story-managed]>.aa-packet,[data-story-managed]>.aa-active{display:none!important}
.journey-packet,.journey-text,.journey-step-tag{pointer-events:none}.journey-current>.node-hit{stroke:var(--node-accent,#9278dc);stroke-width:2;fill:color-mix(in srgb,var(--node-accent,#9278dc) 7%,transparent)}.journey-current{filter:drop-shadow(0 0 8px color-mix(in srgb,var(--node-accent,#9278dc) 28%,transparent))}
.journey-detail-target>.node-hit{stroke:var(--node-accent,#9278dc);stroke-width:2;fill:color-mix(in srgb,var(--node-accent,#9278dc) 5%,transparent)}
@media(prefers-reduced-motion:reduce){.journey-packet{display:none}}
`;
