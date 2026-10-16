/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:20 (brief section 5; QA window 2:00-2:50): a
 * selection of the long cut's beats with their tighter captions (copy.ts `short`), no chapter cards and no new claims.
 * The hook is the brief's line, on the title card from 0.25 s (the kit's per-cut `headline`): held for its reading
 * time, then the world's title fades into the header. The notice is the last story beat, then the hold and
 * "Archie & Anie. Coming soon." Labels a short caption already says are left out (items lists), so the short stays
 * tighter than the long cut. The short opens on the car already hanging (world.ts planOf), so its first frame, often
 * the cover, shows the hang the hook promises. twog takes chip2 (TESLA SAYS + HOW IT COULD WORK): its short caption
 * adds our inference. xDrop: 'small' first (add 'hop' if the X trim is ever still over 2:20). */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true, headline: "It hung upside down. Here's the *physics.*",
  chapters: [
    // the hop leaves a second after its chip and lands before the beat ends: 1.4 s more of hold, so the landed car
    // rests about 1.1 s before the camera moves on (more would take the long cut under x1.15 the short's s/char)
    { title: 'Upside down', beats: [{ id: 'demo', items: ['nts', 'chip'] }, { id: 'hop', items: ['chip'], extra: 1.4 }] },
    { title: 'Grip', beats: [{ id: 'wings', items: ['v100', 'slow', 'v200f', 'chip'] }, 'fans', { id: 'small', items: ['sec', 'chip', 'less', 'area'] }, { id: 'twog', items: ['chip2', 'wt', 'grip'] }] },
    // coldgas: the tanks' shorter plate fits beside the zoom cone on the phone
    { title: 'Hop', beats: [{ id: 'coldgas', items: ['noz', 'chip', 'copv9'] }, { id: 'seconds', items: ['chip', 'gas'] }] },
    { title: 'Honest', beats: [{ id: 'unknowns', items: ['nf', 'nm', 'np'] }, { id: 'notice', items: [] }] },
  ],
  xDrop: ['small'],
};
export default short;
