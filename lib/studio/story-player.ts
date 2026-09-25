import type { Project } from './project';
import { layout } from '../architecture/render';
import { packetShape } from '../architecture/shapes';
export type PlayerConfig = {
    nodes: {
        id: string;
        label: string;
        description: string;
        x: number;
        y: number;
        dwell: number;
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
    popups: boolean;
    loop: boolean;
    speed: number;
    dark: boolean;
};
export function playerConfig(p: Project, mode: 'compose' | 'story' | 'flow' = p.presentation.mode): PlayerConfig { const positions = layout(p.architecture, p.positions).points; return { nodes: p.architecture.nodes.map(n => ({ id: n.id, label: n.label, description: n.description, ...positions.get(n.id)!, dwell: p.presentation.dwell[n.id] || 3.5 })), edges: p.architecture.edges.map(e => ({ id: e.id, source: e.source, target: e.target, label: e.label, packet: packetShape(e.kind) })), edgeIds: p.architecture.flows.find(f => f.id === p.flowId)?.edgeIds || [], ...p.presentation, mode, speed: p.speed, dark: p.dark }; }
/** Self-contained: the same player runs in the editor, downloadable HTML and public presentation. */
export function mountStory(host: HTMLElement, config: PlayerConfig, onUpdate?: (s: {
    time: number;
    duration: number;
    mode: string;
    playing: boolean;
    step: number;
}) => void) {
    const svg = host.querySelector('svg') as SVGSVGElement;
    if (!svg)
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
    const popup = document.createElement('div');
    popup.className = 'journey-popup';
    popup.setAttribute('role', 'status');
    popup.setAttribute('aria-live', 'polite');
    const meta = document.createElement('small'), title = document.createElement('strong'), copy = document.createElement('p');
    popup.appendChild(meta);
    popup.appendChild(title);
    popup.appendChild(copy);
    host.appendChild(popup);
    let packetFor = '', cameraMoving = true, paintTime = -1;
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
        if (step !== i) {
            step = i;
            if (node) {
                title.textContent = node.label;
                copy.textContent = node.description;
                meta.textContent = `${String(i + 1).padStart(2, '0')} / ${String(sequence.length).padStart(2, '0')} · WHAT IT DOES`;
            }
        }
        ;
        nodeEls.forEach((el, nid) => { const visible = !isStory || complete || past.has(nid) || nid === id, now = nid === id; el.classList.toggle('journey-current', mode !== 'compose' && now && !connect && !complete); el.style.opacity = visible ? (isStory && !complete && !now && config.focus ? '.32' : '1') : '0'; el.style.pointerEvents = visible ? '' : 'none'; el.setAttribute('aria-hidden', String(!visible)); el.tabIndex = visible ? 0 : -1; if (isStory && now && !complete && !reduce.matches) {
            const k = clamp((time - t.start) / .55, 0, 1);
            el.style.opacity = String(1 - (1 - k) ** 3);
        } });
        const passed = new Set(tour.slice(0, i).map(e => e.id)), current = tour[i];
        edgeEls.forEach(el => { const eid = el.getAttribute('data-edge') || el.getAttribute('data-edge-label')!, visible = !isStory || complete || passed.has(eid) || (connect && current?.id === eid); el.style.opacity = visible ? (isStory && !complete ? '.6' : '1') : '0'; el.style.pointerEvents = visible ? '' : 'none'; el.setAttribute('aria-hidden', String(!visible)); if (el.getAttribute('role') === 'button')
            el.tabIndex = visible ? 0 : -1; });
        regions.forEach(el => el.style.opacity = isStory && !complete ? '.12' : '1');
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
        packet.style.opacity = connect && mode !== 'compose' && !reduce.matches ? '1' : '0';
        const box = host.getBoundingClientRect(), target = [...base];
        if (isStory && config.focus && !complete && node) {
            const subject = point || node;
            const ratio = Math.max(.5, box.width / Math.max(1, box.height)), h = 430, w = Math.max(360, h * ratio);
            target.splice(0, 4, subject.x - w / 2, subject.y - h * .61, w, h);
        }
        const ease = reduce.matches || !dt ? 1 : 1 - Math.exp(-dt * 9);
        for (let j = 0; j < 4; j++)
            view[j] += (target[j] - view[j]) * ease;
        svg.setAttribute('viewBox', view.join(' '));
        cameraMoving = view.some((v, j) => Math.abs(v - target[j]) > .1);
        paintTime = time;
        const show = mode !== 'compose' && config.popups && !!node && !complete && !connect && time - t.start > .25;
        popup.hidden = !show;
        if (show) {
            const m = svg.getScreenCTM();
            if (m) {
                const x = m.a * node.x + m.c * node.y + m.e - box.left, y = m.b * node.x + m.d * node.y + m.f - box.top;
                popup.style.left = clamp(x - popup.offsetWidth / 2, 12, Math.max(12, box.width - popup.offsetWidth - 12)) + 'px';
                popup.style.top = clamp(y - 75 * Math.abs(m.a) - popup.offsetHeight, 12, Math.max(12, box.height - popup.offsetHeight - 12)) + 'px';
            }
        }
        try {
            svg.setCurrentTime(reduce.matches || mode === 'compose' ? .35 : time);
        }
        catch { }
    }
    function tick(now: number) { const dt = last ? Math.min((now - last) / 1000, .06) : 0; last = now; if (playing && !document.hidden && !hidden && total && mode !== 'compose') {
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
    const visibility = () => last = 0, motion = () => { if (reduce.matches)
        playing = false; paint(); signal(); };
    document.addEventListener('visibilitychange', visibility);
    reduce.addEventListener('change', motion);
    const observer = new IntersectionObserver(es => { hidden = !es[0].isIntersecting; last = 0; });
    observer.observe(host);
    paint();
    signal();
    frame = requestAnimationFrame(tick);
    return { play(value: boolean) { playing = value && !!total; signal(); }, seek(value: number) { time = clamp(value, 0, total); playing = false; paint(); signal(); }, step(direction: number) { if (timings.length) {
            time = timings[clamp(step + direction, 0, timings.length - 1)].reveal + .1;
            playing = false;
            paint();
            signal();
        } }, go(index: number) { if (timings[index]) {
            time = timings[index].reveal + .1;
            playing = false;
            paint();
            signal();
        } }, restart() { time = 0; mode = 'story'; playing = !!total && !reduce.matches; paint(); signal(); }, setMode(value: 'compose' | 'story' | 'flow') { mode = value; time = 0; playing = !!total && value !== 'compose' && !reduce.matches; paint(); signal(); }, dispose() { disposed = true; cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); reduce.removeEventListener('change', motion); popup.remove(); packet.remove(); svg.removeAttribute('data-story-managed'); svg.setAttribute('viewBox', base.join(' ')); } };
}
export const playerCss = `[data-story-managed]>.aa-packet,[data-story-managed]>.aa-active{display:none!important}.journey-popup{position:absolute;width:250px;max-width:calc(100% - 24px);background:var(--journey-surface,#fff);color:var(--journey-ink,#252838);box-shadow:0 6px 28px #151b3420;border:1px solid #8060c930;border-radius:14px;padding:15px 17px;pointer-events:none;z-index:4;text-align:left}.journey-popup small{display:block;color:var(--journey-accent,#785bb2);font:10px/1.5 ui-monospace,monospace;letter-spacing:.05em;margin-bottom:6px}.journey-popup strong{display:block;font:600 14px/1.35 Arial,sans-serif}.journey-popup p{font:14px/1.5 Arial,sans-serif;opacity:.75;margin:5px 0 0}.journey-popup[hidden]{display:none}.journey-packet{pointer-events:none}.journey-current>.node-hit{stroke:#9278dc;stroke-width:2;fill:#9278dc10}.journey-current{filter:drop-shadow(0 0 8px #9278dc45)}@media(prefers-reduced-motion:reduce){.journey-packet{display:none}}`;
