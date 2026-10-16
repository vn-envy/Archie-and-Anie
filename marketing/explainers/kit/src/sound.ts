/* The soundtrack, rendered offline in the page from the same cue list as the frames, with the product's SYNTHESIZED
 * story sounds only (kit/sound/story-synth.ts: a verbatim copy of lib/studio/story-synth.ts from wip/p0-shares-exports,
 * the set SOUND_SOURCE=synth selects, restored from cdcfd8d). No samples: the Envato sprite (public/sfx/story.mp3) is
 * never used here, because its licence is unconfirmed (LIC-1). Physics is silent: no music bed, hum or voice.
 * window.renderSound(cues, seconds) -> base64 WAV (stereo, 48 kHz, 16-bit). tools/mix.mjs normalises loudness. */
import { synthCue, synthBus } from '../sound/story-synth';

type Cue = { cue: string; at: number; n: number; gain: number; pan: number };
async function renderSound(cues: Cue[], seconds: number, sampleRate = 48000) {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
  const bus = synthBus(ctx, ctx.destination);
  for (const c of cues) {
    if (c.at < 0 || c.at >= seconds) continue;
    const g = ctx.createGain(); g.gain.value = c.gain;
    const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, c.pan || 0));
    g.connect(p); p.connect(bus);
    synthCue(ctx, g, { cue: c.cue as any, at: c.at, n: c.n }, c.at);
  }
  const buf = await ctx.startRendering();
  const L = buf.getChannelData(0), R = buf.getChannelData(1), n = buf.length, fade = Math.floor(.5 * sampleRate);
  const pcm = new Int16Array(n * 2);
  for (let i = 0; i < n; i++) {
    const f = i > n - fade ? (n - i) / fade : 1;
    pcm[2 * i] = Math.max(-1, Math.min(1, L[i] * f)) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i] * f)) * 32767;
  }
  const head = new ArrayBuffer(44), v = new DataView(head), bytes = pcm.byteLength;
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, bytes, true);
  const all = new Uint8Array(44 + bytes); all.set(new Uint8Array(head), 0); all.set(new Uint8Array(pcm.buffer), 44);
  let bin = ''; for (let i = 0; i < all.length; i += 0x8000) bin += String.fromCharCode(...all.subarray(i, i + 0x8000));
  return btoa(bin);
}
(window as any).renderSound = renderSound;
