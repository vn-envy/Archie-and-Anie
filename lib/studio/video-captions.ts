import type {CaptionCue} from './story-captions';
import type {VideoLayout} from './video-layout';

type Measure = (text: string) => number;
type Page = {start: number; end: number; lines: string[]; width: number};

/** Preserve the whole line, including URLs and scripts without spaces. Only split a
 * word if it cannot occupy a line of its own. Keep combining marks with their base. */
function wrap(text: string, max: number, measure: Measure) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (measure(next) <= max) { line = next; continue; }
    if (line) lines.push(line);
    if (measure(word) <= max) { line = word; continue; }
    line = '';
    const chars = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter().segment(word), g => g.segment)
      : Array.from(word);
    for (const char of chars) {
      if (line && measure(line + char) > max) { lines.push(line); line = ''; }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Lay out once, before mounting the player, so its camera never moves when a
 * caption appears. Extra pages share the original cue's time without truncation. */
export function videoCaptions(layout: VideoLayout, cues: readonly CaptionCue[], measure: Measure) {
  const {diagram, width, height, scale} = layout;
  const max = Math.floor(width * .86), limit = height > width ? 3 : 2;
  const pages: Page[] = [];
  for (const cue of cues) {
    const text = cue.text.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069\ufeff\s]+/gu, ' ').trim();
    if (!text || !(cue.end > cue.start)) continue;
    const lines = wrap(text, max, measure);
    const count = Math.ceil(lines.length / limit);
    for (let i = 0; i < count; i++) {
      const group = lines.slice(i * limit, (i + 1) * limit);
      const time = (k: number) => cue.start + (cue.end - cue.start) * k / lines.length;
      pages.push({
        start: i === 0 ? cue.start : time(i * limit),
        end: i === count - 1 ? cue.end : time((i + 1) * limit),
        lines: group,
        width: Math.min(max, Math.max(...group.map(measure))),
      });
    }
  }
  if (!pages.length) return null;
  const rows = Math.max(...pages.map(p => p.lines.length));
  const lineHeight = Math.round(52 * scale), padding = Math.round(14 * scale);
  const h = rows * lineHeight + 4 * padding;
  return {
    diagram: {...diagram, h: diagram.h - h},
    center: diagram.y + diagram.h - h / 2,
    pages, lineHeight, padding,
    at: (t: number) => pages.findIndex(page => page.start <= t && t < page.end),
  };
}
