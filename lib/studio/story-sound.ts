/** Story sound. The player announces moments (a step arriving, a word typed, a packet leaving or landing, the story
 *  finishing); this module voices them with the licensed sprite in /public/sfx, live in the studio and rendered
 *  offline into MP4 exports so every sound lands on its exact frame. */
export type Cue = 'arrive' | 'tick' | 'depart' | 'land' | 'complete' | 'reveal';
/** `at` is in seconds on whatever clock the caller uses; `n` picks a variation deterministically. */
export type CueEvent = {cue: Cue; at: number; n: number};

// Offsets and lengths (seconds) of each clip in /sfx/story.mp3. Rebuild both together (see docs/strategy/story-sound.md).
const SPRITE: Record<string, [number, number]> = {tick1:[.05,.112],tick2:[.332,.117],tick3:[.619,.122],tick4:[.911,.097],tick5:[1.178,.07],tick6:[1.418,.077],arrive1:[1.6651,.51],arrive2:[2.3451,.51],arrive3:[3.0251,.51],depart:[3.7051,.93],land:[4.8051,.33],complete:[5.3051,2.03],reveal:[7.5051,3.63]};
const CLIPS: Record<Cue, string[]> = {tick:['tick1','tick2','tick3','tick4','tick5','tick6'],arrive:['arrive1','arrive2','arrive3'],depart:['depart'],land:['land'],complete:['complete'],reveal:['reveal']};
// Per-cue trims on top of the sprite's own levels: the landing is an accent, not a hit; keys stay underneath.
const GAIN: Record<Cue, number> = {tick: .75, arrive: 1, depart: 1, land: .55, complete: .9, reveal: .9};
export const SOUND_SRC = '/sfx/story.mp3', SOUND_KEY = 'aa-sound';
/** Where the reveal clip "opens" (s): exports line this up with the title card handing over to the diagram. */
export const REVEAL_OPEN = 2;

/** Plays one cue's clip from the sprite at `when` on `ctx`'s clock. */
function voice(ctx: BaseAudioContext, dest: AudioNode, sprite: AudioBuffer, e: CueEvent, when: number) {
 const names = CLIPS[e.cue]; if (!names.length) return;
 const [offset, length] = SPRITE[names[Math.abs(e.n) % names.length]], node = ctx.createBufferSource();
 node.buffer = sprite;
 // Keys never repeat exactly: a small, deterministic pitch spread.
 if (e.cue === 'tick') node.playbackRate.value = .94 + (Math.abs(e.n * 37) % 13) / 100;
 const level = ctx.createGain(); level.gain.value = GAIN[e.cue];
 node.connect(level); level.connect(dest); node.start(Math.max(0, when), offset, length);
}

/** The studio's player: off until the person turns it on (browsers also require a click before any sound). */
export function studioSound(src = SOUND_SRC) {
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
  play(e: CueEvent) { if (on && ctx && master && buffer && ctx.state === 'running') voice(ctx, master, buffer, e, ctx.currentTime); },
  dispose() { void ctx?.close(); ctx = null; master = null; buffer = null; loading = null; },
 };
}

/** Renders a whole soundtrack offline (stereo, 48 kHz) from timed cues, with the same clips and levels as the
 *  studio; null where the browser cannot render or the sprite cannot load (the export then stays silent). */
export async function soundtrack(events: CueEvent[], seconds: number, src = SOUND_SRC, sampleRate = 48000): Promise<AudioBuffer | null> {
 if (typeof OfflineAudioContext === 'undefined' || !events.length) return null;
 const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
 const sprite = await fetch(src).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))).then(b => ctx.decodeAudioData(b)).catch(() => null);
 if (!sprite) return null;
 // A gentle bus compressor keeps dense typing and a landing from stacking into peaks; the lift suits a video's mix.
 const bus = ctx.createDynamicsCompressor(), out = ctx.createGain();
 bus.threshold.value = -20; bus.ratio.value = 2.5; bus.attack.value = .003; bus.release.value = .15; out.gain.value = 1.6;
 bus.connect(out); out.connect(ctx.destination);
 events.filter(e => e.at >= 0 && e.at < seconds).forEach(e => voice(ctx, bus, sprite, e, e.at));
 return ctx.startRendering();
}
