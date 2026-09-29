import type { Project } from './project';
import { layout } from '../architecture/render';
import { packetShape } from '../architecture/shapes';
import {diagramPalette,componentColors} from '../architecture/palette';
import {nodeIcon} from '../architecture/icon-catalog';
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
};
export function playerConfig(p: Project, mode: 'compose' | 'story' | 'flow' = p.presentation.mode): PlayerConfig {
 const positions=layout(p.architecture,p.positions).points;
 const colors=diagramPalette(p.dark,p.componentPalette);
 const nodeColors=(id:string)=>componentColors(nodeIcon(p.architecture.nodes.find(n=>n.id===id)!),p.nodePalettes[id]||p.componentPalette);
 return {nodes:p.architecture.nodes.map(n=>({id:n.id,label:n.label,description:n.description,...positions.get(n.id)!,dwell:p.presentation.dwell[n.id]||3.5,accent:nodeColors(n.id).primary})),edges:p.architecture.edges.map(e=>({id:e.id,source:e.source,target:e.target,label:e.label,packet:packetShape(e.kind,{fill:nodeColors(e.target).primary,stroke:nodeColors(e.target).rim})})),edgeIds:p.architecture.flows.find(f=>f.id===p.flowId)?.edgeIds||[],...p.presentation,lens:p.presentation.lens??(p.presentation.focus?'shallow':'deep'),aperture:p.presentation.aperture??1,push:p.presentation.push??true,mode,speed:p.speed,dark:p.dark,colors};
}
/** Self-contained: the same player runs in the editor, downloadable HTML and public presentation. */
export function mountStory(host: HTMLElement, config: PlayerConfig, onUpdate: ((s: {
    time: number;
    duration: number;
    mode: string;
    playing: boolean;
    step: number;
}) => void) | undefined, detailsHost: HTMLElement) {
    const svg = host.querySelector('svg') as SVGSVGElement;
    if (!svg || !detailsHost)
        return null;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)'), ns = 'http://www.w3.org/2000/svg';
    let mode = config.mode, playing = mode !== 'compose' && !reduce.matches, time = 0, frame = 0, last = 0, hidden = false, step = -1, disposed = false, lastNotify = 0;
    const base = svg.getAttribute('viewBox')!.split(/\s+/).map(Number), view = [...base], nodes = new Map(config.nodes.map(n => [n.id, n])), edges = new Map(config.edges.map(e => [e.id, e])), tour = config.edgeIds.map(id => edges.get(id)).filter(Boolean) as PlayerConfig['edges'];
    const sequence = tour.length ? [tour[0].source, ...tour.map(e => e.target)] : config.nodes.length === 1 ? [config.nodes[0].id] : [];
    let total = 0;
    const timings = sequence.map((id, i) => { const dwell = nodes.get(id)?.dwell || 3.5, t = { start: total, reveal: total + .55, read: total + .55 + dwell, end: total + .55 + dwell + (i < sequence.length - 1 ? 1.3 : 0) }; total = t.end; return t; });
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
    // Details have their own layout slot, outside the SVG and its zoom/pan surface.
    const dock = detailsHost;
    dock.classList.add('journey-detail-slot');
    dock.dataset.theme = config.dark ? 'dark' : 'light';
    if(config.colors){const c=config.colors;dock.style.setProperty('--detail-ink',c.ink);dock.style.setProperty('--detail-muted',c.muted);dock.style.setProperty('--detail-accent',c.accent);dock.style.setProperty('--detail-line',c.accent+'25');dock.style.setProperty('--detail-bg',c.surface+'ed');}
    dock.hidden = !config.popups;
    const idle = document.createElement('span');
    idle.className = 'journey-detail-idle';
    idle.textContent = 'Explore a component. Its details appear here.';
    const popup = document.createElement('div');
    popup.className = 'journey-popup';
    popup.setAttribute('role', 'status');
    popup.setAttribute('aria-live', 'polite');
    popup.setAttribute('aria-atomic', 'true');
    const badge = document.createElement('span'), body = document.createElement('div'), heading = document.createElement('div');
    const meta = document.createElement('small'), title = document.createElement('strong'), copy = document.createElement('p'), expand = document.createElement('button'), context = document.createElement('div');
    context.className = 'journey-detail-context';
    badge.className = 'journey-detail-badge';
    badge.setAttribute('aria-hidden', 'true');
    body.className = 'journey-detail-body';
    heading.className = 'journey-detail-heading';
    expand.className = 'journey-detail-expand';
    expand.type = 'button';
    expand.textContent = '+';
    expand.setAttribute('aria-label', 'Read full description');
    expand.setAttribute('aria-expanded', 'false');
    heading.appendChild(title); heading.appendChild(meta);
    body.appendChild(context); body.appendChild(heading); body.appendChild(copy);
    popup.appendChild(badge); popup.appendChild(body); popup.appendChild(expand);
    dock.appendChild(idle); dock.appendChild(popup);
    let inspected = '', focused = '', pinned = '', contentKey = '', expanded = false, resumeAfterDetails = false, clearHover = 0;
    // The editor reserves a top shelf. The leader lives outside its zoomed SVG.
    // Keep this optional and self-contained: the player is also serialized for HTML exports.
    const anchorSpace = dock.hasAttribute('data-anchored') ? dock.parentElement : null;
    const scrollSurface = host.closest('.editor-canvas-scroll');
    const leader = document.createElementNS(ns, 'svg'), leaderPath = document.createElementNS(ns, 'path'), leaderPin = document.createElementNS(ns, 'circle');
    leader.classList.add('journey-detail-leader'); leader.setAttribute('aria-hidden', 'true');
    leaderPath.setAttribute('fill', 'none'); leaderPin.setAttribute('r', '4');
    leader.appendChild(leaderPath); leader.appendChild(leaderPin);
    if (anchorSpace) anchorSpace.appendChild(leader);
    let anchorDirty = true, anchoredId = '', arrival: Animation | undefined;
    function positionDetails(id: string) {
        if (!anchorSpace) return;
        const target = nodeEls.get(id), viewport = scrollSurface?.getBoundingClientRect() || host.getBoundingClientRect();
        const outer = anchorSpace.getBoundingClientRect(), shelf = dock.getBoundingClientRect(), rect = target?.getBoundingClientRect();
        // Read layout dimensions, not the temporary transform used by the arrival pop.
        const card = {left:shelf.left + popup.offsetLeft, right:shelf.left + popup.offsetLeft + popup.offsetWidth, bottom:shelf.top + popup.offsetTop + popup.offsetHeight, width:popup.offsetWidth};
        const visible = rect && rect.width > 0 && card.width > 0 && rect.top >= viewport.top && rect.bottom <= viewport.bottom && rect.right > viewport.left && rect.left < viewport.right;
        leader.style.display = visible ? '' : 'none';
        if (!visible || !rect) return;
        const accent = nodes.get(id)?.accent || config.colors?.accent || '#8060c9';
        leader.style.color = accent;
        leader.setAttribute('viewBox', `0 0 ${outer.width} ${outer.height}`);
        const point = (x: number, y: number) => ({x: x - outer.left, y: y - outer.top});
        const start = point(Math.max(card.left + 24, Math.min(card.right - 24, rect.left + rect.width / 2)), card.bottom + 2);
        const end = point(rect.left + rect.width / 2, rect.top - 5), bend = Math.max(start.y + 6, viewport.top - outer.top + 7);
        const obstacles = [...nodeEls].filter(([key, el]) => key !== id && el.style.opacity !== '0').map(([, el]) => el.getBoundingClientRect());
        const clear = (points: {x: number; y: number}[]) => points.slice(1).every((b, i) => {
            const a = points[i];
            return obstacles.every(r => Math.max(a.x, b.x) < r.left - outer.left - 3 || Math.min(a.x, b.x) > r.right - outer.left + 3 || Math.max(a.y, b.y) < r.top - outer.top - 3 || Math.min(a.y, b.y) > r.bottom - outer.top + 3);
        });
        const lanes = [end.x, ...obstacles.flatMap(r => [r.left - outer.left - 12, r.right - outer.left + 12])].filter(x => x > viewport.left - outer.left + 6 && x < viewport.right - outer.left - 6);
        const length = (points: {x:number;y:number}[]) => points.slice(1).reduce((sum,p,i) => sum + Math.abs(p.x-points[i].x) + Math.abs(p.y-points[i].y),0);
        const candidates = lanes.map(x => [start, {x:start.x,y:bend}, {x,y:bend}, {x,y:end.y-10}, {x:end.x,y:end.y-10}, end]);
        const route = candidates.sort((a,b) => length(a)-length(b)).find(points => clear(points) && length(points) < Math.abs(start.x-end.x)+Math.abs(start.y-end.y)+240);
        leaderPath.setAttribute('d', route ? route.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ') : '');
        leaderPin.setAttribute('cx', String(end.x)); leaderPin.setAttribute('cy', String(end.y));
        anchorDirty = false; anchoredId = id;
    }
    const nativeTitles: {el: SVGGElement; title: SVGTitleElement; description: string | null; label: string | null}[] = [];
    // The styled detail rail replaces browser-native hover balloons; keep the description available to assistive technology.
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
        const blur = (e: FocusEvent) => { if (dock.contains(e.relatedTarget as globalThis.Node)) return; focused = ''; paint(); };
        el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leaveNode);
        el.addEventListener('focus', focus); el.addEventListener('blur', blur);
        listeners.push(() => { el.removeEventListener('pointerenter', enter); el.removeEventListener('pointerleave', leaveNode); el.removeEventListener('focus', focus); el.removeEventListener('blur', blur); });
    });
    const leaveDock = () => { if (!expanded) { inspected = ''; paint(); } };
    const blurDock = (e: FocusEvent) => { if (!dock.contains(e.relatedTarget as globalThis.Node)) { focused = ''; if (!expanded) paint(); } };
    dock.addEventListener('pointerenter', cancelHover); dock.addEventListener('pointerleave', leaveDock); dock.addEventListener('focusout', blurDock);
    expand.onclick = () => {
        expanded = !expanded;
        if (expanded) { pinned = focused || inspected || sequence[step] || ''; resumeAfterDetails = playing; playing = false; }
        else { pinned = ''; if (resumeAfterDetails && mode !== 'compose') playing = !reduce.matches; resumeAfterDetails = false; }
        dock.dataset.expanded = String(expanded);
        expand.textContent = expanded ? '−' : '+';
        expand.setAttribute('aria-label', expanded ? 'Collapse description' : 'Read full description');
        expand.setAttribute('aria-expanded', String(expanded));
        copy.tabIndex = expanded ? 0 : -1;
        paint(); measureDetails(); signal();
    };
    function resetDetails() {
        expanded = false; pinned = ''; resumeAfterDetails = false; inspected = ''; focused = '';
        dock.dataset.expanded = 'false'; expand.textContent = '+'; expand.setAttribute('aria-expanded', 'false');
        expand.setAttribute('aria-label', 'Read full description'); copy.tabIndex = -1;
    }
    function measureDetails() {
        if (popup.hidden) return;
        // Keep the affordance space reserved so its visibility cannot change text wrapping.
        const needed = expanded || copy.scrollHeight > copy.clientHeight + 1 || title.scrollWidth > title.clientWidth + 1;
        expand.style.visibility = needed ? 'visible' : 'hidden';
        expand.disabled = !needed;
        expand.tabIndex = needed ? 0 : -1;
        expand.setAttribute('aria-hidden', String(!needed));
    }
    // Scripted: the video exporter owns the clock, so rAF never advances or repaints and reduced motion is not applied to the file.
    let packetFor = '', cameraMoving = true, paintTime = -1, scripted = false;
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
        const previewId = pinned || focused || inspected, detail = nodes.get(previewId) || node;
        const show = config.popups && !!detail && (!!previewId || (mode !== 'compose' && !complete && !connect && time - t.start > .25));
        popup.hidden = !show;
        idle.hidden = show;
        dock.dataset.visible = String(show);
        nodeEls.forEach((el, nid) => el.classList.toggle('journey-detail-target', !!show && nid === detail?.id));
        if (!show) { leader.style.display = 'none'; anchorDirty = true; }
        const idleText = connect && mode !== 'compose' ? 'Following the connection…' : mode === 'compose' ? 'Hover or focus a component to explore it.' : complete ? 'The complete picture. Explore any component.' : 'A little structure. A little motion.';
        if (idle.textContent !== idleText) idle.textContent = idleText;
        if (show && detail) {
            const key = `${previewId ? 'inspect' : i}:${detail.id}`;
            if (key !== contentKey) {
                contentKey = key;
                if(detail.accent)dock.style.setProperty('--detail-accent',detail.accent);
                title.textContent = detail.label;
                copy.textContent = detail.description;
                const incoming = !previewId && i > 0 ? tour[i - 1] : null;
                context.textContent = previewId ? 'Exploring this component' : incoming ? `${nodes.get(incoming.source)?.label || 'Previous step'} → ${incoming.label}` : 'Start of this flow';
                copy.scrollTop = 0;
                badge.textContent = previewId ? '↗' : String(i + 1).padStart(2, '0');
                meta.textContent = previewId ? 'Component' : `${i + 1} / ${sequence.length}`;
                measureDetails();
                // Hover and keyboard previews are immediate; only automatic arrivals gently fade in.
                const instant = !!previewId || !playing;
                popup.dataset.instant = String(instant);
                arrival?.cancel();
                if (!instant && !still()) arrival = popup.animate([{opacity:0,transform:'translateY(5px) scale(.985)',filter:'blur(2px)'},{opacity:1,transform:'translateY(0) scale(1)',filter:'blur(0)'}],{duration:190,easing:'cubic-bezier(.23,1,.32,1)'});
                anchorDirty = true;
            }
            if (anchorDirty || anchoredId !== detail.id || cameraMoving) positionDetails(detail.id);
        }
        try {
            svg.setCurrentTime(still() || mode === 'compose' ? .35 : time);
        }
        catch { }
    }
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
                mode = 'flow';
                time = 0;
                signal();
            }
            else if (config.loop)
                time = 0;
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
    const reposition = () => { if (scripted) return; anchorDirty = true; paint(); };
    scrollSurface?.addEventListener('scroll', reposition, {passive:true});
    const resize = new ResizeObserver(() => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
            // A scripted clock owns every paint: an async resize repaint (dt=0 snaps the camera) would make frames depend on timing.
            if (disposed || scripted) return;
            anchorDirty = true;
            dock.dataset.compact = String(dock.getBoundingClientRect().width < 600);
            paint(); measureDetails();
        });
    });
    dock.dataset.compact = String(dock.getBoundingClientRect().width < 600);
    resize.observe(host); resize.observe(dock);
    paint();
    signal();
    frame = requestAnimationFrame(tick);
    return { /** Paints exactly `value` (player seconds), easing the camera by `dt` as live playback would; stops the live clock for good. */
        renderAt(value: number, dt = 0) { if (!scripted) { scripted = true; cancelAnimationFrame(frame); resetDetails(); } playing = false; time = clamp(value, 0, total); paint(dt); return { duration: total, step, complete: time >= total }; }, play(value: boolean) { if (expanded) resetDetails(); playing = value && !!total; signal(); }, seek(value: number) { resetDetails(); time = clamp(value, 0, total); playing = false; paint(); signal(); }, step(direction: number) { resetDetails(); if (timings.length) {
            time = timings[clamp(step + direction, 0, timings.length - 1)].reveal + .1;
            playing = false;
            paint();
            signal();
        } }, go(index: number) { resetDetails(); if (timings[index]) {
            time = timings[index].reveal + .1;
            playing = false;
            paint();
            signal();
        } }, restart() { resetDetails(); time = 0; mode = 'story'; playing = !!total && !reduce.matches; paint(); signal(); }, setMode(value: 'compose' | 'story' | 'flow') { resetDetails(); mode = value; time = 0; playing = !!total && value !== 'compose' && !reduce.matches; paint(); signal(); }, dispose() { disposed = true; arrival?.cancel(); leader.remove(); scrollSurface?.removeEventListener('scroll', reposition); nodeEls.forEach(el => el.classList.remove('journey-detail-target')); delete dock.dataset.visible; cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect(); cancelAnimationFrame(resizeFrame); cancelHover(); listeners.forEach(remove => remove()); dock.removeEventListener('pointerenter', cancelHover); dock.removeEventListener('pointerleave', leaveDock); dock.removeEventListener('focusout', blurDock); nativeTitles.forEach(({el, title, description, label}) => { el.insertBefore(title, el.firstChild); if (description === null) el.removeAttribute('aria-description'); else el.setAttribute('aria-description', description); if (label === null) el.removeAttribute('aria-label'); else el.setAttribute('aria-label', label); }); idle.remove(); dock.classList.toggle('journey-detail-slot', false); dock.hidden = false; delete dock.dataset.expanded; document.removeEventListener('visibilitychange', visibility); reduce.removeEventListener('change', motion); popup.remove(); packet.remove(); blurs.forEach(b => b.els.forEach(el => el.style.filter = '')); lensDefs.remove(); vignette.remove(); bokeh.remove(); svg.removeAttribute('data-story-managed'); svg.setAttribute('viewBox', base.join(' ')); } };
}
export const playerCss = `
[data-story-managed]>.aa-packet,[data-story-managed]>.aa-active{display:none!important}
.journey-detail-context{display:none}
.journey-detail-slot{--detail-bg:#ffffffbd;--detail-ink:#252838;--detail-muted:#686778;--detail-accent:#8060c9;--detail-line:#8060c918;flex:none;position:relative;height:104px;box-sizing:border-box;padding:8px 16px 12px;display:flex;align-items:stretch;justify-content:center;isolation:isolate;container-type:inline-size;color:var(--detail-ink);user-select:text;touch-action:auto}
.journey-detail-slot[data-theme=dark]{--detail-bg:#242536bd;--detail-ink:#eeeaf8;--detail-muted:#b0acc0;--detail-accent:#b5a3eb;--detail-line:#b5a3eb20}
.journey-detail-slot[data-compact=true]{height:104px;padding:7px 10px 10px}
.journey-detail-slot[data-expanded=true]{height:166px}
.journey-detail-slot[hidden],.journey-popup[hidden],.journey-detail-idle[hidden],.journey-detail-expand[hidden]{display:none!important}
.journey-detail-idle{align-self:center;color:var(--detail-muted);opacity:.72;font:12px/1.5 'IBM Plex Sans',Inter,Arial,sans-serif;text-align:center}
.journey-popup{position:relative;display:flex;align-items:flex-start;gap:12px;width:min(100%,760px);min-width:0;box-sizing:border-box;border:1px solid var(--detail-line);border-radius:16px;background:var(--detail-bg);color:var(--detail-ink);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 3px 8px #151b3404,0 9px 24px -16px #151b3440,inset 0 1px 0 #ffffff18;padding:10px 14px;text-align:left;pointer-events:auto;user-select:text;touch-action:auto;transition:opacity 160ms cubic-bezier(.23,1,.32,1),transform 160ms cubic-bezier(.23,1,.32,1)}
@starting-style{.journey-popup:not([data-instant=true]){opacity:0;transform:translateY(3px)}}
.journey-detail-badge{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:11px;background:color-mix(in srgb,var(--detail-accent) 11%,transparent);color:var(--detail-accent);font:12px/1 'IBM Plex Mono',Consolas,monospace;margin-top:2px;box-shadow:inset 0 1px 0 #ffffff30}
.journey-detail-body{flex:1;min-width:0;overflow:hidden}.journey-detail-heading{display:flex;align-items:baseline;gap:12px;min-width:0}.journey-popup strong{display:block;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 14px/1.4 'IBM Plex Sans',Inter,Arial,sans-serif}.journey-popup small{flex:none;color:var(--detail-muted);font:11px/1.4 'IBM Plex Mono',Consolas,monospace;white-space:nowrap}
.journey-popup p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;font:13px/1.45 'IBM Plex Sans',Inter,Arial,sans-serif;color:var(--detail-muted);margin:3px 0 0;max-height:2.9em}
.journey-detail-expand{display:grid;place-items:center;flex:none;width:26px;height:26px;padding:0!important;border:1px solid var(--detail-line)!important;border-radius:50%!important;background:transparent!important;color:var(--detail-muted)!important;font:19px/1 Arial,sans-serif!important;cursor:pointer;box-shadow:none!important}
.journey-detail-expand:hover{background:color-mix(in srgb,var(--detail-accent) 9%,transparent)!important;color:var(--detail-ink)!important}.journey-detail-expand:focus-visible,.journey-popup p:focus-visible{outline:2px solid var(--detail-accent);outline-offset:2px}
.journey-detail-slot[data-expanded=true] .journey-detail-body{display:flex;flex-direction:column;height:100%}.journey-detail-slot[data-expanded=true] .journey-detail-heading{flex:none}.journey-detail-slot[data-expanded=true] .journey-popup p{display:block;flex:1;min-height:0;max-height:100px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding-right:5px}.journey-detail-slot[data-expanded=true] .journey-popup strong{white-space:normal;max-height:2.8em;overflow:auto}
.journey-detail-slot[data-compact=true] .journey-popup{gap:9px;padding:10px 11px;border-radius:14px}.journey-detail-slot[data-compact=true] .journey-detail-badge{width:26px;height:26px;border-radius:9px;font-size:11px}.journey-detail-slot[data-compact=true] .journey-popup small{font-size:10px}.journey-detail-slot[data-compact=true] .journey-detail-heading{gap:7px}.journey-detail-slot[data-compact=true] .journey-popup p{line-height:1.5;max-height:3em}.journey-detail-slot[data-expanded=true][data-compact=true] .journey-popup p{max-height:90px}
.journey-packet{pointer-events:none}.journey-current>.node-hit{stroke:var(--node-accent,#9278dc);stroke-width:2;fill:color-mix(in srgb,var(--node-accent,#9278dc) 7%,transparent)}.journey-current{filter:drop-shadow(0 0 8px color-mix(in srgb,var(--node-accent,#9278dc) 28%,transparent))}
@media(max-height:540px){.journey-detail-slot{height:90px;padding-block:5px}.journey-popup{padding-block:8px}.journey-detail-slot[data-compact=true]{height:90px}.journey-detail-slot[data-expanded=true]{height:130px}.journey-detail-slot[data-expanded=true] .journey-popup p,.journey-detail-slot[data-expanded=true][data-compact=true] .journey-popup p{max-height:65px}}
@media(prefers-reduced-motion:reduce){.journey-packet{display:none}.journey-popup{transition:none!important;transform:none!important;opacity:1!important}}
`;
