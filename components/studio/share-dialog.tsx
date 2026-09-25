'use client';
import { useEffect, useState, type RefObject } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { renderSvg } from '@/lib/architecture/render';
import { publicProject } from '@/lib/studio/presentation';
import { rasterize } from '@/lib/studio/raster';
import type { Project } from '@/lib/studio/project';
type Shared = {
    id: string;
    url: string;
    token: string;
    fingerprint: string;
};
export function ShareDialog({ open, onOpenChange, project: p, dark, triggerRef }: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    project: Project;
    dark: boolean;
    triggerRef?: RefObject<HTMLButtonElement | null>;
}) {
    const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [shared, setShared] = useState<Shared | null>(null), [target, setTarget] = useState<'x' | 'linkedin' | null>(null);
    const [storageWarning, setStorageWarning] = useState(false);
    const [previous, setPrevious] = useState<Shared[]>([]);
    useEffect(() => { if (open)
        try {
            setPrevious(JSON.parse(localStorage.getItem('aa-shared-diagrams') || '[]'));
        }
        catch { } }, [open, shared]);
    const text = `${p.architecture.title} — built with Archie & Anie. A diagram that tells the story.`;
    function composer(platform: 'x' | 'linkedin', url: string) { return platform === 'x' ? `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` : `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`; }
    async function publish(platform: 'x' | 'linkedin' | null) {
        const composerWindow = platform ? window.open('', '_blank') : null;
        if (composerWindow) {
            composerWindow.opener = null;
            composerWindow.document.title = 'Preparing your diagram';
            composerWindow.document.body.textContent = 'Preparing your diagram for sharing…';
        }
        setBusy(true);
        setMessage('');
        setTarget(platform);
        try {
            const clean = publicProject(p), fingerprint = JSON.stringify(clean);
            let item = shared;
            if (!item || item.fingerprint !== fingerprint) {
                const blob = await rasterize(renderSvg(clean.architecture, { dark: clean.dark, componentPalette: clean.componentPalette, nodePalettes: clean.nodePalettes, positions: clean.positions }), true, clean.dark);
                const preview = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(Error('Preview could not be created.')); reader.readAsDataURL(blob); });
                const response = await fetch('/api/shares', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ publish: true, project: clean, preview }) });
                const data = await response.json() as {
                    id: string;
                    url: string;
                    token: string;
                    error?: string;
                };
                if (!response.ok)
                    throw Error(data.error || 'Sharing failed. Your local diagram is safe.');
                item = { ...data, fingerprint };
                setShared(item);
                try {
                    const saved = JSON.parse(localStorage.getItem('aa-shared-diagrams') || '[]');
                    localStorage.setItem('aa-shared-diagrams', JSON.stringify([...saved, { id: data.id, url: data.url, token: data.token }]));
                }
                catch {
                    setStorageWarning(true);
                }
            }
            if (platform) {
                if (composerWindow)
                    composerWindow.location.replace(composer(platform, item!.url));
                setMessage('Your presentation is ready. If your browser blocked the composer, use the link below.');
            }
            else {
                try {
                    await navigator.clipboard.writeText(item!.url);
                    setMessage('Public presentation link copied.');
                }
                catch {
                    setMessage('Your public link is ready below.');
                }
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
    async function nativeShare() { setBusy(true); try {
        const blob = await rasterize(renderSvg(p.architecture, { dark: p.dark, componentPalette: p.componentPalette, nodePalettes: p.nodePalettes, positions: p.positions }), true, p.dark);
        const file = new File([blob], 'archie-anie-diagram.png', { type: 'image/png' });
        if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ files: [file], title: p.architecture.title, text });
        }
        else {
            const a = document.createElement('a'), url = URL.createObjectURL(file);
            a.href = url;
            a.download = file.name;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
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
    return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent onCloseAutoFocus={event=>{if(triggerRef?.current){event.preventDefault();triggerRef.current.focus();}}} className={`studio-share ${dark ? 'share-dark' : ''}`}><DialogTitle>Show what you built.</DialogTitle><DialogDescription>Share a diagram preview to the feed. Readers can open it to play the animation.</DialogDescription><div className="share-preview"><span>MADE WITH ARCHIE & ANIE</span><strong>{p.architecture.title}</strong><small>{p.architecture.nodes.length} components · {p.architecture.flows.length} flows</small></div><p className="share-consent">These buttons create a public copy of this diagram and open a draft post. Labels and descriptions are included. Source documents and evidence are excluded. Interactive HTML cannot play inside social feeds.</p><div className="share-actions"><button disabled={busy || !p.architecture.nodes.length} onClick={() => void publish('x')}>Share to X ↗</button><button disabled={busy || !p.architecture.nodes.length} onClick={() => void publish('linkedin')}>Share to LinkedIn ↗</button><button disabled={busy || !p.architecture.nodes.length} onClick={() => void nativeShare()}>Share / download image</button><button disabled={busy || !p.architecture.nodes.length} onClick={() => void publish(null)}>Copy public link</button></div>{storageWarning && <p role="alert">Your browser could not save the removal key. Save the private removal key below before leaving.</p>}{busy && <p role="status">Preparing your diagram…</p>}{message && <p role="status">{message}</p>}{shared && <div className="share-result"><a href={shared.url} target="_blank" rel="noreferrer">View shared presentation ↗</a>{target && <a href={composer(target, shared.url)} target="_blank" rel="noreferrer">Open {target === 'x' ? 'X' : 'LinkedIn'} composer ↗</a>}<button disabled={busy} onClick={() => void remove()}>Remove this public copy</button><button onClick={() => { const url = URL.createObjectURL(new Blob([JSON.stringify({ id: shared.id, token: shared.token })], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'archie-anie-share-removal-key.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); }}>Save private removal key</button><small>This copy stays public until removed. Other shared copies can be managed below on this device.</small></div>}{previous.length > 0 && <label className="share-manage">Manage shares on this device<select aria-label="Previously shared diagrams" value="" onChange={e => { const item = previous.find(s => s.id === e.target.value); if (item) {
        setShared({ ...item, fingerprint: '' });
        setTarget(null);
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
