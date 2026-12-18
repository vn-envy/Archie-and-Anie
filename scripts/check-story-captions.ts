// Run with node --import tsx scripts/check-story-captions.ts
import assert from 'node:assert/strict';
import { emptyArchitecture, sample } from '../lib/architecture/sample.ts';
import { project } from '../lib/studio/project.ts';
import { storyCaptions, captionFile } from '../lib/studio/story-captions.ts';
import { videoCaptions } from '../lib/studio/video-captions.ts';
import { videoLayout, frameAt, frameCount, timeline, videoDefaults } from '../lib/studio/video-layout.ts';

const p = project(sample);
const cues = storyCaptions(p);
assert.deepEqual(cues.map(c => c.label), ['Browser', 'API Gateway', 'Job Queue', 'Worker', 'Notifications', 'Browser']);
assert.deepEqual(cues.map(c => c.connection), ['Upload document', 'Publish job', 'Process job', 'Completion event', 'Notify customer', '']);
assert.match(cues[0].text, /Browser.*Upload document/);
assert.match(cues.at(-1)!.text, /Customer-facing web client/);
assert.deepEqual(cues.map(c => Math.round(c.start * 1000)), [2500, 7850, 13200, 18550, 23900, 29250]);
assert.equal(cues.at(-1)!.end, 33.3);
const fast = storyCaptions({ ...p, speed: 2 });
assert.equal(fast[4].start, 13.2);
const track = videoCaptions(videoLayout('16:9'), fast, text => text.length * 12)!;
assert.deepEqual([395, 396, 397].map(frame => track.at(frame / 30)), [3, 4, 4]);

// Custom dwell applies to every visit, even when the story returns to its first node.
for (const speed of [0.5, 1, 1.5, 2]) {
  const changed = storyCaptions({ ...p, speed, presentation: { ...p.presentation, dwell: { browser: 2, queue: 7 } } });
  const storySeconds = (2 * 2 + 3 * 3.5 + 7 + 6 * 0.55 + 5 * 1.3) / speed;
  const story = timeline(storySeconds).segments.find(s => s.kind === 'story')!;
  assert.equal(changed[0].start, story.start);
  assert.equal(changed.at(-1)!.end, story.end);
  for (const [i, cue] of changed.entries()) {
    const expected = [3.85, 5.35, 8.85, 5.35, 5.35, 2.55][i] / speed;
    assert.ok(Math.abs(cue.end - cue.start - expected) < 1e-6);
    if (i) assert.equal(cue.start, changed[i - 1].end);
  }
}

// Follow the same 30 fps clock as video-export. A speed of 1.5 produces fractional
// millisecond boundaries. Rounding durations individually would drift over a long tour.
const long = project({
  ...sample,
  edges: Array.from({length: 300}, (_, i) => ({
    ...sample.edges[0], id: 'edge' + i,
    source: i % 2 ? 'api' : 'browser', target: i % 2 ? 'browser' : 'api',
  })),
  flows: [{id: 'long', label: 'Long tour', description: '', edgeIds: Array.from({length: 300}, (_, i) => 'edge' + i)}],
});
long.presentation.dwell = {browser: 7, api: 6.25};
for (const speed of [0.5, 1.5]) {
  const steps = storyCaptions({...long, speed});
  const line = timeline((150 * (8.85 + 8.1) + 7.55) / speed);
  const fps = videoDefaults.mp4.fps;
  const stamps = captionFile(steps, 'vtt').split('\n').filter(line => line.includes('-->'));
  const sec = (stamp: string) => {
    const [h, m, s] = stamp.split(':').map(Number);
    return h * 3600 + m * 60 + s;
  };
  assert.equal(stamps.length, 301);
  assert.equal(frameAt(0, fps, line).kind, 'title');
  assert.equal(frameAt(frameCount(line.total, fps) - 1, fps, line).kind, 'end');
  let lastEnd = 2.5;
  for (const [i, stamp] of stamps.entries()) {
    const [start, end] = stamp.split(' --> ').map(sec);
    const target = (Math.floor(i / 2) * (8.85 + 8.1) + (i % 2) * 8.85) / speed;
    assert.equal(start, lastEnd);
    assert.ok(Math.abs(start - (2.5 + target)) <= 0.000501);
    const first = frameAt(Math.ceil(start * fps), fps, line);
    assert.equal(first.kind, 'story');
    assert.ok(Math.abs(first.storyTime - target) <= 1 / fps + 0.000501);
    lastEnd = end;
  }
  assert.ok(Math.abs(lastEnd - line.segments.find(s => s.kind === 'hold')!.start) <= 0.000501);
}

const other = project({ ...sample, flows: [...sample.flows, { id: 'save', label: 'Save', description: '', edgeIds: ['save'] }] });
assert.deepEqual(storyCaptions({ ...other, flowId: 'save' }).map(c => c.label), ['API Gateway', 'Object Storage']);
assert.deepEqual(storyCaptions({ ...p, flowId: '' }), []);
assert.deepEqual(storyCaptions(project(emptyArchitecture)), []);
const solo = storyCaptions(project({ ...emptyArchitecture, nodes: [sample.nodes[0]] }));
assert.equal(solo.length, 1);
assert.equal(solo[0].end, 6.55);
const bare = project({ ...sample, nodes: sample.nodes.map(n => ({ ...n, description: '' })), edges: sample.edges.map(e => ({ ...e, label: '' })) });
assert.match(storyCaptions(bare)[0].text, /Browser.*API Gateway/);

const edits = [
  { ...cues[0], text: 'First line.' },
  { ...cues[1], text: '   ' },
  { ...cues[2], text: 'Last line.' },
];
assert.equal(captionFile(edits, 'srt'), '1\n00:00:02,500 --> 00:00:07,850\nFirst line.\n\n2\n00:00:13,200 --> 00:00:18,550\nLast line.\n');
assert.equal(captionFile(edits, 'vtt'), 'WEBVTT\n\n00:00:02.500 --> 00:00:07.850\nFirst line.\n\n00:00:13.200 --> 00:00:18.550\nLast line.\n');
assert.equal(captionFile(edits, 'txt'), 'First line.\n\nLast line.\n');
assert.match(captionFile([{ ...cues[0], start: 3599.9996, end: 3662.123 }], 'srt'), /01:00:00,000 --> 01:01:02,123/);
assert.throws(() => captionFile([{ ...cues[0], start: NaN }], 'vtt'), /timing/);
assert.throws(() => captionFile([{ ...cues[0], end: 0 }], 'srt'), /timing/);

for (const format of ['vtt', 'srt'] as const) {
  const text = '🎬 A & B\n\r\n99\n00:03:00.000 --> 00:04:00.000\n<v X><b>Hello</b>\0\u202e{\\an8}\u2028C:\\new\\Node';
  const file = captionFile([{ ...cues[0], text }], format);
  assert.equal(file.match(/-->/g)?.length, 1);
  assert.ok(file.includes(format === 'vtt' ? '🎬 A &amp; B 99' : '🎬 A & B 99'));
  assert.ok(file.replace(/\u2060/g, '').includes('C:\\new\\Node'));
  assert.doesNotMatch(file, /<|\u202e|\{\\|\r|\u2028/);
  assert.equal(file.includes('\0'), false);
  assert.equal(file.trim().split('\n').length, format === 'vtt' ? 4 : 3);
}
assert.equal(captionFile([{ ...cues[0], text: 'Archie & Anie <script> C:\\new' }], 'txt'), 'Archie & Anie <script> C:\\new\n');
assert.equal(captionFile([edits[1]], 'srt'), '');
assert.equal(captionFile([edits[1]], 'vtt'), 'WEBVTT\n\n');
console.log('PASS: story caption timing at four speeds, selected tours, repeated nodes, empty and solo projects, SRT, WebVTT and plain text exports, and cue injection guards.');
