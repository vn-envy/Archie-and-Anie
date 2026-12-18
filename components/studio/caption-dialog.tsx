'use client';

import {useEffect, useMemo, useRef, useState, type RefObject} from 'react';
import {Captions, Download, LoaderCircle, Sparkles, Undo2} from 'lucide-react';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '@/components/ui/dialog';
import {saveAsset} from '@/lib/studio/export';
import {captionFile, storyCaptions, type CaptionCue} from '@/lib/studio/story-captions';
import type {Project} from '@/lib/studio/project';
import type {VideoFormat, VideoPreset} from '@/lib/studio/video-layout';
import {VideoDialog} from './video-dialog';
import './caption-dialog.css';

export type NarrationAccess = 'off' | 'paid' | 'upgrade' | 'signin' | 'paused';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  dark: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
  access: NarrationAccess;
  videoOpen: boolean;
  onVideoChange: (open: boolean) => void;
  initial?: {format: VideoFormat; preset: VideoPreset};
  badge: boolean;
  onUnlock: () => void;
};

function time(seconds: number) {
  const ms = Math.round(seconds * 1000);
  const minutes = new Date(ms).toISOString().slice(14, 23);
  return ms < 3600000 ? minutes : Math.floor(ms / 3600000) + ':' + minutes;
}
const formats = {srt: 'application/x-subrip', vtt: 'text/vtt', txt: 'text/plain'};

export function StoryDownloads(props: Props) {
  const cues = useMemo(() => storyCaptions(props.project), [props.project]);
  // Keep edits when reopening or changing speed. Rebase when the actual story changes.
  const story = useMemo(() => JSON.stringify([
    props.project.flowId, props.project.architecture.flows.find(f => f.id === props.project.flowId)?.edgeIds,
    cues.map(c => [c.label, c.description, c.connection]),
  ]), [props.project, cues]);
  return <Editor key={story} {...props} cues={cues}/>;
}

function Editor({open, onOpenChange, project, dark, triggerRef, access, onUnlock, cues,
  videoOpen, onVideoChange, initial, badge}: Props & {cues: CaptionCue[]}) {
  const [lines, setLines] = useState<string[] | null>(null);
  const [undo, setUndo] = useState<string[] | null>(null);
  const [audience, setAudience] = useState('general');
  const [busy, setBusy] = useState(false);
  const [include, setInclude] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => { job.current?.abort(); }, []);
  const edited = cues.map((cue, i) => ({...cue, text: lines?.[i] ?? cue.text}));
  const hasWords = edited.some(c => c.text.trim());
  const flow = project.architecture.flows.find(f => f.id === project.flowId);
  const filename = project.architecture.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 60) || 'story';

  async function write() {
    if (job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    setError('');
    try {
      const steps = cues.map(({label, description, connection, start, end}) =>
        ({label, description, connection, seconds: +(end - start).toFixed(3)}));
      const response = await fetch('/api/narration', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({audience, steps}), signal: controller.signal,
      });
      const data = await response.json() as {lines?: string[]; error?: string};
      if (controller.signal.aborted) return;
      if (!response.ok || !Array.isArray(data.lines) || data.lines.length !== cues.length ||
          !data.lines.every((text: unknown) => typeof text === 'string' && text.trim())) {
        setError(data.error || 'Could not write the script. Your captions are unchanged.');
        return;
      }
      setUndo(edited.map(c => c.text));
      setLines(data.lines);
    } catch {
      if (!controller.signal.aborted) setError('Could not reach the writer. Your captions are unchanged.');
    } finally {
      job.current = null;
      setBusy(false);
    }
  }

  // Keep both dialogs mounted so a round trip preserves shape, audio and the edited script.
  return <>
    <VideoDialog key={initial ? initial.format + initial.preset : 'default'}
      open={videoOpen && !open} editingCaptions={open} onOpenChange={onVideoChange} initial={initial}
      captions={edited} includeCaptions={hasWords && (include ?? !!lines)}
      onIncludeCaptions={setInclude} onCaptions={() => onOpenChange(true)}
      project={project} badge={badge} dark={dark} triggerRef={triggerRef}/>
    <Dialog open={open} onOpenChange={v => { if (!v) job.current?.abort(); onOpenChange(v); }}>
    <DialogContent className={`studio-share caption-dialog ${dark ? 'share-dark' : ''}`}
      onCloseAutoFocus={e => { e.preventDefault(); if (!videoOpen) triggerRef.current?.focus(); }}>
      <header>
        <div className="caption-kicker"><Captions size={17}/> {flow?.label || project.architecture.title}</div>
        <DialogTitle>Script &amp; captions</DialogTitle>
        <DialogDescription>Edit one line per step. The timestamps match your video download, including the title card.</DialogDescription>
      </header>
      {!cues.length ? <p>Choose a connected story in the timeline to create captions.</p> : <>
        {access !== 'off' && <section className="caption-ai" aria-label="AI narration">
          <strong><Sparkles size={15}/> Write for your audience with GPT-6.3 Astra</strong>
          {cues.length > 20 ? <p>Choose a story with up to 20 steps to use the AI writer.</p> :
            access === 'paid' ? <>
              <div className="caption-actions">
                <select aria-label="Audience" value={audience} disabled={busy} onChange={e => setAudience(e.target.value)}>
                  <option value="general">General audience</option>
                  <option value="technical">Engineering team</option>
                  <option value="executive">Leadership</option>
                </select>
                <button type="button" disabled={busy} onClick={() => void write()}>
                  {busy && <LoaderCircle className="spin" size={14}/>}{busy ? 'Writing…' : 'Draft script'}
                </button>
              </div>
              <p>Drafting sends step names, descriptions, connections, timing and audience to OpenAI. Five attempts per day, resetting at midnight UTC. No diagram credits used.</p>
            </> : <div className="caption-actions">
              <p>Included with Latte and Affogato.</p>
              {access === 'paused' ? <button type="button" onClick={onUnlock}>Join the waitlist</button> : <button type="button" onClick={() => { onOpenChange(false); onVideoChange(false); onUnlock(); }}>
                {access === 'signin' ? 'Sign in' : 'See plans'}
              </button>}
            </div>}
          {error && <p role="alert">{error}</p>}
        </section>}
        {undo && <div className="caption-actions" role="status">
          <span>Review the new lines before exporting.</span>
          <button type="button" disabled={busy} onClick={() => { setLines(undo); setUndo(null); }}><Undo2 size={14}/>Undo draft</button>
        </div>}
        <ol className="caption-list">
          {edited.map((cue, i) => {
            const long = cue.text.length > 17 * (cue.end - cue.start);
            return <li key={i}>
              <label>
                <span className="caption-meta"><b>{i + 1} · {cue.label}</b>
                  <time>{time(cue.start)} – {time(cue.end)}</time>
                </span>
                <textarea rows={2} maxLength={350} value={cue.text} disabled={busy}
                  placeholder="Leave blank to skip this caption"
                  aria-label={`Caption ${i + 1}, ${cue.label}`}
                  onChange={e => setLines(edited.map((item, j) => i === j ? e.target.value : item.text))}/>
              </label>
              {long && <small>May be hard to read in {(cue.end - cue.start).toFixed(1)} seconds. Try a shorter line.</small>}
            </li>;
          })}
        </ol>
        <footer>
          <div className="caption-actions">
            {(Object.keys(formats) as (keyof typeof formats)[]).map(format =>
              <button key={format} type="button" disabled={busy || !hasWords}
                onClick={() => saveAsset(captionFile(edited, format), filename + '.' + format, formats[format] + ';charset=utf-8')}>
                <Download size={14}/>{format === 'txt' ? 'Script' : format.toUpperCase()}
              </button>)}
          </div>
          <div className="caption-actions caption-video">
            <button type="button" disabled={busy || !hasWords}
              onClick={() => { setInclude(true); onOpenChange(false); onVideoChange(true); }}>
              Use captions in video
            </button>
          </div>
          <p>Save your script or subtitles before changing the story or switching tabs. Edits are temporary.</p>
        </footer>
      </>}
    </DialogContent>
  </Dialog>
  </>;
}
