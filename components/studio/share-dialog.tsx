'use client';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { publicProject, shareProblem } from '@/lib/studio/presentation';
import { edgeRoutes } from '@/lib/architecture/render';
import { strictKitArt } from '@/lib/architecture/kit-art';
import { preparedProject } from '@/lib/studio/kit-client';
import { rasterizeExact } from '@/lib/studio/raster';
import { cardSvg, carouselPages, tourEdges, CARD, PAGE } from '@/lib/studio/card';
import { readmeSvg, readmeMarkdown } from '@/lib/studio/readme-svg';
import { caption as captionFor, withLink, composerUrl, slug, type Network } from '@/lib/studio/post-kit';
import type { KitEvent, KIT_ACTIONS } from '@/lib/studio/referrals';
import type { Project } from '@/lib/studio/project';
import './share-kit.css';
type Shared = {
    id: string;
    url: string;
    token: string;
    fingerprint: string;
};
/** VIDEO EXPORT HOOK. MP4/GIF export (lib/studio/video-export.ts) lands separately; pass this to
 *  put a live "Video" action in every network's kit. Without it the kit shows a disabled entry. */
export type VideoKitAction = { label: string; run: (network: Network, project: Project) => Promise<void> | void };
const NETWORKS: { id: Network; name: string; asset: string }[] = [
    { id: 'x', name: 'X', asset: 'Link card, 1200 × 627. X shows it under your post.' },
    { id: 'linkedin', name: 'LinkedIn', asset: 'Link card, plus a document carousel you upload as a PDF: one page per story step.' },
    { id: 'readme', name: 'README', asset: 'Animated SVG that plays inside a GitHub README. No script, so GitHub renders it as an image.' },
    { id: 'other', name: 'Other', asset: 'Link card image for any app, with the link in the caption.' },
];
/** Anonymous per-network counts; a closed event name and nothing else leaves the browser. */
function track(action: (typeof KIT_ACTIONS)[number], network: Network) { void fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: `kit-${action}-${network}` satisfies KitEvent }), keepalive: true }).catch(() => { }); }
function download(blob: Blob, name: string) { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); }
/** Safari only lets the clipboard be written while the click is still being handled, and publishing waits on the
 *  network. So the write starts inside the click with the text as a promise, which ClipboardItem accepts; where it
 *  cannot, writeText after the wait is the fallback (Chromium and Firefox allow it). Resolves to whether it copied. */
function copyWhenReady(text: Promise<string>): Promise<boolean> {
    let started: Promise<void> | null = null;
    try { if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) started = navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then(t => new Blob([t], { type: 'text/plain' })) })]); }
    catch { started = null; }
    return (started ?? Promise.reject(Error())).then(() => true, async () => { try { await navigator.clipboard.writeText(await text); return true; } catch { return false; } });
}
export function ShareDialog({ open, onOpenChange, project: p, dark, triggerRef, video, badge = true }: {
    /** false on Latte and Affogato: the card, carousel, README image and the hosted copy leave without our credit. */
    badge?: boolean;
    open: boolean;
    onOpenChange: (v: boolean) => void;
    project: Project;
    dark: boolean;
    triggerRef?: RefObject<HTMLButtonElement | null>;
    video?: VideoKitAction;
}) {
    const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [shared, setShared] = useState<Shared | null>(null);
    const [network, setNetwork] = useState<Network>('x'), [edits, setEdits] = useState<Partial<Record<Network, string>>>({});
    const [storageWarning, setStorageWarning] = useState(false);
    const [card, setCard] = useState<{ fingerprint: string; blob: Blob; url: string } | null>(null);
    const [routed, setRouted] = useState<{ fingerprint: string; routes: Record<string, string> } | null>(null);
    // Signed in, publishing draws on the account's own budget; anyone else passes a Turnstile check first.
    const [check, setCheck] = useState<{ siteKey: string; signedIn: boolean } | null>(null), [token, setToken] = useState(''), [checkFailed, setCheckFailed] = useState(false), [round, setRound] = useState(0), widget = useRef<HTMLDivElement>(null);
    useEffect(() => { if (!open) return; let cancelled = false; void fetch('/api/me').then(r => r.json() as Promise<{ siteKey?: string; signedIn?: boolean }>).then(m => { if (!cancelled) setCheck({ siteKey: m.siteKey || '', signedIn: !!m.signedIn }); }, () => { if (!cancelled) setCheck({ siteKey: '', signedIn: false }); }); return () => { cancelled = true; }; }, [open]);
    const needsCheck = !!check && !check.signedIn && !!check.siteKey;
    // The public snapshot is what every asset is drawn from, so nothing private reaches an image either.
    // The studio hands over a fresh object every render; key everything on the serialised snapshot
    // so a playing canvas does not keep restarting the card drawing.
    const fingerprint = JSON.stringify(publicProject(p)), clean = useMemo(() => JSON.parse(fingerprint) as Project, [fingerprint]), cardKey = fingerprint + (badge ? '' : '|no-badge');
    const empty = !p.architecture.nodes.length, title = p.architecture.title, live = shared?.fingerprint === fingerprint ? shared : null, tooBig = useMemo(() => shareProblem(clean), [clean]);
    // One Turnstile widget while there is something to publish, invisible unless Cloudflare wants a click. Each token
    // works once, so every attempt to publish starts a fresh round.
    useEffect(() => {
        if (!open || !needsCheck || live || !widget.current) return;
        let stopped = false, id: string | undefined;
        const element = widget.current, failed = () => { setToken(''); setCheckFailed(true); };
        function mount() { if (!stopped && window.turnstile) id = window.turnstile.render(element, { sitekey: check!.siteKey, action: 'share', appearance: 'interaction-only', callback: (v: string) => { setToken(v); setCheckFailed(false); }, 'expired-callback': () => setToken(''), 'error-callback': failed }); }
        let script = document.querySelector<HTMLScriptElement>('script[data-aa-turnstile]');
        if (window.turnstile) mount();
        else { if (!script) { script = document.createElement('script'); script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; script.async = true; script.dataset.aaTurnstile = 'true'; document.head.appendChild(script); } script.addEventListener('load', mount); script.addEventListener('error', failed); }
        return () => { stopped = true; if (id && window.turnstile) window.turnstile.remove(id); script?.removeEventListener('load', mount); script?.removeEventListener('error', failed); setToken(''); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `live` matters only as present or not; `round` asks for a fresh token
    }, [open, needsCheck, !!live, round, check?.siteKey]);
    // Re-read on open and after each publish or removal; the list lives in this browser only.
    const previous = useMemo<Shared[]>(() => { if (!open || typeof localStorage === 'undefined') return []; try {
        return JSON.parse(localStorage.getItem('aa-shared-diagrams') || '[]');
    }
    catch {
        return [];
    } }, [open, shared]); // eslint-disable-line react-hooks/exhaustive-deps -- `shared` is the refresh signal
    useEffect(() => { if (open) track('open', network); }, [open, network]);
    // Draw the card once per diagram state while the dialog is open: it is the preview shown here,
    // the image copied or shared, and the og:image uploaded on publish.
    // The route search runs once the dialog has settled, not inside the publish click (a large diagram takes a second).
    useEffect(() => { if (!open || empty || routed?.fingerprint === fingerprint) return; const t = setTimeout(() => setRouted({ fingerprint, routes: edgeRoutes(clean.architecture, clean.positions) }), 400); return () => clearTimeout(t); }, [open, empty, fingerprint, clean, routed]);
    useEffect(() => {
        if (!open || empty || card?.fingerprint === cardKey) return;
        let cancelled = false;
        void cardBlob(clean, badge).then(blob => { if (cancelled) return; setCard(old => { if (old) URL.revokeObjectURL(old.url); return { fingerprint: cardKey, blob, url: URL.createObjectURL(blob) }; }); }).catch(() => { if (!cancelled) setMessage('The preview card could not be drawn in this browser.'); });
        return () => { cancelled = true; };
    }, [open, empty, cardKey, clean, card, badge]);
    const svgUrl = useMemo(() => open && network === 'readme' && !empty ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(readmeSvg(clean, { badge })) : '', [open, network, empty, clean, badge]);
    async function cardBlob(project: Project, credit: boolean) { return rasterizeExact(cardSvg(project, { badge: credit }), CARD.width, CARD.height); }
    async function currentCard() { return card?.fingerprint === cardKey ? card.blob : cardBlob(clean, badge); }
    const text = edits[network] ?? captionFor(network, title, p.architecture.subject), fullText = withLink(network, text, live?.url);
    async function ensurePublished(): Promise<Shared> {
        if (live) return live;
        // A share is drawn strictly, once its kit shapes have loaded, so it never holds a placeholder (D8).
        await preparedProject(clean);
        const blob = await strictKitArt(() => currentCard());
        const preview = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(Error('Preview could not be created.')); reader.readAsDataURL(blob); });
        // The routes this browser drew are sent with the copy, so the Worker can draw the page once without the route search.
        const routes = routed?.fingerprint === fingerprint ? routed.routes : edgeRoutes(clean.architecture, clean.positions);
        const response = await fetch('/api/shares', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ publish: true, project: clean, routes, preview, ...(needsCheck ? { token } : {}) }) });
        if (needsCheck) setRound(r => r + 1);
        const data = await response.json() as {
            id: string;
            url: string;
            token: string;
            error?: string;
        };
        if (!response.ok)
            throw Error(data.error || 'Sharing failed. Your local diagram is safe.');
        const item = { id: data.id, url: data.url, token: data.token, fingerprint };
        setShared(item);
        try {
            const saved = JSON.parse(localStorage.getItem('aa-shared-diagrams') || '[]');
            localStorage.setItem('aa-shared-diagrams', JSON.stringify([...saved, { id: data.id, url: data.url, token: data.token }]));
        }
        catch {
            setStorageWarning(true);
        }
        return item;
    }
    /** The one action that publishes. Its label says so; everything else in the kit is local. */
    async function publish() {
        const target = network === 'x' || network === 'linkedin' ? network : null;
        // Open the composer inside the click so popup blockers allow it, then point it at the link.
        const composerWindow = target ? window.open('', '_blank') : null;
        if (composerWindow) {
            composerWindow.opener = null;
            composerWindow.document.title = 'Preparing your diagram';
            composerWindow.document.body.textContent = 'Preparing your diagram for sharing…';
        }
        setBusy(true);
        setMessage('');
        const pending = ensurePublished(), readme = network === 'readme';
        // The copy starts now, inside the click, and finishes when the link exists (see copyWhenReady).
        const copied = target ? null : copyWhenReady(pending.then(item => readme ? readmeMarkdown(title, `${item.url}/animated.svg`, item.url) : item.url));
        try {
            const item = await pending;
            if (target) {
                track('composer', target);
                composerWindow?.location.replace(composerUrl(target, text, item.url));
                setMessage(target === 'linkedin' ? 'Link ready. Paste the caption into LinkedIn; if the composer was blocked, use the buttons below.' : 'Your presentation is ready. If your browser blocked the composer, use the link below.');
            }
            else {
                track(readme ? 'markdown' : 'link', network);
                setMessage(await copied ? (readme ? 'README snippet copied. Paste it into your README.md.' : 'Public presentation link copied.') : readme ? 'Published. Use Copy Markdown below to copy the snippet.' : 'Published. Use Copy link below to copy it.');
            }
        }
        catch (e) {
            composerWindow?.close();
            setMessage((e as Error).message);
        }
        finally {
            setBusy(false);
        }
    }
    async function copy(value: string, action: 'caption' | 'link' | 'markdown', done: string) {
        track(action, network);
        try {
            await navigator.clipboard.writeText(value);
            setMessage(done);
        }
        catch {
            setMessage('Copying is blocked here. Select the text and copy it yourself.');
        }
    }
    async function copyImage() {
        setBusy(true);
        track('image', network);
        // Handed over as a promise inside the click, so Safari keeps the permission while the card is drawn.
        const blob = currentCard();
        try {
            try {
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                setMessage('Card image copied. Paste it into your post.');
            }
            catch {
                // Older Firefox cannot put images on the clipboard; a file is the next best thing.
                download(await blob, `${slug(title)}-card.png`);
                setMessage('The image could not be copied here, so the card was downloaded instead.');
            }
        }
        catch (e) {
            setMessage((e as Error).message);
        }
        finally {
            setBusy(false);
        }
    }
    async function carousel() {
        setBusy(true);
        setMessage('Drawing carousel pages…');
        track('pdf', network);
        try {
            // Loaded on demand: the PDF writer is only needed by people who export a carousel.
            const { jpegPdf } = await import('@/lib/studio/pdf');
            const pages = [];
            for (const svg of carouselPages(clean, live?.url || location.origin, { badge }))
                pages.push({ jpeg: new Uint8Array(await (await rasterizeExact(svg, PAGE.width, PAGE.height, 'image/jpeg', .86)).arrayBuffer()) });
            const pdf = jpegPdf(pages, `${title} · Archie & Anie`);
            download(new Blob([pdf], { type: 'application/pdf' }), `${slug(title)}-carousel.pdf`);
            setMessage(`Carousel downloaded: ${pages.length} pages, ${Math.round(pdf.length / 1024)} KB. On LinkedIn, start a post, choose “Add a document” and upload it.${live ? '' : ' Publish first to print your diagram’s own link on the last page.'}`);
        }
        catch (e) {
            setMessage((e as Error).message || 'The carousel could not be created.');
        }
        finally {
            setBusy(false);
        }
    }
    function downloadSvg() {
        track('svg', network);
        try {
            download(new Blob([readmeSvg(clean)], { type: 'image/svg+xml' }), `${slug(title)}.svg`);
            setMessage('Animated SVG downloaded. Commit it to your repository and reference it from the README.');
        }
        catch (e) {
            setMessage((e as Error).message);
        }
    }
    async function nativeShare() { setBusy(true); track('native', network); try {
        // The card drawn when the kit opened lets the share sheet open inside the tap; Safari refuses it after a wait.
        const file = new File([card?.fingerprint === cardKey ? card.blob : await currentCard()], `${slug(title)}.png`, { type: 'image/png' });
        if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ files: [file], title, text: fullText });
        }
        else {
            download(file, file.name);
            setMessage('Social image downloaded. Attach it directly to your post; no diagram was published.');
        }
    }
    catch (e) {
        if ((e as Error).name !== 'AbortError')
            setMessage((e as Error).message);
    }
    finally {
        setBusy(false);
    } }
    async function remove() { if (!shared)
        return; setBusy(true); try {
        const r = await fetch(`/api/shares/${shared.id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: shared.token }) });
        if (!r.ok)
            throw Error('Could not remove this copy. Try again.');
        try {
            const saved = JSON.parse(localStorage.getItem('aa-shared-diagrams') || '[]');
            localStorage.setItem('aa-shared-diagrams', JSON.stringify(saved.filter((s: {
                id: string;
            }) => s.id !== shared.id)));
        }
        catch { }
        setShared(null);
        setMessage('Public copy removed. Your local project is unchanged.');
    }
    catch (e) {
        setMessage((e as Error).message);
    }
    finally {
        setBusy(false);
    } }
    const info = NETWORKS.find(n => n.id === network)!, steps = tourEdges(clean).length;
    const publishLabel = network === 'x' ? (live ? 'Open X composer ↗' : 'Publish public copy & open X ↗') : network === 'linkedin' ? (live ? 'Open LinkedIn composer ↗' : 'Publish public copy & open LinkedIn ↗') : network === 'readme' ? (live ? 'Copy README snippet' : 'Publish public copy & copy README snippet') : (live ? 'Copy public link' : 'Publish public copy & copy link');
    const markdown = live ? readmeMarkdown(title, `${live.url}/animated.svg`, live.url) : '', waiting = !live && (!check || (needsCheck && !token));
    return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent onCloseAutoFocus={event=>{if(triggerRef?.current){event.preventDefault();triggerRef.current.focus();}}} className={`studio-share share-kit ${dark ? 'share-dark' : ''}`}><DialogTitle>Show what you built.</DialogTitle><DialogDescription>A post kit per network: the right image, a caption and the link. Readers open the link to play the animation.</DialogDescription>
    <div className="kit-tabs" role="tablist" aria-label="Where are you posting?">{NETWORKS.map(n => <button key={n.id} role="tab" id={`kit-tab-${n.id}`} aria-controls="kit-panel" aria-selected={network === n.id} tabIndex={network === n.id ? 0 : -1} onClick={() => { setNetwork(n.id); setMessage(''); }} onKeyDown={e => { const i = NETWORKS.findIndex(x => x.id === network), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); const next = NETWORKS[(i + d + NETWORKS.length) % NETWORKS.length]; setNetwork(next.id); document.getElementById(`kit-tab-${next.id}`)?.focus(); } }}>{n.name}</button>)}</div>
    <div className="kit-panel" role="tabpanel" id="kit-panel" aria-labelledby={`kit-tab-${network}`}>
    <figure className="kit-asset">{network === 'readme' ? (svgUrl ? <img src={svgUrl} alt={`Animated diagram: ${title}`}/> : <span className="kit-placeholder">Add a component to preview.</span>) : card?.fingerprint === cardKey ? <img src={card.url} alt={`Link preview card: ${title}, Archie & Anie`} width={CARD.width} height={CARD.height}/> : <span className="kit-placeholder">{empty ? 'Add a component to preview.' : 'Drawing the card…'}</span>}<figcaption>{info.asset}</figcaption></figure>
    {network === 'readme' ? (markdown ? <label className="kit-field">Markdown for your README<textarea readOnly rows={3} value={markdown}/></label> : <p className="kit-note">Download the SVG and commit it next to your README, or publish a public copy to get a hosted image link and a ready Markdown snippet.</p>)
        : <label className="kit-field">Caption{live && <small>{network === 'x' ? 'The composer adds the link.' : 'Copy caption adds the link below it.'}</small>}<textarea rows={5} value={text} onChange={e => setEdits({ ...edits, [network]: e.target.value })}/></label>}
    <div className="kit-link">{live ? <><input readOnly aria-label="Public link" value={live.url} onFocus={e => e.currentTarget.select()}/><button disabled={busy} onClick={() => void copy(live.url, 'link', 'Link copied.')}>Copy link</button></> : <small>No public link yet. The button below creates one.</small>}</div>
    <div className="kit-tools">
        {network === 'readme' ? <><button disabled={busy || empty} onClick={downloadSvg}>Download animated SVG</button><button disabled={busy || !markdown} onClick={() => void copy(markdown, 'markdown', 'README snippet copied.')}>Copy Markdown</button></>
            : <><button disabled={busy} onClick={() => void copy(fullText, 'caption', 'Caption copied.')}>Copy caption</button><button disabled={busy || empty} onClick={() => void copyImage()}>Copy image</button></>}
        {network === 'linkedin' && <button disabled={busy || empty} onClick={() => void carousel()}>Carousel PDF · {steps + 2} pages</button>}
        {network === 'other' && <button disabled={busy || empty} onClick={() => void nativeShare()}>Share / download image</button>}
        {/* VIDEO EXPORT HOOK: wired by the coordinator once lib/studio/video-export.ts lands. */}
        {video ? <button disabled={busy || empty} onClick={() => void video.run(network, clean)}>{video.label}</button> : <button disabled title="MP4 and GIF export is on its way" className="kit-soon">Video · coming soon</button>}
    </div>
    {tooBig && !live && <p className="kit-note" role="note">{tooBig}</p>}
    <p className="share-consent">{live ? 'This diagram has a public copy with its labels and descriptions; source documents and evidence were left out.' : 'Everything above stays on this device. The button below creates a public copy at a shareable link, with labels and descriptions; source documents and evidence are left out.'}{check?.signedIn ? ' Copies you publish while signed in are linked to your account, never shown on the page, so we can act on reports.' : ''} Feeds cannot play the animation, so the link opens it.</p>
    {needsCheck && !live && <div className="kit-check" ref={widget}>{checkFailed ? <small role="alert">The security check could not load. Reload the page, or sign in to publish without it.</small> : !token && <small>Checking this browser before publishing…</small>}</div>}
    <div className="share-actions kit-publish"><button disabled={busy || empty || (!!tooBig && !live) || waiting} onClick={() => void publish()}>{publishLabel}</button></div>
    </div>
    {storageWarning && <p role="alert">Your browser could not save the removal key. Save the private removal key below before leaving.</p>}{busy && <p role="status">Preparing your diagram…</p>}{message && <p role="status">{message}</p>}{shared && <div className="share-result"><a href={shared.url} target="_blank" rel="noreferrer">View shared presentation ↗</a>{live && (network === 'x' || network === 'linkedin') && <a href={composerUrl(network, text, live.url)} target="_blank" rel="noreferrer" onClick={() => track('composer', network)}>Open {network === 'x' ? 'X' : 'LinkedIn'} composer ↗</a>}<button disabled={busy} onClick={() => void remove()}>Remove this public copy</button><button onClick={() => download(new Blob([JSON.stringify({ id: shared.id, token: shared.token })], { type: 'application/json' }), 'archie-anie-share-removal-key.json')}>Save private removal key</button><small>This copy stays public until removed. Other shared copies can be managed below on this device.</small></div>}{previous.length > 0 && <label className="share-manage">Manage shares on this device<select aria-label="Previously shared diagrams" value="" onChange={e => { const item = previous.find(s => s.id === e.target.value); if (item) {
        setShared({ ...item, fingerprint: '' });
        setMessage('Previous public copy selected. You can view or remove it above.');
    } }}><option value="">Choose a shared copy…</option>{previous.map(s => <option value={s.id} key={s.id}>Shared diagram · {s.id.slice(0, 8)}</option>)}</select></label>}<label className="share-manage">Restore a private removal key<input aria-label="Restore share removal key" type="file" accept=".json" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (!file)
        return; try {
        if (file.size > 1024)
            throw Error();
        const v = JSON.parse(await file.text());
        if (!/^[a-f0-9]{32}$/.test(v.id) || !/^[a-f0-9]{64}$/.test(v.token))
            throw Error();
        setShared({ id: v.id, token: v.token, url: `${location.origin}/s/${v.id}`, fingerprint: '' });
        setMessage('Removal key restored. You can remove this public copy above.');
    }
    catch {
        setMessage('Choose a saved Archie & Anie share removal key.');
    } }}/></label></DialogContent></Dialog>;
}
