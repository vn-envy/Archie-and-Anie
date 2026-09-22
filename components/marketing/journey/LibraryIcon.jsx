import {memo, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';

// Exact, trusted product exports. Each mounted SVG keeps its own SMIL clock;
// palette changes and back-scrolling never replace the animated component.
export const animatedIconIds = Object.freeze([
  'form', 'session', 'model', 'retrieval', 'tool', 'approval', 'transfer', 'stream',
  'client', 'mobile', 'database', 'cache', 'queue', 'worker', 'search', 'alert',
]);
const available = new Set(animatedIconIds);
const highlighted = new Set(animatedIconIds.slice(0, 8));
const loads = new Map();
const resolvedArt = new Map();
const allowedTags = new Set([
  'svg', 'title', 'desc', 'g', 'path', 'rect', 'circle', 'ellipse', 'line',
  'polyline', 'polygon', 'animate', 'animateTransform', 'animateMotion', 'set',
]);
function iconUrl(assetBase, palette, id, animated = false) {
  return `${assetBase.replace(/\/$/, '')}/${animated ? 'animated/' : ''}${palette}/${id}.svg`;
}
function loadLoop(id, palette, assetBase) {
  const url = iconUrl(assetBase, palette, id, true);
  if (!loads.has(url)) {
    loads.set(url, fetch(url).then(response => {
      if (!response.ok) throw new Error(`Library icon unavailable: ${id}`);
      return response.text();
    }).then(source => {
      const parsed = new DOMParser().parseFromString(source, 'image/svg+xml');
      const root = parsed.documentElement;
      if (root.localName !== 'svg' || parsed.querySelector('parsererror')) throw new Error(`Invalid library icon: ${id}`);
      for (const element of [root, ...root.querySelectorAll('*')]) {
        if (!allowedTags.has(element.localName)) throw new Error('Unsupported SVG element');
        for (const attribute of element.attributes) {
          if (attribute.name === 'id' || attribute.name === 'style'
            || /^on/i.test(attribute.name) || /href$/i.test(attribute.name)
            || /url\s*\(/i.test(attribute.value)) throw new Error('Unsupported SVG reference');
        }
      }
      root.querySelectorAll('title, desc').forEach(element => element.remove());
      const html = root.innerHTML;
      resolvedArt.set(url, html);
      return html;
    }).catch(error => { console.warn(error.message); return null; }));
  }
  return loads.get(url);
}

const IconSurface = memo(function IconSurface({id, palette, geometry, assetBase, staticBase, prepare, running, frozen}) {
  const svg = useRef(null);
  const url = iconUrl(assetBase, palette, id, true);
  const [html, setHtml] = useState(() => resolvedArt.get(url) || null);
  const markup = useMemo(() => ({__html: html || ''}), [html]);
  useEffect(() => {
    if (!prepare) return;
    let current = true;
    loadLoop(id, palette, assetBase).then(art => { if (current) setHtml(art); });
    return () => { current = false; };
  }, [prepare, id, palette, assetBase]);
  useLayoutEffect(() => {
    if (!svg.current) return;
    // New prewarmed fragments are held at their authored first frame. After
    // activation their clock remains intact through pause, scroll, and fades.
    svg.current.setCurrentTime(0);
    svg.current.pauseAnimations();
  }, [html]);
  useLayoutEffect(() => {
    if (!svg.current) return;
    if (running) svg.current.unpauseAnimations();
    else svg.current.pauseAnimations();
  }, [running, html]);
  return <>
    <image {...geometry} href={iconUrl(staticBase, palette, id)} opacity={html && !frozen ? 0 : 1} aria-hidden="true"/>
    {html && <svg {...geometry} ref={svg} viewBox="-65 -65 130 130" aria-hidden="true" overflow="visible"
      opacity={frozen ? 0 : 1} data-icon-motion={running ? 'playing' : 'paused'} dangerouslySetInnerHTML={markup}/>}
  </>;
});

/** Original component geometry, optionally blended across the two brand themes. */
const LibraryIcon = memo(function LibraryIcon({
  id, theme = 'light', themeBlend, animated = false, prewarm = false, playing = true,
  reduced = false, active = false, assetBase = '/icons', staticBase = assetBase, className = '', x, y, width = 148, height = 148,
}) {
  const holder = useRef(null);
  const [visible, setVisible] = useState(true);
  const [foreground, setForeground] = useState(true);
  const [systemReduced, setSystemReduced] = useState(true);
  const frozen = reduced || systemReduced;
  const prepare = (prewarm || animated) && available.has(id) && !frozen;
  const running = animated && prepare && playing && foreground && visible;
  const geometry = useMemo(() => ({x: x ?? -width / 2, y: y ?? -height / 2, width, height}), [x, y, width, height]);
  const blend = themeBlend === undefined ? (theme === 'dark' ? 1 : 0) : Math.max(0, Math.min(1, themeBlend));
  const palettes = themeBlend === undefined ? [theme === 'dark' ? 'dark' : 'light'] : ['light', 'dark'];
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setSystemReduced(preference.matches);
    const syncVisibility = () => setForeground(!document.hidden);
    syncMotion();syncVisibility();
    preference.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => { preference.removeEventListener('change', syncMotion); document.removeEventListener('visibilitychange', syncVisibility); };
  }, []);
  useEffect(() => {
    if (!prepare || !holder.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(holder.current);
    return () => observer.disconnect();
  }, [prepare]);
  return <g ref={holder} className={className} aria-hidden="true" data-library-icon={id}>
    {palettes.map(palette => <g key={palette} opacity={palettes.length === 1 ? 1 : palette === 'dark' ? blend : 1 - blend}>
      <g opacity={active && highlighted.has(id) ? 0 : 1} className="icon-palette">
        <IconSurface id={id} palette={palette} geometry={geometry} assetBase={assetBase} staticBase={staticBase} prepare={prepare} running={running} frozen={frozen}/>
      </g>
      {highlighted.has(id) && <g opacity={active ? 1 : 0} className="icon-palette">
        <IconSurface id={id} palette={`${palette}-active`} geometry={geometry} assetBase={assetBase} staticBase={staticBase} prepare={prepare} running={running} frozen={frozen}/>
      </g>}
    </g>)}
  </g>;
});
export default LibraryIcon;
