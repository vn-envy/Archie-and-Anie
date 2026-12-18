import type { Project } from './project';
import { timeline } from './video-layout';

/** Times are on the exported video clock, in seconds. The connection leaves this step. */
export type CaptionCue = {
  start: number;
  end: number;
  label: string;
  description: string;
  connection: string;
  text: string;
};

// A project or an edit can contain line breaks, directional overrides or a second cue.
const singleLine = (value: string) =>
  value.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069\ufeff]/gu, ' ').replace(/\s+/g, ' ').trim();

function draft(label: string, connection: string, description: string, next: string, seconds: number) {
  const limit = Math.min(84, Math.floor(17 * seconds));
  const detail = connection || description;
  const options = [
    detail && detail !== label && `${label} · ${detail}`,
    next && `${label} connects to ${next}.`,
    next && `${label} → ${next}`,
  ];
  return options.find(line => line && line.length <= limit) || label;
}

/** mountStory is embedded verbatim in standalone HTML and has its own self-contained
 * clock. Match its reveal, dwell and travel, then apply video speed once to the story. */
export function storyCaptions(p: Project): CaptionCue[] {
  const { nodes, edges, flows } = p.architecture;
  const byId = new Map(nodes.map(n => [n.id, n]));
  const byEdge = new Map(edges.map(e => [e.id, e]));
  const flow = flows.find(f => f.id === p.flowId);
  const tour = (flow?.edgeIds ?? []).map(id => byEdge.get(id)).filter(e => e !== undefined);
  const ids = tour.length ? [tour[0].source, ...tour.map(e => e.target)] : nodes.length === 1 ? [nodes[0].id] : [];
  if (!ids.length || ids.some(id => !byId.has(id))) return [];

  let clock = 0;
  const times = ids.map((id, i) => {
    const start = clock;
    clock = start + 0.55 + (p.presentation.dwell[id] || 3.5) + (i < tour.length ? 1.3 : 0);
    return start;
  });
  const speed = p.speed || 1;
  const story = timeline(Math.round(clock * 1000) / 1000 / speed).segments.find(s => s.kind === 'story')!;
  // Use the same microsecond resolution as timeline(). Accumulated floating-point
  // error must not keep the old line on an exact frame boundary (13.2 s at 2×).
  const boundaries = times.map(t => Math.round((story.start + t / speed) * 1e6) / 1e6).concat(story.end);
  return ids.map((id, i) => {
    const node = byId.get(id)!;
    const label = singleLine(node.label);
    const description = singleLine(node.description);
    const connection = singleLine(tour[i]?.label ?? '');
    const next = singleLine(byId.get(ids[i + 1])?.label ?? '');
    const start = boundaries[i], end = boundaries[i + 1];
    return { start, end, label, description, connection, text: draft(label, connection, description, next, end - start) };
  });
}

function stamp(ms: number, separator: string) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const hms = [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60];
  return hms.map(pad).join(':') + separator + String(ms % 1000).padStart(3, '0');
}

function subtitleText(line: string, format: 'srt' | 'vtt') {
  if (format === 'vtt') {
    // The WebVTT cue parser decodes character references after recognizing tags.
    return line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\{(?=\\)/g, '&#123;');
  }
  // Many SRT players display entity codes literally. Use visible delimiters for HTML
  // and ASS tags. Break ASS escapes with a word joiner to preserve paths like C:\new.
  return line.replace(/-->/g, '→').replace(/</g, '‹').replace(/>/g, '›')
    .replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\\(?=[nNh])/g, '\\\u2060');
}

/** A blank edit omits that cue while keeping subsequent video timings intact. */
export function captionFile(cues: CaptionCue[], format: 'srt' | 'vtt' | 'txt'): string {
  const blocks: string[] = [];
  const separator = format === 'srt' ? ',' : '.';
  for (const cue of cues) {
    const line = singleLine(cue.text);
    if (!line) continue;
    if (format === 'txt') {
      blocks.push(line);
      continue;
    }
    const start = Math.round(cue.start * 1000), end = Math.round(cue.end * 1000);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start) {
      throw new Error('Invalid caption timing.');
    }
    const safe = subtitleText(line, format);
    const index = format === 'srt' ? `${blocks.length + 1}\n` : '';
    blocks.push(`${index}${stamp(start, separator)} --> ${stamp(end, separator)}\n${safe}`);
  }
  const header = format === 'vtt' ? 'WEBVTT\n\n' : '';
  return header + (blocks.length ? blocks.join('\n\n') + '\n' : '');
}
