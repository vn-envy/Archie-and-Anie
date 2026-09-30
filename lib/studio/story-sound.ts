/** Story sound. The player announces moments (a step arriving, a word typed, a packet leaving or landing, the story
 *  finishing); this module voices them. Inside the studio it plays the licensed sprite in /public/sfx; anything that
 *  leaves the app (video exports) uses the synthesized set below, rendered offline so it lands on the exact frame. */
export type Cue = 'arrive' | 'tick' | 'depart' | 'land' | 'complete' | 'reveal';
/** `at` is in seconds on whatever clock the caller uses; `n` picks a variation deterministically. */
export type CueEvent = {cue: Cue; at: number; n: number};

// Offsets and lengths (seconds) of each clip in /sfx/story.mp3. Rebuild both together (see docs/strategy/story-sound.md).
const SPRITE: Record<string, [number, number]> = {tick1:[.05,.112],tick2:[.332,.117],tick3:[.619,.122],tick4:[.911,.097],tick5:[1.178,.07],tick6:[1.418,.077],arrive1:[1.6651,.51],arrive2:[2.3451,.51],arrive3:[3.0251,.51],depart:[3.7051,.93],land:[4.8051,.33],complete:[5.3051,2.03]};
const CLIPS: Record<Cue, string[]> = {tick:['tick1','tick2','tick3','tick4','tick5','tick6'],arrive:['arrive1','arrive2','arrive3'],depart:['depart'],land:['land'],complete:['complete'],reveal:[]};
export const SOUND_KEY = 'aa-sound';

/** The studio's player: off until the person turns it on (browsers also require a click before any sound). */
export function studioSound(src = '/sfx/story.mp3') {
 let ctx: AudioContext | null = null, master: GainNode | null = null, buffer: AudioBuffer | null = null, loading: Promise<void> | null = null, on = false;
 function ensure() {
  if (typeof AudioContext === 'undefined') return;
  if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = .8; master.connect(ctx.destination); }
  if (ctx.state === 'suspended') void ctx.resume();
  loading ??= fetch(src).then(r => r.arrayBuffer()).then(b => ctx!.decodeAudioData(b)).then(b => { buffer = b; }).catch(() => { loading = null; });
 }
 return {
  get enabled() { return on; },
  /** Call from a click or key press so the browser lets audio start. */
  setEnabled(value: boolean) { on = value; if (value) ensure(); else void ctx?.suspend(); },
  /** A later gesture, for a preference remembered from last time. */
  wake() { if (on) ensure(); },
  play(e: CueEvent) {
   if (!on || !ctx || !master || !buffer || ctx.state !== 'running') return;
   const names = CLIPS[e.cue]; if (!names.length) return;
   const [offset, length] = SPRITE[names[Math.abs(e.n) % names.length]], node = ctx.createBufferSource();
   node.buffer = buffer;
   // Keys never repeat exactly: a small, deterministic pitch spread.
   if (e.cue === 'tick') node.playbackRate.value = .94 + (Math.abs(e.n * 37) % 13) / 100;
   node.connect(master); node.start(ctx.currentTime, offset, length);
  },
  dispose() { void ctx?.close(); ctx = null; master = null; buffer = null; loading = null; },
 };
}

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ctx: BaseAudioContext) {
 let b = noises.get(ctx);
 if (!b) {
  b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  // Seeded, so every export of the same project sounds the same.
  const d = b.getChannelData(0); let s = 1;
  for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
  noises.set(ctx, b);
 }
 return b;
}
function envelope(ctx: BaseAudioContext, dest: AudioNode, when: number, peak: number, attack: number, decay: number) {
 const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + attack); g.gain.exponentialRampToValueAtTime(.0001, when + attack + decay); g.connect(dest); return g;
}
function tone(ctx: BaseAudioContext, dest: AudioNode, when: number, type: OscillatorType, from: number, to: number, glide: number, peak: number, decay: number) {
 const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, when); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, when + glide);
 o.connect(envelope(ctx, dest, when, peak, .004, decay)); o.start(when); o.stop(when + decay + .05);
}
function hiss(ctx: BaseAudioContext, dest: AudioNode, when: number, length: number, from: number, to: number, q: number, gain: GainNode) {
 const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(); n.buffer = noise(ctx); n.loop = true;
 f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, when); f.frequency.exponentialRampToValueAtTime(to, when + length);
 n.connect(f); f.connect(gain); gain.connect(dest); n.start(when, (when * 7.3) % .5); n.stop(when + length + .05);
}

/** The synthesized set, modelled on the studio's clips: soft key ticks, a two-note pop, an airy swipe, a bubble
 *  landing, a small chime, and a riser for a video's title card. */
export function synthCue(ctx: BaseAudioContext, dest: AudioNode, e: CueEvent, when = e.at) {
 const v = Math.abs(e.n);
 switch (e.cue) {
  case 'tick': {
   const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(.075, when + .001); g.gain.exponentialRampToValueAtTime(.0001, when + .038);
   hiss(ctx, dest, when, .04, 3000 + (v * 431) % 1400, 2600, 1.4, g);
   tone(ctx, dest, when, 'sine', 1700 + (v * 97) % 300, 1500, .01, .018, .012);
   break;
  }
  case 'arrive': { const k = [1, 1.122, .891][v % 3]; tone(ctx, dest, when, 'sine', 1320 * k, 1320 * k, 0, .09, .22); tone(ctx, dest, when + .07, 'sine', 1760 * k, 1760 * k, 0, .07, .3); break; }
  case 'depart': {
   const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(.2, when + .14); g.gain.exponentialRampToValueAtTime(.0001, when + .6);
   hiss(ctx, dest, when, .6, 450, 2600, .9, g); tone(ctx, dest, when, 'sine', 520, 780, .35, .025, .45);
   break;
  }
  case 'land': { tone(ctx, dest, when, 'sine', 760, 380, .06, .1, .1); tone(ctx, dest, when + .09, 'sine', 980, 520, .05, .06, .09); break; }
  case 'complete': { [1046.5, 1318.5, 1568].forEach((f, i) => { tone(ctx, dest, when + i * .085, 'triangle', f, f, 0, .07, 1.1); tone(ctx, dest, when + i * .085, 'sine', f / 2, f / 2, 0, .04, .9); }); break; }
  case 'reveal': {
   const g = ctx.createGain(); g.gain.setValueAtTime(.0001, when); g.gain.exponentialRampToValueAtTime(.16, when + 2.1); g.gain.linearRampToValueAtTime(0, when + 2.35);
   hiss(ctx, dest, when, 2.35, 220, 3200, .8, g); tone(ctx, dest, when + .2, 'sine', 160, 480, 2.1, .03, 2.1);
   break;
  }
 }
}

/** Renders a whole soundtrack offline (stereo, 48 kHz) from timed cues; null where the browser cannot. */
export async function soundtrack(events: CueEvent[], seconds: number, sampleRate = 48000): Promise<AudioBuffer | null> {
 if (typeof OfflineAudioContext === 'undefined' || !events.length) return null;
 const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate), bus = ctx.createDynamicsCompressor(), out = ctx.createGain();
 bus.threshold.value = -18; bus.ratio.value = 3; bus.attack.value = .003; bus.release.value = .15; out.gain.value = 2.8;
 bus.connect(out); out.connect(ctx.destination);
 events.filter(e => e.at >= 0 && e.at < seconds).forEach(e => synthCue(ctx, bus, e));
 return ctx.startRendering();
}
